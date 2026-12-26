import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatINR } from '../data/catalog.js';
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  updateAddress,
} from '../services/addressService.js';
import { placeOrder, previewOrder } from '../services/orderService.js';
import {
  createRazorpayOrder,
  fetchPaymentStatus,
  reportPaymentFailure,
  verifyRazorpayPayment,
} from '../services/paymentService.js';
import { loadRazorpayScript } from '../utils/loadRazorpay.js';
import { checkAddressServiceability } from '../services/shippingService.js';
import { STORE_CONFIG } from '../data/storeConfig.js';
import AddressForm from '../components/AddressForm.jsx';

const makeIdempotencyKey = () =>
  `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

function CheckoutPage() {
  const { user } = useAuth();
  const { cartItems, clearCart } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1 = Address, 2 = Review & Payment
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const [formMode, setFormMode] = useState(null); // null | 'new' | address object
  const [savingAddress, setSavingAddress] = useState(false);
  const [addrError, setAddrError] = useState({ message: '', errors: {} });

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [pageError, setPageError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [payConfig, setPayConfig] = useState({ configured: false, mode: 'unconfigured', message: '' });
  const [courierInfo, setCourierInfo] = useState(null);

  useEffect(() => {
    fetchPaymentStatus()
      .then(setPayConfig)
      .catch(() => setPayConfig({ configured: false, mode: 'unconfigured', message: '' }));
  }, []);

  useEffect(() => {
    if (!selectedAddressId) {
      setCourierInfo(null);
      return;
    }
    checkAddressServiceability({
      addressId: selectedAddressId,
      cod: paymentMethod === 'cod',
    })
      .then(setCourierInfo)
      .catch(() => setCourierInfo(null));
  }, [selectedAddressId, paymentMethod]);

  // Stable key per checkout review session prevents accidental double submission
  const idempotencyRef = useRef(makeIdempotencyKey());

  const cartPayload = useMemo(
    () => cartItems.map((item) => ({ productId: item.id, quantity: item.quantity })),
    [cartItems]
  );

  const loadSavedAddresses = useCallback(async () => {
    setLoadingAddresses(true);
    try {
      const res = await fetchAddresses();
      const list = res?.addresses || [];
      setAddresses(list);
      if (list.length > 0) {
        setSelectedAddressId((prev) =>
          prev && list.some((a) => a.id === prev)
            ? prev
            : (list.find((a) => a.isDefault) || list[0]).id
        );
      } else {
        setSelectedAddressId('');
        setFormMode('new');
      }
    } catch (err) {
      setPageError(err.response?.data?.message || 'Unable to load saved addresses.');
    } finally {
      setLoadingAddresses(false);
    }
  }, []);

  useEffect(() => {
    loadSavedAddresses();
  }, [loadSavedAddresses]);

  const loadPreview = useCallback(
    async (addressId = selectedAddressId, couponCode = appliedCoupon) => {
      if (cartPayload.length === 0) return;
      setLoadingPreview(true);
      setPageError('');
      try {
        const res = await previewOrder({
          items: cartPayload,
          addressId: addressId || undefined,
          couponCode: couponCode || undefined,
        });
        setPreview(res.preview);
        if (res.preview?.paymentMethods?.length) {
          setPaymentMethod((curr) =>
            res.preview.paymentMethods.some((m) => m.id === curr)
              ? curr
              : res.preview.paymentMethods[0].id
          );
        }
        return true;
      } catch (err) {
        setPageError(err.response?.data?.message || 'Unable to verify order summary.');
        return false;
      } finally {
        setLoadingPreview(false);
      }
    },
    [cartPayload, selectedAddressId, appliedCoupon]
  );

  useEffect(() => {
    if (cartPayload.length > 0 && !loadingAddresses) {
      loadPreview(selectedAddressId, appliedCoupon);
    }
  }, [cartPayload, selectedAddressId, appliedCoupon, loadingAddresses, loadPreview]);

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blush text-gold-dark">
          <ShoppingBag className="h-6 w-6" />
        </span>
        <h1 className="font-serif text-3xl font-medium text-charcoal">Your bag is empty</h1>
        <p className="mt-2 text-sm text-muted">
          Add available jewellery items to your shopping bag before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase hover:bg-gold-dark"
        >
          Browse Jewellery <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const handleSaveAddress = async (payload) => {
    setSavingAddress(true);
    setAddrError({ message: '', errors: {} });
    try {
      if (formMode && formMode !== 'new' && formMode.id) {
        const res = await updateAddress(formMode.id, payload);
        if (res?.address) setSelectedAddressId(res.address.id);
      } else {
        const res = await createAddress(payload);
        if (res?.address) setSelectedAddressId(res.address.id);
      }
      setFormMode(null);
      await loadSavedAddresses();
    } catch (err) {
      const data = err.response?.data;
      setAddrError({
        message: data?.message || 'Unable to save address.',
        errors: data?.errors || {},
      });
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await deleteAddress(id);
      await loadSavedAddresses();
    } catch (err) {
      setPageError(err.response?.data?.message || 'Could not delete address.');
    }
  };

  const handleSetDefault = async (address) => {
    try {
      await updateAddress(address.id, { ...address, isDefault: true });
      await loadSavedAddresses();
    } catch (err) {
      setPageError(err.response?.data?.message || 'Could not update default address.');
    }
  };

  const handleContinueToReview = async () => {
    if (!selectedAddressId) {
      setPageError('Please select or add a delivery address to continue.');
      return;
    }
    const ok = await loadPreview(selectedAddressId, appliedCoupon);
    if (ok) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    const ok = await loadPreview(selectedAddressId, code);
    if (ok) setAppliedCoupon(code);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setPageError('Please select a delivery address.');
      return;
    }
    setPlacing(true);
    setPageError('');
    try {
      const res = await placeOrder({
        items: cartPayload,
        addressId: selectedAddressId,
        paymentMethod,
        couponCode: appliedCoupon || undefined,
        idempotencyKey: idempotencyRef.current,
      });
      if (res?.order) {
        const createdOrder = res.order;
        await clearCart();
        idempotencyRef.current = makeIdempotencyKey();

        // If online payment selected AND Razorpay test/live credentials are configured, launch Checkout
        if (paymentMethod === 'online' && payConfig.configured) {
          const loaded = await loadRazorpayScript();
          if (!loaded) {
            navigate(`/orders/${createdOrder.id}`, { replace: true });
            return;
          }

          try {
            const init = await createRazorpayOrder(createdOrder.id);
            const p = init.payment;
            const rzp = new window.Razorpay({
              key: p.keyId,
              amount: p.amount,
              currency: p.currency,
              name: STORE_CONFIG.brandName,
              description: `Order ${p.orderNumber}`,
              order_id: p.razorpayOrderId,
              prefill: p.prefill,
              theme: { color: '#C5A46D' },
              handler: async (response) => {
                try {
                  const verified = await verifyRazorpayPayment({
                    orderId: createdOrder.id,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    amount: p.amount,
                    currency: p.currency,
                  });
                  navigate(`/order-confirmation/${createdOrder.orderNumber}`, {
                    replace: true,
                    state: { order: verified.order },
                  });
                } catch {
                  navigate(`/orders/${createdOrder.id}`, { replace: true });
                }
              },
              modal: {
                ondismiss: async () => {
                  await reportPaymentFailure({
                    orderId: createdOrder.id,
                    code: 'CHECKOUT_DISMISSED',
                    description: 'Payment window closed before completion.',
                  }).catch(() => {});
                  navigate(`/orders/${createdOrder.id}`, { replace: true });
                },
              },
            });
            rzp.on('payment.failed', async (resp) => {
              await reportPaymentFailure({
                orderId: createdOrder.id,
                code: resp.error?.code,
                description: resp.error?.description,
              }).catch(() => {});
              navigate(`/orders/${createdOrder.id}`, { replace: true });
            });
            rzp.open();
            return;
          } catch {
            navigate(`/orders/${createdOrder.id}`, { replace: true });
            return;
          }
        }

        navigate(`/order-confirmation/${createdOrder.orderNumber}`, {
          replace: true,
          state: { order: createdOrder },
        });
      }
    } catch (err) {
      setPageError(err.response?.data?.message || 'Unable to place your order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || null;
  const serviceOk = preview?.serviceability?.serviceable !== false;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Header & Stepper */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
            Secure Checkout
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-charcoal">
            Complete Your Order
          </h1>
        </div>

        <ol className="flex items-center gap-3 text-xs font-semibold">
          <li className={`flex items-center gap-1.5 ${step >= 1 ? 'text-charcoal' : 'text-muted'}`}>
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full ${
                step === 1 ? 'bg-charcoal text-ivory' : 'bg-gold text-ivory'
              }`}
            >
              1
            </span>
            Address
          </li>
          <span className="h-px w-6 bg-border" />
          <li className={`flex items-center gap-1.5 ${step >= 2 ? 'text-charcoal' : 'text-muted'}`}>
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full ${
                step === 2 ? 'bg-charcoal text-ivory' : 'bg-cream text-muted'
              }`}
            >
              2
            </span>
            Review &amp; Confirm
          </li>
        </ol>
      </div>

      {pageError && (
        <div className="mb-6 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{pageError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main Flow */}
        <div className="space-y-6 lg:col-span-8">
          {step === 1 ? (
            <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-serif text-2xl font-medium text-charcoal">
                  <MapPin className="h-5 w-5 text-gold-dark" /> Delivery Address
                </h2>
                {!formMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddrError({ message: '', errors: {} });
                      setFormMode('new');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gold bg-ivory px-4 py-2 text-xs font-semibold text-charcoal uppercase hover:bg-blush/50"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add New Address
                  </button>
                )}
              </div>

              {loadingAddresses ? (
                <div className="flex items-center gap-2 py-8 text-sm text-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-gold-dark" /> Loading saved addresses...
                </div>
              ) : formMode ? (
                <AddressForm
                  initialValues={
                    formMode === 'new'
                      ? { fullName: user?.fullName || '', mobile: user?.mobile || '', state: 'Gujarat' }
                      : formMode
                  }
                  saving={savingAddress}
                  serverErrors={addrError.errors}
                  serverMessage={addrError.message}
                  onSubmit={handleSaveAddress}
                  onCancel={addresses.length > 0 ? () => setFormMode(null) : undefined}
                />
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                      <div
                        key={addr.id}
                        className={`rounded-2xl border p-4 transition sm:p-5 ${
                          active ? 'border-gold bg-blush/30' : 'border-border bg-ivory/40 hover:border-gold/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <label className="flex flex-1 cursor-pointer items-start gap-3">
                            <input
                              type="radio"
                              name="deliveryAddress"
                              checked={active}
                              onChange={() => setSelectedAddressId(addr.id)}
                              className="mt-1 h-4 w-4 accent-[#C5A46D]"
                            />
                            <div className="text-sm">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-charcoal">{addr.fullName}</span>
                                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-muted uppercase">
                                  {addr.addressType}
                                </span>
                                {addr.isDefault && (
                                  <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-semibold text-gold-dark uppercase">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-charcoal/80">
                                {addr.houseNo}, {addr.street}
                                {addr.landmark ? `, ${addr.landmark}` : ''}, {addr.city}
                                {addr.district ? `, ${addr.district}` : ''}, {addr.state} –{' '}
                                <strong>{addr.pincode}</strong>
                              </p>
                              <p className="mt-1 text-xs text-muted">Mobile: {addr.mobile}</p>
                            </div>
                          </label>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setAddrError({ message: '', errors: {} });
                                setFormMode(addr);
                              }}
                              aria-label="Edit address"
                              className="cursor-pointer rounded-lg p-1.5 text-muted hover:bg-white hover:text-charcoal"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAddress(addr.id)}
                              aria-label="Delete address"
                              className="cursor-pointer rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(addr)}
                            className="mt-2 ml-7 cursor-pointer text-[11px] font-medium text-gold-dark hover:underline"
                          >
                            Set as default
                          </button>
                        )}
                      </div>
                    );
                  })}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                    <Link
                      to="/cart"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-charcoal"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Return to Cart
                    </Link>
                    <button
                      type="button"
                      disabled={!selectedAddressId || !serviceOk || loadingPreview}
                      onClick={handleContinueToReview}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Continue to Review <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <>
              {/* Selected Address Recap */}
              <section className="rounded-3xl border border-border bg-white p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.16em] text-gold-dark uppercase">
                      Delivering To
                    </p>
                    {selectedAddress && (
                      <>
                        <p className="mt-1 font-serif text-lg font-medium text-charcoal">
                          {selectedAddress.fullName}{' '}
                          <span className="font-sans text-xs font-normal text-muted">
                            ({selectedAddress.addressType})
                          </span>
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {selectedAddress.houseNo}, {selectedAddress.street}
                          {selectedAddress.landmark ? `, ${selectedAddress.landmark}` : ''},{' '}
                          {selectedAddress.city}, {selectedAddress.state} –{' '}
                          <strong className="text-charcoal">{selectedAddress.pincode}</strong> ·{' '}
                          {selectedAddress.mobile}
                        </p>
                      </>
                    )}
                    {preview?.estimatedDeliveryMessage && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">
                        {preview.estimatedDeliveryMessage}
                      </p>
                    )}
                    {courierInfo && (
                      <div className="mt-3 rounded-xl border border-border bg-ivory/70 p-3 text-xs">
                        <p className="font-medium text-charcoal">{courierInfo.message}</p>
                        {courierInfo.couriers?.length > 0 && (
                          <ul className="mt-2 space-y-1">
                            {courierInfo.couriers.slice(0, 3).map((c) => (
                              <li key={c.courierId} className="flex justify-between text-[11px] text-muted">
                                <span>
                                  {c.courierName}
                                  {c.etd ? ` (ETD: ${c.etd})` : ''}
                                </span>
                                <span className="font-semibold text-charcoal">{formatINR(c.rate)}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="shrink-0 cursor-pointer rounded-full border border-border px-4 py-1.5 text-xs font-medium text-charcoal hover:border-gold"
                  >
                    Edit Address
                  </button>
                </div>
              </section>

              {/* Items Review */}
              <section className="rounded-3xl border border-border bg-white p-6">
                <h2 className="mb-4 font-serif text-xl font-medium text-charcoal">
                  Order Items
                </h2>
                <div className="divide-y divide-border">
                  {(preview?.items || []).map((item) => {
                    const local = cartItems.find((c) => c.id === item.productId);
                    return (
                      <div key={item.productId} className="flex items-center gap-4 py-3.5">
                        {local?.image && (
                          <img
                            src={local.image}
                            alt={item.name}
                            className="h-16 w-14 shrink-0 rounded-lg border border-border object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-serif text-base font-medium text-charcoal">
                            {item.name}
                          </p>
                          <p className="text-xs text-muted">
                            Qty: {item.quantity} × {formatINR(item.unitPrice)}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-charcoal">
                          {formatINR(item.lineTotal)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Payment Method Selection */}
              <section className="rounded-3xl border border-border bg-white p-6">
                <h2 className="mb-3 font-serif text-xl font-medium text-charcoal">
                  Payment Method
                </h2>
                <p className="mb-4 text-xs text-muted">
                  {payConfig.configured
                    ? `Razorpay is active in ${payConfig.mode.toUpperCase()} mode.`
                    : 'Razorpay credentials are not configured on the server yet. Online orders will be saved as payment pending (no fake payments).'}
                </p>
                <div className="space-y-2.5">
                  {(preview?.paymentMethods || []).map((m) => (
                    <label
                      key={m.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                        paymentMethod === m.id
                          ? 'border-gold bg-blush/35'
                          : 'border-border bg-ivory/40 hover:border-gold/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === m.id}
                        onChange={() => setPaymentMethod(m.id)}
                        className="mt-1 h-4 w-4 accent-[#C5A46D]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-charcoal">{m.label}</p>
                        <p className="text-xs text-muted">{m.description}</p>
                      </div>
                    </label>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  <div className="flex items-center gap-4 text-xs">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="cursor-pointer text-muted hover:text-charcoal"
                    >
                      ← Back to Address
                    </button>
                    <Link to="/cart" className="text-muted hover:text-charcoal">
                      Return to Cart
                    </Link>
                  </div>
                  <button
                    type="button"
                    disabled={placing || !serviceOk}
                    onClick={handlePlaceOrder}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-charcoal px-8 py-3.5 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {placing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Placing Order...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />{' '}
                        {paymentMethod === 'online' && payConfig.configured
                          ? 'Place Order & Pay'
                          : 'Place Order'}
                      </>
                    )}
                  </button>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Sticky Verified Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-border bg-white p-6 shadow-xs">
            <h2 className="font-serif text-xl font-medium text-charcoal">Order Summary</h2>
            <p className="mt-1 text-[11px] text-muted">
              Prices &amp; totals are verified directly by the server.
            </p>

            <form onSubmit={handleApplyCoupon} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gold-dark" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon (e.g. FESTIVE15)"
                  className="w-full rounded-full border border-border bg-ivory py-2 pr-3 pl-9 text-xs uppercase focus:border-gold focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="cursor-pointer rounded-full border border-gold px-4 py-2 text-xs font-semibold text-gold-dark uppercase hover:bg-blush/50"
              >
                Apply
              </button>
            </form>

            {loadingPreview && !preview ? (
              <div className="py-6 text-xs text-muted">Calculating verified totals...</div>
            ) : (
              preview?.pricing && (
                <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
                  <div className="flex justify-between text-muted">
                    <dt>Subtotal</dt>
                    <dd className="font-medium text-charcoal">
                      {formatINR(preview.pricing.subtotal)}
                    </dd>
                  </div>
                  {preview.pricing.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Discount ({preview.pricing.couponCode})</dt>
                      <dd>-{formatINR(preview.pricing.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-muted">
                    <dt>Shipping Charge</dt>
                    <dd className="font-medium text-charcoal">
                      {preview.pricing.shippingCharge === 0
                        ? 'Free'
                        : formatINR(preview.pricing.shippingCharge)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-border pt-4 text-base font-semibold text-charcoal">
                    <dt>Payable Amount</dt>
                    <dd>{formatINR(preview.pricing.grandTotal)}</dd>
                  </div>
                </dl>
              )
            )}

            {preview && !serviceOk && (
              <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {preview.serviceability.reason}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default CheckoutPage;
