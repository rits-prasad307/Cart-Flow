import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { orderApi } from '../services/endpoints';
import { usePageTitle } from '../hooks/usePageTitle';
import { StatusBadge } from '../components/common/Badge';
import { PageLoader } from '../components/common/Spinner';
import { formatCurrency } from '../utils/format';

export default function CheckoutSuccessPage() {
  usePageTitle('Order Confirmed');
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId));

  useEffect(() => {
    if (!orderId) return;
    orderApi
      .getOne(orderId)
      .then((res) => setOrder(res.data?.data?.order || null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <PageLoader label="Loading your order confirmation..." />;

  return (
    <div className="container-editorial py-16">
      <div className="mx-auto max-w-2xl border border-sand bg-white p-8 text-center sm:p-12">
        <CheckCircle2 size={44} className="mx-auto text-forest" strokeWidth={1.3} />
        <p className="mt-4 text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
          Thank You for Your Order
        </p>
        <h1 className="mt-2 font-serif text-4xl font-medium text-charcoal sm:text-5xl">
          Order Confirmed
        </h1>
        {order ? (
          <>
            <p className="mt-3 text-sm text-stone">
              Order <strong className="text-charcoal">{order.orderNumber}</strong> has been confirmed.
            </p>
            {order.paymentMode === 'demo' && (
              <div className="mt-4 border border-amberwarm/40 bg-amberwarm/10 p-3 text-xs text-amberwarm">
                Recorded via <strong>Local Demonstration Payment Mode</strong> — not a real monetary transaction.
              </div>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <StatusBadge status={order.orderStatus} />
              <StatusBadge status={order.paymentStatus} type="payment" />
            </div>
            <div className="mt-8 border-t border-sand pt-6 text-left text-sm">
              <ul className="divide-y divide-sand/70">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between py-2.5">
                    <span className="text-charcoal">{item.name} × {item.quantity}</span>
                    <span className="tabular-nums">{formatCurrency(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-sand pt-3 font-medium">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(order.pricing.totalAmount)}</span>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to={`/account/orders/${order._id}`} className="btn-burgundy">
                Track Order
              </Link>
              <Link to="/shop" className="btn-secondary">
                Continue Shopping
              </Link>
            </div>
          </>
        ) : (
          <div className="mt-6">
            <p className="text-sm text-stone">View your order details inside your account.</p>
            <Link to="/account" className="btn-primary mt-6">Go to Account</Link>
          </div>
        )}
      </div>
    </div>
  );
}
