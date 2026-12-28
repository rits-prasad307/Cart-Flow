import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Truck, CreditCard, Check, AlertTriangle, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { userApi, orderApi, paymentApi } from '../services/endpoints';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Modal } from '../components/common/Modal';
import { PageLoader } from '../components/common/Spinner';
import { formatCurrency, getApiErrorMessage } from '../utils/format';
import { cn } from '../utils/cn';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  usePageTitle('Checkout');
  const { user, setUser } = useAuth();
  const { cart, loading: cartLoading, refreshCart } = useCart();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState(user?.addresses || []);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [customerNote, setCustomerNote] = useState('');
  const [paymentCaps, setPaymentCaps] = useState({ mode: 'demo', razorpayConfigured: false });

  // Inline new address form
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  // Payment processing state
  const [submitting, setSubmitting] = useState(false);
  const [demoModal, setDemoModal] = useState(null); // { order, payment }
  const generateIdemKey = () =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `cf-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const idemKeyRef = useRef(generateIdemKey());

  useEffect(() => {
    userApi
      .listAddresses()
      .then((res) => {
        const list = res.data?.data?.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def._id);
        else setShowNewAddress(true);
      })
      .catch(() => {});

    paymentApi
      .capabilities()
      .then((res) => setPaymentCaps(res.data?.data || { mode: 'demo' }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshCart(shippingMethod);
  }, [shippingMethod, refreshCart]);

  if (cartLoading) return <PageLoader label="Preparing checkout..." />;

  if (!cart.items.length && !demoModal) {
    return (
      <div className="container-editorial py-20 text-center">
        <h1 className="font-serif text-4xl font-medium text-charcoal">Your bag is empty</h1>
        <p className="mt-2 text-sm text-stone">Add a piece before proceeding to checkout.</p>
        <Link to="/shop" className="btn-primary mt-6">Browse Store</Link>
      </div>
    );
  }

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await userApi.addAddress({ ...newAddr, isDefault: addresses.length === 0 });
      const list = res.data.data.addresses;
      setAddresses(list);
      setUser((prev) => (prev ? { ...prev, addresses: list } : prev));
      setSelectedAddressId(list[list.length - 1]._id);
      setShowNewAddress(false);
      toast.success('Delivery address saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select a delivery address.');
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await orderApi.checkout({
        addressId: selectedAddressId,
        contactEmail: contactEmail.trim() || user?.email,
        shippingMethod,
        customerNote: customerNote.trim(),
        idempotencyKey: idemKeyRef.current,
      });

      const { order, payment } = res.data.data;

      if (payment.provider === 'razorpay') {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          toast.error('Could not load Razorpay checkout. Please try again.');
          return;
        }

        const rzp = new window.Razorpay({
          key: payment.keyId,
          amount: payment.amountPaise,
          currency: payment.currency,
          name: 'Cart Flow',
          description: `Order ${order.orderNumber}`,
          order_id: payment.gatewayOrderId,
          prefill: {
            name: order.shippingAddress.fullName,
            email: order.contactEmail,
            contact: order.shippingAddress.phone,
          },
          theme: { color: '#5C1D24' },
          handler: async (response) => {
            try {
              const verifyRes = await paymentApi.verifyRazorpay({
                orderId: order._id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              await refreshCart();
              navigate(`/checkout/success?orderId=${verifyRes.data.data.order._id}`, {
                replace: true,
              });
            } catch (verifyErr) {
              idemKeyRef.current = generateIdemKey();
              toast.error(getApiErrorMessage(verifyErr, 'Payment verification failed.'));
              navigate(`/checkout/cancelled?orderId=${order._id}&status=failed`);
            }
          },
          modal: {
            ondismiss: async () => {
              idemKeyRef.current = generateIdemKey();
              await paymentApi
                .reportFailure({
                  orderId: order._id,
                  status: 'cancelled',
                  reason: 'Checkout modal closed before payment completion.',
                })
                .catch(() => {});
              navigate(`/checkout/cancelled?orderId=${order._id}&status=cancelled`);
            },
          },
        });

        rzp.open();
      } else {
        // Clearly labelled Local Demonstration Payment modal
        setDemoModal({ order, payment });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not initialize order.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoOutcome = async (outcome) => {
    if (!demoModal) return;
    setSubmitting(true);
    try {
      const res = await paymentApi.verifyDemo({
        orderId: demoModal.order._id,
        gatewayOrderId: demoModal.payment.gatewayOrderId,
        demoNonce: demoModal.payment.demoNonce,
        outcome,
      });
      const updatedOrder = res.data.data.order;
      setDemoModal(null);
      await refreshCart();
      if (outcome === 'success') {
        navigate(`/checkout/success?orderId=${updatedOrder._id}`, { replace: true });
      } else {
        idemKeyRef.current = generateIdemKey();
        navigate(`/checkout/cancelled?orderId=${updatedOrder._id}&status=${outcome}`, {
          replace: true,
        });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const { pricing } = cart;
  const selectedAddr = addresses.find((a) => a._id === selectedAddressId);

  const STEPS = [
    { id: 1, label: 'Address' },
    { id: 2, label: 'Shipping' },
    { id: 3, label: 'Review' },
    { id: 4, label: 'Payment' },
  ];

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Bag', to: '/cart' }, { label: 'Checkout' }]} />

      <h1 className="font-serif text-4xl font-medium text-charcoal sm:text-5xl">Checkout</h1>

      {/* Step Indicator */}
      <ol className="mt-6 flex flex-wrap items-center gap-3 border-b border-sand pb-6">
        {STEPS.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (s.id < step) setStep(s.id);
              }}
              className={cn(
                'flex items-center gap-2 text-xs font-medium uppercase tracking-wideui',
                step === s.id
                  ? 'text-burgundy'
                  : step > s.id
                    ? 'text-charcoal'
                    : 'text-stone/60'
              )}
            >
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full border text-[11px]',
                  step > s.id
                    ? 'border-forest bg-forest text-ivory'
                    : step === s.id
                      ? 'border-burgundy bg-burgundy text-ivory'
                      : 'border-sand bg-white text-stone'
                )}
              >
                {step > s.id ? <Check size={12} /> : s.id}
              </span>
              {s.label}
            </button>
            {s.id < STEPS.length && <span className="h-px w-6 bg-sand" />}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {/* STEP 1: Address */}
          {step === 1 && (
            <section className="border border-sand bg-white p-6">
              <div className="flex items-center justify-between border-b border-sand pb-4">
                <h2 className="font-serif text-2xl font-medium text-charcoal">
                  1. Contact & Delivery Address
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewAddress((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wideui text-burgundy hover:underline"
                >
                  <Plus size={13} /> New Address
                </button>
              </div>

              <div className="mt-5">
                <label htmlFor="chk-email" className="label-editorial">Contact Email</label>
                <input
                  id="chk-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="input-editorial max-w-md"
                />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={cn(
                      'cursor-pointer border p-4 text-sm transition-colors',
                      selectedAddressId === addr._id
                        ? 'border-burgundy bg-burgundy/5'
                        : 'border-sand bg-white hover:border-champagne'
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === addr._id}
                        onChange={() => setSelectedAddressId(addr._id)}
                        className="mt-1 accent-burgundy"
                      />
                      <div>
                        <p className="font-medium text-charcoal">{addr.label} · {addr.fullName}</p>
                        <p className="mt-1 text-xs text-stone">
                          {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}
                        </p>
                        <p className="text-xs text-stone">
                          {addr.city}, {addr.state} — {addr.postalCode}
                        </p>
                        <p className="text-xs text-stone">{addr.phone}</p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              {showNewAddress && (
                <form onSubmit={handleSaveNewAddress} className="mt-6 border-t border-sand pt-5">
                  <h3 className="font-serif text-xl font-medium text-charcoal">Add New Address</h3>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input required placeholder="Full Name" value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} className="input-editorial" />
                    <input required placeholder="Phone Number" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="input-editorial" />
                    <input required placeholder="Street Address" value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} className="input-editorial sm:col-span-2" />
                    <input required placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="input-editorial" />
                    <input required placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="input-editorial" />
                    <input required pattern="\d{6}" placeholder="6-digit PIN Code" value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} className="input-editorial" />
                    <input placeholder="Label (Home / Office)" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} className="input-editorial" />
                  </div>
                  <button type="submit" className="btn-secondary mt-4 py-2">Save & Select Address</button>
                </form>
              )}

              <button
                type="button"
                disabled={!selectedAddressId}
                onClick={() => setStep(2)}
                className="btn-primary mt-6"
              >
                Continue to Shipping
              </button>
            </section>
          )}

          {/* STEP 2: Shipping */}
          {step === 2 && (
            <section className="border border-sand bg-white p-6">
              <h2 className="border-b border-sand pb-4 font-serif text-2xl font-medium text-charcoal">
                2. Shipping Method
              </h2>
              <div className="mt-5 space-y-3">
                <label
                  className={cn(
                    'flex cursor-pointer items-center justify-between border p-4 transition-colors',
                    shippingMethod === 'standard' ? 'border-burgundy bg-burgundy/5' : 'border-sand'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="shipping"
                      checked={shippingMethod === 'standard'}
                      onChange={() => setShippingMethod('standard')}
                      className="mt-1 accent-burgundy"
                    />
                    <div>
                      <p className="font-medium text-charcoal">Standard Insured Delivery</p>
                      <p className="text-xs text-stone">Delivered within 4–6 business days across India</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium tabular-nums">
                    {pricing.subtotal - pricing.discountAmount >= (pricing.freeShippingThreshold ?? 499)
                      ? 'Free'
                      : formatCurrency(pricing.standardShippingFee ?? 49)}
                  </span>
                </label>

                <label
                  className={cn(
                    'flex cursor-pointer items-center justify-between border p-4 transition-colors',
                    shippingMethod === 'express' ? 'border-burgundy bg-burgundy/5' : 'border-sand'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="shipping"
                      checked={shippingMethod === 'express'}
                      onChange={() => setShippingMethod('express')}
                      className="mt-1 accent-burgundy"
                    />
                    <div>
                      <p className="flex items-center gap-1.5 font-medium text-charcoal">
                        <Truck size={15} /> Express Priority Courier
                      </p>
                      <p className="text-xs text-stone">Delivered within 1–2 business days in metro cities</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium tabular-nums">
                    {formatCurrency(pricing.expressShippingFee ?? 99)}
                  </span>
                </label>
              </div>

              <div className="mt-5">
                <label htmlFor="chk-note" className="label-editorial">Delivery Note (optional)</label>
                <textarea
                  id="chk-note"
                  rows={2}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="Gift wrap note or gate instructions..."
                  className="input-editorial"
                />
              </div>

              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setStep(1)} className="btn-secondary">Back</button>
                <button type="button" onClick={() => setStep(3)} className="btn-primary">Review Order</button>
              </div>
            </section>
          )}

          {/* STEP 3: Review */}
          {step === 3 && (
            <section className="border border-sand bg-white p-6">
              <h2 className="border-b border-sand pb-4 font-serif text-2xl font-medium text-charcoal">
                3. Review Your Order
              </h2>
              {selectedAddr && (
                <div className="mt-4 bg-cream/60 p-4 text-xs text-stone">
                  <p className="font-medium text-charcoal">Delivering to: {selectedAddr.fullName}</p>
                  <p>{selectedAddr.line1}, {selectedAddr.city}, {selectedAddr.state} — {selectedAddr.postalCode}</p>
                  <p>Method: {shippingMethod === 'express' ? 'Express Priority' : 'Standard Insured'}</p>
                </div>
              )}
              <ul className="mt-4 divide-y divide-sand">
                {cart.items.map((item) => (
                  <li key={`${item.productId}-${item.variantId || ''}`} className="flex justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-charcoal">{item.name} × {item.quantity}</p>
                      {item.variantLabel && <p className="text-xs text-stone">{item.variantLabel}</p>}
                    </div>
                    <span className="tabular-nums">{formatCurrency(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setStep(2)} className="btn-secondary">Back</button>
                <button type="button" onClick={() => setStep(4)} className="btn-primary">Continue to Payment</button>
              </div>
            </section>
          )}

          {/* STEP 4: Payment */}
          {step === 4 && (
            <section className="border border-sand bg-white p-6">
              <h2 className="border-b border-sand pb-4 font-serif text-2xl font-medium text-charcoal">
                4. Payment Selection
              </h2>

              {paymentCaps.mode === 'demo' && (
                <div className="mt-5 flex items-start gap-3 border border-champagne bg-cream p-4 text-xs text-charcoal">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amberwarm" />
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-amberwarm">
                      Local Demonstration Payment Mode Active
                    </p>
                    <p className="mt-1 text-stone">
                      Razorpay API keys are not configured in this environment. Clicking below creates a real database order and opens a clearly labelled simulated payment verification step. <strong>No real money is charged.</strong>
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-5 border border-charcoal bg-ivory/60 p-4">
                <div className="flex items-center gap-3">
                  <CreditCard size={20} className="text-burgundy" />
                  <div>
                    <p className="font-medium text-charcoal">
                      {paymentCaps.mode === 'razorpay'
                        ? 'Razorpay Secure Checkout (Test Mode)'
                        : 'Cart Flow Local Demo Gateway'}
                    </p>
                    <p className="text-xs text-stone">
                      Server calculates final totals and verifies payment cryptographically before confirming.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setStep(3)} className="btn-secondary">
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePlaceOrder}
                  className="btn-burgundy flex-1 py-3.5"
                >
                  <ShieldCheck size={16} />
                  {submitting
                    ? 'Initializing Secure Order...'
                    : `Pay ${formatCurrency(pricing.totalAmount)}`}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Summary Sidebar */}
        <aside className="self-start border border-sand bg-white p-6">
          <h2 className="font-serif text-2xl font-medium text-charcoal">Summary</h2>
          <dl className="mt-4 space-y-2.5 text-sm tabular-nums">
            <div className="flex justify-between text-stone">
              <dt>Items ({cart.itemCount})</dt>
              <dd className="text-charcoal">{formatCurrency(pricing.subtotal)}</dd>
            </div>
            {pricing.discountAmount > 0 && (
              <div className="flex justify-between text-forest">
                <dt>Coupon ({cart.appliedCoupon?.code})</dt>
                <dd>−{formatCurrency(pricing.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-stone">
              <dt>Shipping ({shippingMethod})</dt>
              <dd className="text-charcoal">
                {pricing.shippingAmount === 0 ? 'Free' : formatCurrency(pricing.shippingAmount)}
              </dd>
            </div>
            <div className="flex justify-between text-stone">
              <dt>GST ({pricing.taxRatePercent}%)</dt>
              <dd className="text-charcoal">{formatCurrency(pricing.taxAmount)}</dd>
            </div>
            <div className="flex justify-between border-t border-sand pt-3 text-base font-medium text-charcoal">
              <dt>Total Payable</dt>
              <dd>{formatCurrency(pricing.totalAmount)}</dd>
            </div>
          </dl>
        </aside>
      </div>

      {/* Clearly Labelled Local Demo Payment Modal */}
      <Modal
        open={Boolean(demoModal)}
        onClose={() => handleDemoOutcome('cancelled')}
        title="Local Demo Payment Simulator"
        size="sm"
      >
        {demoModal && (
          <div className="space-y-4 text-sm">
            <div className="border border-amberwarm/40 bg-amberwarm/10 p-3 text-xs text-amberwarm">
              <strong>DEMO ONLY — NOT A REAL TRANSACTION.</strong> This modal verifies a server-issued nonce to demonstrate Cart Flow's end-to-end payment verification pipeline without Razorpay credentials.
            </div>
            <div className="space-y-1 text-xs text-stone">
              <p>Order: <strong className="text-charcoal">{demoModal.order.orderNumber}</strong></p>
              <p>Gateway Ref: <strong className="text-charcoal">{demoModal.payment.gatewayOrderId}</strong></p>
              <p>Amount: <strong className="text-charcoal tabular-nums">{formatCurrency(demoModal.order.pricing.totalAmount)}</strong></p>
            </div>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoOutcome('success')}
                className="btn-burgundy w-full"
              >
                {submitting ? 'Verifying...' : 'Simulate Successful Demo Payment'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoOutcome('failed')}
                className="btn-secondary w-full"
              >
                Simulate Declined Payment
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoOutcome('cancelled')}
                className="btn-ghost w-full text-stone"
              >
                Cancel Checkout
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
