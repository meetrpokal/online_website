import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Address from '../models/Address.js';
import { checkServiceability } from '../config/storePolicy.js';
import {
  assignAwb,
  cancelShiprocketOrders,
  checkCourierServiceability,
  createAdhocOrder,
  getPackageConfig,
  getShiprocketStatus,
  isShiprocketConfigured,
  isShiprocketWebhookConfigured,
  mapShiprocketStatus,
  requestPickup,
  trackByAwb,
} from '../services/shiprocketService.js';

const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
};

export const getShippingStatus = (req, res) => {
  return res.status(200).json({
    success: true,
    ...getShiprocketStatus(),
  });
};

export const checkOrderServiceability = async (req, res, next) => {
  try {
    const { addressId, state: rawState, pincode: rawPin, cod = false } = req.body || {};
    let state = rawState;
    let pincode = rawPin;

    if (addressId) {
      if (!mongoose.isValidObjectId(addressId)) {
        return res.status(400).json({ success: false, message: 'Invalid address ID.' });
      }
      const addr = await Address.findOne({ _id: addressId, user: req.user._id });
      if (!addr) {
        return res.status(404).json({ success: false, message: 'Address not found.' });
      }
      state = addr.state;
      pincode = addr.pincode;
    }

    const cleanPin = String(pincode || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleanPin)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 6-digit destination PIN code.',
      });
    }

    // Enforce Gujarat-only business rule even if Shiprocket supports other states
    const gujaratCheck = checkServiceability(state, cleanPin);
    if (!gujaratCheck.serviceable) {
      return res.status(200).json({
        success: true,
        serviceable: false,
        gujaratServiceable: false,
        configured: isShiprocketConfigured(),
        couriers: [],
        message: gujaratCheck.reason,
      });
    }

    const pkg = getPackageConfig();
    if (!isShiprocketConfigured() || !pkg.complete) {
      return res.status(200).json({
        success: true,
        serviceable: true,
        gujaratServiceable: true,
        configured: isShiprocketConfigured(),
        packageConfigured: pkg.complete,
        couriers: [],
        message:
          'Address is inside our configured Gujarat zone. Live courier rates and ETAs are unavailable until Shiprocket credentials and package dimensions are configured.',
      });
    }

    const couriers = await checkCourierServiceability({
      pickupPincode: pkg.pickupPincode,
      deliveryPincode: cleanPin,
      weight: pkg.weight,
      cod: Boolean(cod),
    });

    return res.status(200).json({
      success: true,
      serviceable: couriers.length > 0,
      gujaratServiceable: true,
      configured: true,
      packageConfigured: true,
      couriers,
      message:
        couriers.length > 0
          ? `Found ${couriers.length} available courier option(s).`
          : 'No Shiprocket courier currently serves this PIN code.',
    });
  } catch (error) {
    return next(error);
  }
};

export const getCustomerTracking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.isValidObjectId(id)
      ? { _id: id, user: req.user._id }
      : { orderNumber: String(id).trim(), user: req.user._id };

    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    return res.status(200).json({
      success: true,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      shipping: order.toSafeObject().shipping,
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- Admin Shipping Operations ----------------
export const adminCreateShipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }

    const order = await Order.findById(id).populate('user', 'fullName email mobile');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Prevent duplicate Shiprocket shipments
    if (order.shipping?.shipmentId && order.shipping?.status !== 'creation_failed') {
      return res.status(409).json({
        success: false,
        message: 'A Shiprocket shipment has already been created for this order.',
        shipping: order.toSafeObject().shipping,
      });
    }

    if (order.orderStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot create a shipment for a cancelled order.',
      });
    }

    // Strictly block shipments for unpaid online orders
    if (order.paymentMethod === 'online' && order.paymentStatus !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Cannot create shipment for an unpaid online order.',
      });
    }

    // COD orders must be explicitly confirmed before dispatch
    if (
      order.paymentMethod === 'cod' &&
      !['confirmed', 'processing', 'packed'].includes(order.orderStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Confirm the COD order before creating a shipment.',
      });
    }

    if (!isShiprocketConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Shiprocket credentials are not configured in backend/.env.',
      });
    }

    const pkg = getPackageConfig();
    if (!pkg.complete) {
      return res.status(400).json({
        success: false,
        message: `Configure package & pickup settings before creating shipments: ${pkg.missing.join(', ')}.`,
      });
    }

    const payload = {
      order_id: order.orderNumber,
      order_date: new Date(order.createdAt).toISOString().slice(0, 16).replace('T', ' '),
      pickup_location: pkg.pickupLocation,
      billing_customer_name: order.shippingAddress.fullName,
      billing_last_name: '',
      billing_address: `${order.shippingAddress.houseNo}, ${order.shippingAddress.street}`,
      billing_address_2: order.shippingAddress.landmark || '',
      billing_city: order.shippingAddress.city,
      billing_pincode: order.shippingAddress.pincode,
      billing_state: order.shippingAddress.state,
      billing_country: 'India',
      billing_email: order.user?.email || 'customer@example.com',
      billing_phone: order.shippingAddress.mobile,
      shipping_is_billing: true,
      order_items: order.items.map((item) => ({
        name: item.name,
        sku: item.sku,
        units: item.quantity,
        selling_price: item.unitPrice,
      })),
      payment_method: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
      sub_total: order.pricing.subtotal,
      length: pkg.length,
      breadth: pkg.breadth,
      height: pkg.height,
      weight: pkg.weight,
    };

    try {
      const sr = await createAdhocOrder(payload);
      order.shipping.provider = 'shiprocket';
      order.shipping.shiprocketOrderId = String(sr.order_id || '');
      order.shipping.shipmentId = String(sr.shipment_id || '');
      order.shipping.status = 'created';
      order.shipping.providerStatus = sr.status || 'NEW';
      order.shipping.lastError = null;
      order.shipping.latestUpdate = 'Shipment created in Shiprocket.';
      await order.save();

      return res.status(201).json({
        success: true,
        message: 'Shiprocket shipment created successfully.',
        order: order.toSafeObject(),
      });
    } catch (srErr) {
      // Preserve customer order safely and allow retry
      order.shipping.provider = 'shiprocket';
      order.shipping.status = 'creation_failed';
      order.shipping.lastError = srErr.message || 'Shiprocket shipment creation failed.';
      await order.save();

      return res.status(srErr.status || 502).json({
        success: false,
        message: order.shipping.lastError,
        order: order.toSafeObject(),
      });
    }
  } catch (error) {
    return next(error);
  }
};

export const adminAssignAwb = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (!order.shipping?.shipmentId) {
      return res.status(400).json({ success: false, message: 'Create a shipment before assigning AWB.' });
    }
    if (order.shipping.awbCode) {
      return res.status(409).json({ success: false, message: 'AWB already assigned.' });
    }

    const sr = await assignAwb({
      shipmentId: order.shipping.shipmentId,
      courierId: req.body?.courierId || order.shipping.courierId,
    });
    const awbData = sr?.response?.data || sr?.data || sr;
    order.shipping.awbCode = awbData.awb_code || null;
    order.shipping.courierName = awbData.courier_name || order.shipping.courierName;
    if (awbData.courier_company_id) order.shipping.courierId = String(awbData.courier_company_id);
    if (order.shipping.awbCode) {
      order.shipping.trackingUrl = `https://shiprocket.co/tracking/${encodeURIComponent(order.shipping.awbCode)}`;
    }
    order.shipping.status = 'awb_assigned';
    order.shipping.latestUpdate = order.shipping.awbCode
      ? `AWB assigned: ${order.shipping.awbCode}`
      : 'AWB assignment requested.';
    await order.save();

    return res.status(200).json({
      success: true,
      message: 'AWB assigned successfully.',
      order: order.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const adminRequestPickup = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (!order.shipping?.shipmentId || !order.shipping?.awbCode) {
      return res.status(400).json({ success: false, message: 'Assign AWB before requesting pickup.' });
    }

    await requestPickup({ shipmentId: order.shipping.shipmentId });
    order.shipping.status = 'pickup_requested';
    order.shipping.pickupRequestedAt = new Date();
    order.shipping.latestUpdate = 'Courier pickup requested.';
    await order.save();

    return res.status(200).json({
      success: true,
      message: 'Pickup requested successfully.',
      order: order.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const adminSyncTracking = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (!order.shipping?.awbCode) {
      return res.status(400).json({ success: false, message: 'No AWB code available to track.' });
    }

    const trk = await trackByAwb(order.shipping.awbCode);
    const trackingData = trk?.tracking_data || {};
    const shipmentTrack = Array.isArray(trackingData.shipment_track)
      ? trackingData.shipment_track[0]
      : null;
    const activities = Array.isArray(trackingData.shipment_track_activities)
      ? trackingData.shipment_track_activities
      : [];

    const rawStatus = shipmentTrack?.current_status || trackingData.track_status || '';
    const mapped = mapShiprocketStatus(rawStatus);

    order.shipping.providerStatus = String(rawStatus || order.shipping.providerStatus || '');
    if (mapped) order.shipping.status = mapped;
    if (trackingData.track_url) order.shipping.trackingUrl = trackingData.track_url;
    order.shipping.events = activities.map((ev) => ({
      status: ev.status || '',
      activity: ev.activity || '',
      location: ev.location || '',
      date: ev.date || '',
    }));
    order.shipping.latestUpdate =
      activities[0]?.activity || rawStatus || order.shipping.latestUpdate;
    order.shipping.lastSyncedAt = new Date();
    await order.save();

    return res.status(200).json({
      success: true,
      message: 'Tracking synchronized from Shiprocket.',
      order: order.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const adminCancelShipment = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (!order.shipping?.shiprocketOrderId) {
      return res.status(400).json({ success: false, message: 'No Shiprocket shipment exists for this order.' });
    }
    if (['in_transit', 'out_for_delivery', 'delivered'].includes(order.shipping.status)) {
      return res.status(400).json({
        success: false,
        message: 'Shipment is already in transit or delivered and cannot be cancelled via API.',
      });
    }

    await cancelShiprocketOrders([order.shipping.shiprocketOrderId]);
    order.shipping.status = 'cancelled';
    order.shipping.latestUpdate = 'Shipment cancelled in Shiprocket.';
    await order.save();

    return res.status(200).json({
      success: true,
      message: 'Shipment cancelled successfully.',
      order: order.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- Shiprocket Webhook ----------------
export const handleShiprocketWebhook = async (req, res, next) => {
  try {
    if (!isShiprocketWebhookConfigured()) {
      return res.status(503).json({
        success: false,
        message:
          'SHIPROCKET_WEBHOOK_TOKEN is not configured in backend/.env. Configure a matching token in Shiprocket Webhook settings.',
      });
    }

    const tokenHeader = String(req.headers['x-api-key'] || '');
    if (!safeEqual(tokenHeader, process.env.SHIPROCKET_WEBHOOK_TOKEN.trim())) {
      return res.status(401).json({ success: false, message: 'Invalid webhook token.' });
    }

    const payload = req.body || {};
    const awb = payload.awb || payload.awb_code || null;
    const orderIdRef = payload.order_id || null;
    const statusText = payload.current_status || payload.shipment_status || '';
    const timestamp = payload.current_timestamp || payload.etd || '';

    const eventKey = crypto
      .createHash('sha256')
      .update(`${awb || ''}|${orderIdRef || ''}|${statusText}|${timestamp}`)
      .digest('hex');

    const query = awb
      ? { 'shipping.awbCode': String(awb) }
      : orderIdRef
        ? { orderNumber: String(orderIdRef) }
        : null;

    if (!query) {
      return res.status(200).json({ success: true, ignored: true });
    }

    const order = await Order.findOne(query).select('+shipping.webhookEventKeys');
    if (!order) {
      return res.status(200).json({ success: true, ignored: true });
    }

    if (order.shipping.webhookEventKeys?.includes(eventKey)) {
      return res.status(200).json({ success: true, duplicate: true });
    }

    const mapped = mapShiprocketStatus(statusText);
    if (mapped) order.shipping.status = mapped;
    order.shipping.providerStatus = String(statusText || order.shipping.providerStatus || '');
    order.shipping.latestUpdate = String(statusText || order.shipping.latestUpdate || '');
    order.shipping.lastSyncedAt = new Date();
    order.shipping.webhookEventKeys.push(eventKey);

    if (Array.isArray(payload.scans) && payload.scans.length > 0) {
      order.shipping.events = payload.scans.map((ev) => ({
        status: ev['sr-status-label'] || ev.status || '',
        activity: ev.activity || '',
        location: ev.location || '',
        date: ev.date || '',
      }));
    }

    // Never touch order.paymentStatus in shipping webhooks!
    await order.save();
    return res.status(200).json({ success: true, updated: true });
  } catch (error) {
    return next(error);
  }
};
