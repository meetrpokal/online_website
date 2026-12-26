import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const addressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    mobile: { type: String, required: true },
    houseNo: { type: String, required: true },
    street: { type: String, required: true },
    landmark: { type: String, default: '' },
    city: { type: String, required: true },
    district: { type: String, default: '' },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    addressType: { type: String, enum: ['Home', 'Work'], default: 'Home' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 120,
      default: undefined,
    },
    items: {
      type: [orderItemSchema],
      required: true,
    },
    shippingAddress: {
      type: addressSnapshotSchema,
      required: true,
    },
    pricing: {
      subtotal: { type: Number, required: true, min: 0 },
      discount: { type: Number, required: true, min: 0, default: 0 },
      couponCode: { type: String, default: null },
      shippingCharge: { type: Number, required: true, min: 0, default: 0 },
      grandTotal: { type: Number, required: true, min: 0 },
      currency: { type: String, default: 'INR' },
    },
    paymentMethod: {
      type: String,
      enum: ['cod', 'online'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'review_required'],
      default: 'pending',
    },
    paymentExpiresAt: {
      type: Date,
      default: null,
    },
    // Shiprocket shipping & tracking fields (strictly separate from paymentStatus)
    shipping: {
      provider: { type: String, default: null },
      courierId: { type: String, default: null },
      courierName: { type: String, default: null },
      rate: { type: Number, default: null },
      etd: { type: String, default: null },
      shiprocketOrderId: { type: String, default: null, index: true },
      shipmentId: { type: String, default: null, index: true },
      awbCode: { type: String, default: null },
      trackingUrl: { type: String, default: null },
      status: {
        type: String,
        enum: [
          'not_created',
          'creation_failed',
          'created',
          'awb_assigned',
          'pickup_requested',
          'in_transit',
          'out_for_delivery',
          'delivered',
          'cancelled',
        ],
        default: 'not_created',
      },
      providerStatus: { type: String, default: null },
      lastError: { type: String, default: null },
      latestUpdate: { type: String, default: null },
      pickupRequestedAt: { type: Date, default: null },
      lastSyncedAt: { type: Date, default: null },
      events: {
        type: [
          new mongoose.Schema(
            {
              status: { type: String, default: '' },
              activity: { type: String, default: '' },
              location: { type: String, default: '' },
              date: { type: String, default: '' },
            },
            { _id: false }
          ),
        ],
        default: [],
      },
      webhookEventKeys: {
        type: [String],
        default: [],
        select: false,
      },
    },
    orderStatus: {
      type: String,
      enum: ['placed', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'],
      default: 'placed',
    },
    stockDeducted: { type: Boolean, default: false },
    stockRestored: { type: Boolean, default: false },
    cancelledAt: { type: Date, default: null },
    // Razorpay payment tracking fields (signature excluded from safe API responses)
    paymentDetails: {
      gateway: { type: String, default: null },
      gatewayOrderId: { type: String, default: null, index: true },
      gatewayPaymentId: { type: String, default: null },
      gatewaySignature: { type: String, default: null, select: false },
      amountPaise: { type: Number, default: null },
      currency: { type: String, default: 'INR' },
      method: { type: String, default: null },
      failureCode: { type: String, default: null },
      failureDescription: { type: String, default: null },
      paidAt: { type: Date, default: null },
      failedAt: { type: Date, default: null },
      refundId: { type: String, default: null },
      refundAmountPaise: { type: Number, default: null },
      refundedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

// Prevent duplicate accidental submissions per user when idempotencyKey is provided
orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

orderSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id.toString(),
    orderNumber: this.orderNumber,
    items: this.items,
    shippingAddress: this.shippingAddress,
    pricing: this.pricing,
    paymentMethod: this.paymentMethod,
    paymentStatus: this.paymentStatus,
    paymentExpiresAt: this.paymentExpiresAt || null,
    paymentDetails: {
      gateway: this.paymentDetails?.gateway || null,
      gatewayOrderId: this.paymentDetails?.gatewayOrderId || null,
      gatewayPaymentId: this.paymentDetails?.gatewayPaymentId || null,
      amountPaise: this.paymentDetails?.amountPaise ?? null,
      currency: this.paymentDetails?.currency || 'INR',
      method: this.paymentDetails?.method || null,
      failureCode: this.paymentDetails?.failureCode || null,
      failureDescription: this.paymentDetails?.failureDescription || null,
      paidAt: this.paymentDetails?.paidAt || null,
      failedAt: this.paymentDetails?.failedAt || null,
      refundId: this.paymentDetails?.refundId || null,
      refundAmountPaise: this.paymentDetails?.refundAmountPaise ?? null,
      refundedAt: this.paymentDetails?.refundedAt || null,
    },
    orderStatus: this.orderStatus,
    shipping: {
      provider: this.shipping?.provider || null,
      courierId: this.shipping?.courierId || null,
      courierName: this.shipping?.courierName || null,
      rate: this.shipping?.rate ?? null,
      etd: this.shipping?.etd || null,
      shiprocketOrderId: this.shipping?.shiprocketOrderId || null,
      shipmentId: this.shipping?.shipmentId || null,
      awbCode: this.shipping?.awbCode || null,
      trackingUrl: this.shipping?.trackingUrl || null,
      status: this.shipping?.status || 'not_created',
      providerStatus: this.shipping?.providerStatus || null,
      lastError: this.shipping?.lastError || null,
      latestUpdate: this.shipping?.latestUpdate || null,
      pickupRequestedAt: this.shipping?.pickupRequestedAt || null,
      lastSyncedAt: this.shipping?.lastSyncedAt || null,
      events: Array.isArray(this.shipping?.events) ? this.shipping.events : [],
    },
    stockRestored: Boolean(this.stockRestored),
    cancelledAt: this.cancelledAt,
    createdAt: this.createdAt,
  };
};

const Order = mongoose.model('Order', orderSchema);

export default Order;
