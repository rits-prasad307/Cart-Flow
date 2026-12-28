import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { StatusBadge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { formatCurrency, formatDate, getApiErrorMessage } from '../../utils/format';

export default function AdminOrdersPage() {
  usePageTitle('Manage Orders');
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listOrders({ q, orderStatus, paymentStatus, page, limit: 15 });
      setOrders(res.data?.data?.orders || []);
      setPagination(res.data?.data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [q, orderStatus, paymentStatus, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-medium text-charcoal">Orders</h1>
        <p className="text-xs text-stone tabular-nums">{pagination.total} total orders</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Order #, email, or recipient..."
          className="input-editorial max-w-xs py-2 text-xs"
        />
        <select value={orderStatus} onChange={(e) => { setOrderStatus(e.target.value); setPage(1); }} className="input-editorial w-auto py-2 text-xs">
          <option value="">All Order Statuses</option>
          {['pending_payment', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }} className="input-editorial w-auto py-2 text-xs">
          <option value="">All Payment States</option>
          {['pending', 'paid', 'demo_paid', 'failed', 'cancelled', 'refunded'].map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto border border-sand bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand bg-cream/60 text-[11px] uppercase tracking-wideui text-stone">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Fulfillment</th>
              <th className="px-4 py-3 font-medium">Payment</th>
              <th className="px-4 py-3 font-medium text-right">Total</th>
              <th className="px-4 py-3 font-medium text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/70">
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-stone">Loading orders...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-stone">No matching orders.</td></tr>
            ) : (
              orders.map((o) => (
                <tr key={o._id} className="hover:bg-cream/25">
                  <td className="px-4 py-3 font-medium tabular-nums">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-medium text-charcoal">{o.user?.name || o.shippingAddress?.fullName}</p>
                    <p className="text-stone">{o.contactEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone">{formatDate(o.createdAt)}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.orderStatus} /></td>
                  <td className="px-4 py-3"><StatusBadge status={o.paymentStatus} type="payment" /></td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{formatCurrency(o.pricing.totalAmount)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/admin/orders/${o._id}`} className="text-xs font-medium uppercase tracking-wideui text-burgundy hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
    </div>
  );
}
