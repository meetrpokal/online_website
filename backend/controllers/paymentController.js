import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import WebhookEvent from '../models/WebhookEvent.js';
import {
  getRazorpayClient,
  getRazorpayMode,
  isRazorpayConfigured,
  isWebhookConfigured,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../config/razorpay.js';

const PAYMENT_WINDOW_MS = 30 * 60 * 1000; // 30 minutes

const getExpectedAmountPaise = (order) => Math.round(Number(order.pricing.grandTotal) * 100);

export const getPaymentStatus = (req, res) => {
  const configured = isRazorpayConfigured();
  const webhookConfigured = isWebhookConfigured();
  const mode = getRazorpayMode();

  return res.status(200).json({
    success: true,
    provider: 'razorpay',
    configured,
    webhookConfigured,
    mode,
    currency: 'INR',
    message: configured
      ? `Razorpay is configured in ${mode} mode.`
      : 'Razorpay credentials are not configured in backend/.env. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (test mode rzp_test_...) to enable online checkout.',
  });
};

export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId || !mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid internal order ID.' });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        configured: false,
        message:
          'Razorpay is not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (test mode) in backend/.env.',
      });
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    if (order.paymentMethod !== 'online') {
      return res.status(400).json({
        success: false,
        message: 'Razorpay checkout is only available for online payment orders.',
      });
    }
    if (order.paymentStatus === 'paid') {
      return res.status(409).json({ success: false, message: 'Order is already paid.' });
    }
    if (order.orderStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled orders cannot be paid. Please place a new order.',
      });
    }

    const amountPaise = getExpectedAmountPaise(order);
    if (amountPaise <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid payable amount.' });
    }

    // Reuse existing Razorpay order if amount matches (prevents duplicate gateway orders on retry)
    if (
      order.paymentDetails?.gatewayOrderId &&
      order.paymentDetails?.amountPaise === amountPaise
    ) {
      return res.status(200).json({
        success: true,
        reused: true,
        payment: {
          keyId: process.env.RAZORPAY_KEY_ID.trim(),
          razorpayOrderId: order.paymentDetails.gatewayOrderId,
          amount: amountPaise,
          currency: 'INR',
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          mode: getRazorpayMode(),
          prefill: {
            name: req.user.fullName,
            email: req.user.email,
            contact: req.user.mobile,
          },
        },
      });
    }

    const client = getRazorpayClient();
    const rzpOrder = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        internalOrderId: order._id.toString(),
        orderNumber: order.orderNumber,
        customerId: req.user._id.toString(),
      },
    });

    order.paymentDetails.gateway = 'razorpay';
    order.paymentDetails.gatewayOrderId = rzpOrder.id;
    order.paymentDetails.amountPaise = rzpOrder.amount;
    order.paymentDetails.currency = rzpOrder.currency;
    order.paymentExpiresAt = order.paymentExpiresAt || new Date(Date.now() + PAYMENT_WINDOW_MS);
    await order.save();

    return res.status(201).json({
      success: true,
      reused: false,
      payment: {
        keyId: process.env.RAZORPAY_KEY_ID.trim(),
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        mode: getRazorpayMode(),
        prefill: {
          name: req.user.fullName,
          email: req.user.email,
          contact: req.user.mobile,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const {
      orderId,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
      amount,
      currency,
    } = req.body || {};

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Razorpay credentials are not configured on the server.',
      });
    }

    if (!orderId || !mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid internal order ID.' });
    }
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({
        success: false,
        message: 'Missing Razorpay payment verification fields.',
      });
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Validate gatewayOrderId matches internal order
    if (order.paymentDetails?.gatewayOrderId !== razorpayOrderId) {
      return res.status(400).json({
        success: false,
        message: 'Razorpay order ID does not match this order.',
      });
    }

    // Idempotent return if already verified
    if (order.paymentStatus === 'paid') {
      if (order.paymentDetails?.gatewayPaymentId === razorpayPaymentId) {
        return res.status(200).json({
          success: true,
          alreadyProcessed: true,
          message: 'Payment already verified.',
          order: order.toSafeObject(),
        });
      }
      return res.status(409).json({
        success: false,
        message: 'Order has already been paid with another transaction.',
      });
    }

    // Verify HMAC SHA256 signature using backend secret (timing-safe)
    const signatureOk = verifyPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      signature: razorpaySignature,
    });
    if (!signatureOk) {
      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed. Payment was not accepted.',
      });
    }

    // Validate expected amount & INR currency
    const expectedPaise = getExpectedAmountPaise(order);
    if (amount !== undefined && Number(amount) !== expectedPaise) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount mismatch detected.',
      });
    }
    if (currency !== undefined && String(currency).toUpperCase() !== 'INR') {
      return res.status(400).json({
        success: false,
        message: 'Payment currency mismatch. Only INR is accepted.',
      });
    }

    // Late payment after order expiry/cancellation -> flag for manual admin review/refund
    if (order.orderStatus === 'cancelled') {
      order.paymentStatus = 'review_required';
      order.paymentDetails.gatewayPaymentId = razorpayPaymentId;
      order.paymentDetails.gatewaySignature = razorpaySignature;
      order.paymentDetails.paidAt = new Date();
      order.paymentDetails.failureDescription =
        'Payment received after order was cancelled/expired. Manual refund or review required.';
      await order.save();

      return res.status(409).json({
        success: false,
        reviewRequired: true,
        message:
          'Payment was received after this order expired/cancelled. Our team has flagged it for review and refund.',
        order: order.toSafeObject(),
      });
    }

    // Atomic transition prevents duplicate payment processing under concurrent verify/webhook
    const updated = await Order.findOneAndUpdate(
      {
        _id: order._id,
        user: req.user._id,
        paymentStatus: { $in: ['pending', 'failed'] },
        orderStatus: { $ne: 'cancelled' },
      },
      {
        $set: {
          paymentStatus: 'paid',
          orderStatus: order.orderStatus === 'placed' ? 'confirmed' : order.orderStatus,
          'paymentDetails.gateway': 'razorpay',
          'paymentDetails.gatewayPaymentId': razorpayPaymentId,
          'paymentDetails.gatewaySignature': razorpaySignature,
          'paymentDetails.amountPaise': expectedPaise,
          'paymentDetails.currency': 'INR',
          'paymentDetails.paidAt': new Date(),
          'paymentDetails.failureCode': null,
          'paymentDetails.failureDescription': null,
        },
      },
      { new: true }
    );

    if (!updated) {
      const latest = await Order.findById(order._id);
      return res.status(200).json({
        success: true,
        alreadyProcessed: true,
        message: 'Payment already processed.',
        order: latest.toSafeObject(),
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully.',
      order: updated.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const reportPaymentFailure = async (req, res, next) => {
  try {
    const { orderId, code, description } = req.body || {};
    if (!orderId || !mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }

    const order = await Order.findOneAndUpdate(
      {
        _id: orderId,
        user: req.user._id,
        paymentStatus: { $in: ['pending', 'failed'] },
        orderStatus: { $ne: 'cancelled' },
      },
      {
        $set: {
          paymentStatus: 'failed',
          'paymentDetails.failureCode': code ? String(code).slice(0, 60) : 'PAYMENT_CANCELLED',
          'paymentDetails.failureDescription': description
            ? String(description).slice(0, 240)
            : 'Payment was cancelled or did not complete. You can retry payment.',
          'paymentDetails.failedAt': new Date(),
        },
      },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Eligible unpaid order not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment status updated to failed. You may retry payment.',
      order: order.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const handleRazorpayWebhook = async (req, res, next) => {
  try {
    if (!isWebhookConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'RAZORPAY_WEBHOOK_SECRET is not configured.',
      });
    }

    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));

    const valid = verifyWebhookSignature({ rawBody, signature });
    if (!valid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook signature.',
      });
    }

    const payload = req.body || {};
    const eventType = payload.event || 'unknown';
    const eventId =
      req.headers['x-razorpay-event-id'] ||
      crypto.createHash('sha256').update(rawBody).digest('hex');

    // Idempotent deduplication via unique WebhookEvent.eventId
    let eventRecord;
    try {
      eventRecord = await WebhookEvent.create({
        eventId: String(eventId),
        eventType,
        status: 'processed',
      });
    } catch (dupErr) {
      if (dupErr?.code === 11000) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: 'Webhook event already processed.',
        });
      }
      throw dupErr;
    }

    const paymentEntity = payload.payload?.payment?.entity;
    const refundEntity = payload.payload?.refund?.entity;

    if (eventType === 'payment.captured' && paymentEntity) {
      const rzpOrderId = paymentEntity.order_id;
      const order = await Order.findOne({ 'paymentDetails.gatewayOrderId': rzpOrderId });
      if (!order) {
        eventRecord.status = 'ignored';
        eventRecord.note = 'Order not found for gatewayOrderId';
        await eventRecord.save();
        return res.status(200).json({ success: true, ignored: true });
      }

      eventRecord.orderNumber = order.orderNumber;
      eventRecord.paymentId = paymentEntity.id;

      const expectedPaise = getExpectedAmountPaise(order);
      if (
        Number(paymentEntity.amount) !== expectedPaise ||
        String(paymentEntity.currency || '').toUpperCase() !== 'INR'
      ) {
        eventRecord.status = 'review_required';
        eventRecord.note = 'Amount or currency mismatch on captured webhook';
        await eventRecord.save();
        order.paymentStatus = 'review_required';
        await order.save();
        return res.status(200).json({ success: true, reviewRequired: true });
      }

      if (order.paymentStatus === 'paid') {
        eventRecord.status = 'ignored';
        eventRecord.note = 'Order already marked paid';
        await eventRecord.save();
        return res.status(200).json({ success: true, alreadyPaid: true });
      }

      if (order.orderStatus === 'cancelled') {
        order.paymentStatus = 'review_required';
        order.paymentDetails.gatewayPaymentId = paymentEntity.id;
        order.paymentDetails.paidAt = new Date();
        order.paymentDetails.failureDescription =
          'Late payment captured after order expiry/cancellation. Manual refund required.';
        await order.save();
        eventRecord.status = 'review_required';
        eventRecord.note = 'Late capture after cancellation';
        await eventRecord.save();
        return res.status(200).json({ success: true, reviewRequired: true });
      }

      await Order.updateOne(
        { _id: order._id, paymentStatus: { $in: ['pending', 'failed'] } },
        {
          $set: {
            paymentStatus: 'paid',
            orderStatus: order.orderStatus === 'placed' ? 'confirmed' : order.orderStatus,
            'paymentDetails.gateway': 'razorpay',
            'paymentDetails.gatewayPaymentId': paymentEntity.id,
            'paymentDetails.method': paymentEntity.method || null,
            'paymentDetails.amountPaise': paymentEntity.amount,
            'paymentDetails.currency': paymentEntity.currency,
            'paymentDetails.paidAt': new Date(),
            'paymentDetails.failureCode': null,
            'paymentDetails.failureDescription': null,
          },
        }
      );
      await eventRecord.save();
    } else if (eventType === 'payment.failed' && paymentEntity) {
      const order = await Order.findOne({
        'paymentDetails.gatewayOrderId': paymentEntity.order_id,
      });
      if (order) {
        eventRecord.orderNumber = order.orderNumber;
        eventRecord.paymentId = paymentEntity.id;

        // Safe out-of-order handling: never downgrade an already paid order
        if (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') {
          eventRecord.status = 'ignored';
          eventRecord.note = 'Ignored out-of-order failure event for paid/refunded order';
        } else {
          await Order.updateOne(
            { _id: order._id, paymentStatus: { $in: ['pending', 'failed'] } },
            {
              $set: {
                paymentStatus: 'failed',
                'paymentDetails.failureCode': paymentEntity.error_code || 'PAYMENT_FAILED',
                'paymentDetails.failureDescription':
                  paymentEntity.error_description || 'Payment failed at gateway.',
                'paymentDetails.failedAt': new Date(),
              },
            }
          );
        }
        await eventRecord.save();
      }
    } else if ((eventType === 'refund.processed' || eventType === 'refund.created') && refundEntity) {
      const order = await Order.findOne({
        'paymentDetails.gatewayPaymentId': refundEntity.payment_id,
      });
      if (order) {
        eventRecord.orderNumber = order.orderNumber;
        eventRecord.paymentId = refundEntity.payment_id;
        const expectedPaise = getExpectedAmountPaise(order);
        const isFullProcessed =
          eventType === 'refund.processed' && Number(refundEntity.amount) >= expectedPaise;

        await Order.updateOne(
          { _id: order._id },
          {
            $set: {
              ...(isFullProcessed && { paymentStatus: 'refunded' }),
              'paymentDetails.refundId': refundEntity.id,
              'paymentDetails.refundAmountPaise': refundEntity.amount,
              'paymentDetails.refundedAt': new Date(),
            },
          }
        );
        await eventRecord.save();
      }
    } else {
      eventRecord.status = 'ignored';
      eventRecord.note = `Unhandled event type: ${eventType}`;
      await eventRecord.save();
    }

    return res.status(200).json({ success: true, received: true });
  } catch (error) {
    return next(error);
  }
};
