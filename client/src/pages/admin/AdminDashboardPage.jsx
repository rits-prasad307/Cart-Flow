import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Package,
  Clock,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { StatusBadge } from '../../components/common/Badge';
import { PageLoader } from '../../components/common/Spinner';
import { ErrorState } from '../../components/common/ErrorState';
import { formatCurrency, formatDate, getApiErrorMessage } from '../../utils/format';

export default function AdminDashboardPage() {
  usePageTitle('Admin Overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.analytics();
      setData(res.data?.data || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <PageLoader label="Aggregating live store analytics..." />;
  if (error || !data) return <ErrorState message={error} onRetry={loadAnalytics} />;

  const { metrics, lowStockProducts, recentOrders, bestSellingProducts, salesTrend } = data;

  const KPI_CARDS = [
    {
      label: 'Eligible Revenue',
      value: formatCurrency(metrics.totalRevenue),
      sub:
        metrics.demoRevenue > 0
          ? `Live: ${formatCurrency(metrics.liveRevenue)} · Demo: ${formatCurrency(metrics.demoRevenue)}`
          : `${metrics.paidOrdersCount} paid orders`,
      icon: IndianRupee,
    },
    {
      label: 'Total Orders',
      value: metrics.totalOrders,
      sub: `${metrics.pendingOrders} awaiting fulfillment`,
      icon: ShoppingBag,
    },
    {
      label: 'Customers',
      value: metrics.totalCustomers,
      sub: 'Registered members',
      icon: Users,
    },
    {
      label: 'Catalog Pieces',
      value: metrics.totalProducts,
      sub: `${metrics.lowStockCount} low stock`,
      icon: Package,
    },
    {
      label: 'Pending Orders',
      value: metrics.pendingOrders,
      sub: 'Action queue',
      icon: Clock,
    },
    {
      label: 'Low Stock Alerts',
      value: metrics.lowStockCount,
      sub: 'At or below threshold',
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
            Live Database Telemetry
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-charcoal">Dashboard Overview</h1>
        </div>
        <Link to="/admin/products/new" className="btn-burgundy py-2.5">
          + Add Product
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {KPI_CARDS.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="border border-sand bg-white p-5">
              <div className="flex items-start justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wideui text-stone">
                  {kpi.label}
                </span>
                <Icon size={17} className="text-champagne-dark" strokeWidth={1.5} />
              </div>
              <p className="mt-3 font-serif text-3xl font-medium text-charcoal tabular-nums">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-stone">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Sales Trend Chart */}
      <section className="border border-sand bg-white p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              Revenue Trend (Last 30 Days)
            </h2>
            <p className="text-xs text-stone">
              Calculated directly from paid and demo-paid orders in MongoDB.
            </p>
          </div>
        </div>
        {salesTrend.length === 0 ? (
          <div className="flex h-56 items-center justify-center border border-dashed border-sand bg-cream/40 text-sm text-stone">
            No completed orders yet in the last 30 days. Place a test order to populate this chart.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DBD0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B625A' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B625A' }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#5C1D24"
                  fill="#A68652"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Recent Orders */}
        <section className="border border-sand bg-white">
          <div className="flex items-center justify-between border-b border-sand px-5 py-4">
            <h2 className="font-serif text-2xl font-medium text-charcoal">Recent Orders</h2>
            <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs uppercase tracking-wideui text-burgundy hover:underline">
              View All <ArrowRight size={13} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            {recentOrders.length === 0 ? (
              <p className="p-6 text-sm text-stone">No orders recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-cream/60 uppercase tracking-wideui text-stone">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {recentOrders.map((o) => (
                    <tr key={o._id} className="hover:bg-cream/30">
                      <td className="px-4 py-3 font-medium">
                        <Link to={`/admin/orders/${o._id}`} className="text-charcoal hover:text-burgundy underline">
                          {o.orderNumber}
                        </Link>
                        <div className="text-[10px] text-stone">{formatDate(o.createdAt)}</div>
                      </td>
                      <td className="px-4 py-3 text-stone">{o.user?.name || '—'}</td>
                      <td className="px-4 py-3"><StatusBadge status={o.orderStatus} /></td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">
                        {formatCurrency(o.pricing?.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Low Stock & Best Sellers */}
        <div className="space-y-6">
          <section className="border border-sand bg-white">
            <div className="flex items-center justify-between border-b border-sand px-5 py-4">
              <h2 className="font-serif text-2xl font-medium text-charcoal">Low Stock Alerts</h2>
              <Link to="/admin/products" className="text-xs uppercase tracking-wideui text-burgundy hover:underline">
                Manage
              </Link>
            </div>
            <ul className="divide-y divide-sand/70 text-xs">
              {lowStockProducts.length === 0 ? (
                <li className="p-5 text-stone">All products are comfortably stocked.</li>
              ) : (
                lowStockProducts.map((p) => (
                  <li key={p._id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <Link to={`/admin/products/${p._id}/edit`} className="font-medium text-charcoal hover:text-burgundy">
                        {p.name}
                      </Link>
                      <p className="text-[11px] text-stone">{p.sku}</p>
                    </div>
                    <span className={`font-semibold tabular-nums ${p.stock === 0 ? 'text-burgundy' : 'text-amberwarm'}`}>
                      {p.stock} left
                    </span>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section className="border border-sand bg-white">
            <div className="border-b border-sand px-5 py-4">
              <h2 className="font-serif text-2xl font-medium text-charcoal">Best-Selling Pieces</h2>
            </div>
            <ul className="divide-y divide-sand/70 text-xs">
              {bestSellingProducts.map((p) => (
                <li key={p._id} className="flex items-center justify-between px-5 py-3">
                  <span className="font-medium text-charcoal">{p.name}</span>
                  <span className="text-stone tabular-nums">{p.salesCount} sold</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
