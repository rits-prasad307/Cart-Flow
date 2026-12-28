import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, MapPin, Heart, LogOut, LayoutDashboard, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { userApi, orderApi } from '../services/endpoints';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { StatusBadge } from '../components/common/Badge';
import { formatCurrency, formatDate, getApiErrorMessage } from '../utils/format';

export default function AccountPage() {
  usePageTitle('My Account');
  const { user, setUser, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user]);

  useEffect(() => {
    orderApi
      .listMine({ limit: 10 })
      .then((res) => setOrders(res.data?.data?.orders || []))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await userApi.updateProfile({ name: name.trim(), phone: phone.trim() });
      setUser(res.data.data.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      await userApi.changePassword(pwd);
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out.');
    navigate('/');
  };

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'My Account' }]} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-6">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
            Member Profile
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-charcoal sm:text-5xl">
            Welcome, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-stone">{user?.email}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isAdmin && (
            <Link to="/admin" className="btn-primary py-2.5">
              <LayoutDashboard size={14} /> Admin Console
            </Link>
          )}
          <button type="button" onClick={handleLogout} className="btn-secondary py-2.5">
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>

      {/* Shortcuts */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to="/account/addresses"
          className="flex items-center gap-4 border border-sand bg-white p-5 transition-colors hover:border-champagne"
        >
          <MapPin size={20} className="text-champagne-dark" />
          <div>
            <h2 className="font-serif text-xl font-medium text-charcoal">Saved Addresses</h2>
            <p className="text-xs text-stone">{user?.addresses?.length || 0} saved</p>
          </div>
        </Link>
        <Link
          to="/wishlist"
          className="flex items-center gap-4 border border-sand bg-white p-5 transition-colors hover:border-champagne"
        >
          <Heart size={20} className="text-champagne-dark" />
          <div>
            <h2 className="font-serif text-xl font-medium text-charcoal">Wishlist</h2>
            <p className="text-xs text-stone">View saved pieces</p>
          </div>
        </Link>
        <Link
          to="/shop"
          className="flex items-center gap-4 border border-sand bg-white p-5 transition-colors hover:border-champagne"
        >
          <Package size={20} className="text-champagne-dark" />
          <div>
            <h2 className="font-serif text-xl font-medium text-charcoal">Order History</h2>
            <p className="text-xs text-stone">{orders.length} recent order(s)</p>
          </div>
        </Link>
      </div>

      {/* Orders */}
      <section className="mt-10">
        <h2 className="font-serif text-3xl font-medium text-charcoal">Recent Orders</h2>
        <div className="mt-4 overflow-x-auto border border-sand bg-white">
          {loadingOrders ? (
            <p className="p-6 text-sm text-stone">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-stone">
              You haven't placed any orders yet.{' '}
              <Link to="/shop" className="text-burgundy underline">Explore the collection</Link>.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sand bg-cream/60 text-[11px] uppercase tracking-wideui text-stone">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Payment</th>
                  <th className="px-5 py-3 font-medium text-right">Total</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-cream/30">
                    <td className="px-5 py-4 font-medium text-charcoal tabular-nums">
                      {order.orderNumber}
                    </td>
                    <td className="px-5 py-4 text-stone">{formatDate(order.createdAt)}</td>
                    <td className="px-5 py-4"><StatusBadge status={order.orderStatus} /></td>
                    <td className="px-5 py-4"><StatusBadge status={order.paymentStatus} type="payment" /></td>
                    <td className="px-5 py-4 text-right font-medium tabular-nums">
                      {formatCurrency(order.pricing.totalAmount)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/account/orders/${order._id}`}
                        className="text-xs font-medium uppercase tracking-wideui text-burgundy hover:underline"
                      >
                        Track
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Profile & Password */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <form onSubmit={handleProfileSave} className="border border-sand bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-sand pb-3">
            <User size={18} className="text-champagne-dark" />
            <h2 className="font-serif text-2xl font-medium text-charcoal">Profile Details</h2>
          </div>
          <div>
            <label htmlFor="prof-name" className="label-editorial">Full Name</label>
            <input id="prof-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="input-editorial" />
          </div>
          <div>
            <label htmlFor="prof-email" className="label-editorial">Email Address</label>
            <input id="prof-email" type="email" value={user?.email || ''} disabled className="input-editorial" />
          </div>
          <div>
            <label htmlFor="prof-phone" className="label-editorial">Phone</label>
            <input id="prof-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-editorial" />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="border border-sand bg-white p-6 space-y-4">
          <h2 className="border-b border-sand pb-3 font-serif text-2xl font-medium text-charcoal">
            Change Password
          </h2>
          <div>
            <label htmlFor="cp-curr" className="label-editorial">Current Password</label>
            <input
              id="cp-curr"
              type="password"
              required
              value={pwd.currentPassword}
              onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
              className="input-editorial"
            />
          </div>
          <div>
            <label htmlFor="cp-new" className="label-editorial">New Password</label>
            <input
              id="cp-new"
              type="password"
              required
              minLength={8}
              value={pwd.newPassword}
              onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
              className="input-editorial"
            />
          </div>
          <div>
            <label htmlFor="cp-conf" className="label-editorial">Confirm New Password</label>
            <input
              id="cp-conf"
              type="password"
              required
              value={pwd.confirmPassword}
              onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })}
              className="input-editorial"
            />
          </div>
          <button type="submit" disabled={savingPwd} className="btn-secondary">
            {savingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
