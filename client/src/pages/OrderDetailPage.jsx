import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { orderApi } from '../services/endpoints';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { StatusBadge } from '../components/common/Badge';
import { SafeImage } from '../components/common/SafeImage';
import { PageLoader } from '../components/common/Spinner';
import { ErrorState } from '../components/common/ErrorState';
import { formatCurrency, formatDateTime, humanizeStatus, getApiErrorMessage } from '../utils/format';

export default function OrderDetailPage() {
  usePageTitle('Order Details');
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await orderApi.getOne(id);
      setOrder(res.data?.data?.order || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load order details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  if (loading) return <PageLoader label="Loading order..." />;
  if (error || !order) {
    return (
      <div className="container-editorial py-16">
        <ErrorState title="Order unavailable" message={error} onRetry={loadOrder} />
      </div>
    );
  }

  const canRequestCancel =
    ['pending_payment', 'confirmed', 'processing', 'packed'].includes(order.orderStatus) &&
    !order.cancellationRequest?.requested;

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    setCancelling(true);
    try {
      const res = await orderApi.requestCancel(order._id, cancelReason.trim());
      setOrder(res.data.data.order);
      setShowCancelForm(false);
      setCancelReason('');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Account', to: '/account' }, { label: order.orderNumber }]} />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand pb-6">
        <div>
          <h1 className="font-serif text-4xl font-medium text-charcoal tabular-nums">
            Order {order.orderNumber}
          </h1>
          <p className="mt-1 text-xs text-stone">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={order.orderStatus} />
          <StatusBadge status={order.paymentStatus} type="payment" />
        </div>
      </div>

      {order.paymentMode === 'demo' && (
        <div className="mt-5 border border-amberwarm/40 bg-amberwarm/10 px-4 py-3 text-xs text-amberwarm">
          <strong>Local Demonstration Order:</strong> Payment was simulated for project evaluation and is not a real charge.
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* Items */}
          <div className="border border-sand bg-white p-6">
            <h2 className="font-serif text-2xl font-medium text-charcoal">Purchased Pieces</h2>
            <ul className="mt-4 divide-y divide-sand">
              {order.items.map((item, idx) => (
                <li key={idx} className="flex items-center gap-4 py-4">
                  <div className="h-20 w-16 shrink-0 overflow-hidden bg-cream">
                    <SafeImage src={item.image} alt={item.name} fallbackLabel={item.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link to={`/product/${item.slug}`} className="font-serif text-lg text-charcoal hover:text-burgundy">
                      {item.name}
                    </Link>
                    {item.variantLabel && <p className="text-xs text-stone">{item.variantLabel}</p>}
                    <p className="text-xs text-stone tabular-nums">
                      Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-medium text-sm tabular-nums">{formatCurrency(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Timeline */}
          <div className="border border-sand bg-white p-6">
            <h2 className="font-serif text-2xl font-medium text-charcoal">Order Timeline</h2>
            {order.trackingNumber && (
              <p className="mt-2 text-xs text-stone">
                Tracking: <strong className="text-charcoal">{order.trackingNumber}</strong>
                {order.carrier ? ` (${order.carrier})` : ''}
              </p>
            )}
            <ol className="mt-5 space-y-4 border-l border-sand pl-5">
              {(order.statusHistory || []).map((evt, idx) => (
                <li key={idx} className="relative">
                  <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-champagne" />
                  <p className="text-xs font-medium uppercase tracking-wideui text-charcoal">
                    {humanizeStatus(evt.status)}
                  </p>
                  {evt.note && <p className="mt-0.5 text-sm text-stone">{evt.note}</p>}
                  <p className="mt-0.5 text-[11px] text-stone/80">{formatDateTime(evt.createdAt)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="border border-sand bg-white p-6">
            <h2 className="font-serif text-2xl font-medium text-charcoal">Payment Summary</h2>
            <dl className="mt-4 space-y-2.5 text-sm tabular-nums">
              <div className="flex justify-between text-stone"><dt>Subtotal</dt><dd>{formatCurrency(order.pricing.subtotal)}</dd></div>
              {order.pricing.discountAmount > 0 && (
                <div className="flex justify-between text-forest"><dt>Discount</dt><dd>−{formatCurrency(order.pricing.discountAmount)}</dd></div>
              )}
              <div className="flex justify-between text-stone"><dt>Shipping</dt><dd>{formatCurrency(order.pricing.shippingAmount)}</dd></div>
              <div className="flex justify-between text-stone"><dt>GST ({order.pricing.taxRatePercent}%)</dt><dd>{formatCurrency(order.pricing.taxAmount)}</dd></div>
              <div className="flex justify-between border-t border-sand pt-3 font-medium text-charcoal"><dt>Total</dt><dd>{formatCurrency(order.pricing.totalAmount)}</dd></div>
            </dl>
          </div>

          <div className="border border-sand bg-white p-6 text-sm text-stone">
            <h2 className="mb-3 font-serif text-2xl font-medium text-charcoal">Shipping Address</h2>
            <p className="font-medium text-charcoal">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}</p>
            <p>{order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.postalCode}</p>
            <p>{order.shippingAddress.country} · {order.shippingAddress.phone}</p>
          </div>

          {canRequestCancel && (
            <div className="border border-sand bg-white p-6">
              {!showCancelForm ? (
                <button type="button" onClick={() => setShowCancelForm(true)} className="btn-secondary w-full">
                  Request Cancellation
                </button>
              ) : (
                <form onSubmit={handleCancelSubmit} className="space-y-3">
                  <label className="label-editorial">Reason for Cancellation</label>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="input-editorial text-xs"
                    placeholder="Changed size preference..."
                  />
                  <div className="flex gap-2">
                    <button type="submit" disabled={cancelling} className="btn-burgundy flex-1 py-2">
                      {cancelling ? 'Sending...' : 'Submit'}
                    </button>
                    <button type="button" onClick={() => setShowCancelForm(false)} className="btn-secondary py-2">
                      Close
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
          {order.cancellationRequest?.requested && (
            <div className="border border-amberwarm/40 bg-amberwarm/10 p-4 text-xs text-amberwarm">
              Cancellation request submitted: "{order.cancellationRequest.reason}"
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
