import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { StatusBadge } from '../../components/common/Badge';
import { PageLoader } from '../../components/common/Spinner';
import { formatCurrency, formatDateTime, humanizeStatus, getApiErrorMessage } from '../../utils/format';

export default function AdminOrderDetailPage() {
  usePageTitle('Manage Order');
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [allowedNext, setAllowedNext] = useState([]);
  const [loading, setLoading] = useState(true);

  const [nextStatus, setNextStatus] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [carrier, setCarrier] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getOrder(id);
      const o = res.data.data.order;
      setOrder(o);
      setAllowedNext(res.data.data.allowedNextStatuses || []);
      setTrackingNumber(o.trackingNumber || '');
      setCarrier(o.carrier || '');
      setNextStatus('');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageLoader label="Loading order..." />;
  if (!order) return <p className="text-sm text-stone">Order not found.</p>;

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.updateOrder(order._id, {
        ...(nextStatus ? { orderStatus: nextStatus } : {}),
        trackingNumber,
        carrier,
        note,
      });
      setOrder(res.data.data.order);
      setAllowedNext(res.data.data.allowedNextStatuses || []);
      setNextStatus('');
      setNote('');
      toast.success('Order updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wideui text-stone hover:text-charcoal">
        <ArrowLeft size={14} /> Back to Orders
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand pb-5">
        <div>
          <h1 className="font-serif text-4xl font-medium text-charcoal tabular-nums">
            {order.orderNumber}
          </h1>
          <p className="text-xs text-stone">Placed {formatDateTime(order.createdAt)} · {order.contactEmail}</p>
        </div>
        <div className="flex gap-2">
          <StatusBadge status={order.orderStatus} />
          <StatusBadge status={order.paymentStatus} type="payment" />
        </div>
      </div>

      {order.paymentMode === 'demo' && (
        <div className="border border-amberwarm/40 bg-amberwarm/10 px-4 py-3 text-xs text-amberwarm">
          <strong>TEST / DEMO ORDER:</strong> Recorded via Local Demonstration Payment Mode. This is NOT a real payment transaction.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="border border-sand bg-white p-6">
            <h2 className="font-serif text-2xl font-medium text-charcoal">Order Items</h2>
            <ul className="mt-4 divide-y divide-sand text-sm">
              {order.items.map((item, idx) => (
                <li key={idx} className="flex justify-between py-3">
                  <div>
                    <p className="font-medium text-charcoal">{item.name} × {item.quantity}</p>
                    <p className="text-xs text-stone">SKU: {item.sku} {item.variantLabel ? `· ${item.variantLabel}` : ''}</p>
                  </div>
                  <span className="tabular-nums">{formatCurrency(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-sand pt-4 text-sm tabular-nums">
              <div className="flex justify-between text-stone"><dt>Subtotal</dt><dd>{formatCurrency(order.pricing.subtotal)}</dd></div>
              <div className="flex justify-between text-stone"><dt>Discount</dt><dd>−{formatCurrency(order.pricing.discountAmount)}</dd></div>
              <div className="flex justify-between text-stone"><dt>Shipping</dt><dd>{formatCurrency(order.pricing.shippingAmount)}</dd></div>
              <div className="flex justify-between text-stone"><dt>Tax</dt><dd>{formatCurrency(order.pricing.taxAmount)}</dd></div>
              <div className="flex justify-between font-medium text-charcoal"><dt>Total</dt><dd>{formatCurrency(order.pricing.totalAmount)}</dd></div>
            </dl>
          </div>

          <div className="border border-sand bg-white p-6">
            <h2 className="font-serif text-2xl font-medium text-charcoal">Fulfillment History</h2>
            <ol className="mt-4 space-y-3 border-l border-sand pl-4 text-xs">
              {(order.statusHistory || []).map((evt, idx) => (
                <li key={idx} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-champagne" />
                  <p className="font-medium uppercase tracking-wider text-charcoal">{humanizeStatus(evt.status)}</p>
                  {evt.note && <p className="text-stone">{evt.note}</p>}
                  <p className="text-stone/70">{formatDateTime(evt.createdAt)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="space-y-6">
          <form onSubmit={handleUpdate} className="border border-sand bg-white p-6 space-y-4">
            <h2 className="font-serif text-2xl font-medium text-charcoal">Update Fulfillment</h2>
            <p className="text-[11px] text-stone">
              Payment verification is strictly controlled by gateway webhooks/signatures and cannot be manually forged here.
            </p>
            <div>
              <label className="label-editorial">Next Permitted Status</label>
              <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="input-editorial text-xs">
                <option value="">Keep current ({humanizeStatus(order.orderStatus)})</option>
                {allowedNext.map((s) => (
                  <option key={s} value={s}>{humanizeStatus(s)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-editorial">Carrier</label>
              <input value={carrier} onChange={(e) => setCarrier(e.target.value)} className="input-editorial text-xs" placeholder="BlueDart / Delhivery" />
            </div>
            <div>
              <label className="label-editorial">Tracking Number</label>
              <input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} className="input-editorial text-xs" placeholder="BD-123456789" />
            </div>
            <div>
              <label className="label-editorial">Internal Note</label>
              <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="input-editorial text-xs" />
            </div>
            <button type="submit" disabled={saving} className="btn-burgundy w-full">
              {saving ? 'Updating...' : 'Save Fulfillment Update'}
            </button>
          </form>

          <div className="border border-sand bg-white p-6 text-xs text-stone">
            <h2 className="mb-2 font-serif text-xl font-medium text-charcoal">Shipping Destination</h2>
            <p className="font-medium text-charcoal">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.line1}</p>
            <p>{order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.postalCode}</p>
            <p>{order.shippingAddress.phone}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
