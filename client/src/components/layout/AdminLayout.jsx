import { useState } from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  Users,
  TicketPercent,
  MessageSquareQuote,
  Settings,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/users', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderNav = () => (
    <div className="flex h-full flex-col">
      <div className="border-b border-ivory/10 px-6 py-5">
        <Logo inverted to="/admin" />
        <p className="mt-2 text-[10px] uppercase tracking-editorial text-champagne-light">
          Management Console
        </p>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Admin navigation">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium uppercase tracking-wideui transition-colors',
                  isActive
                    ? 'bg-burgundy text-ivory'
                    : 'text-ivory/75 hover:bg-ivory/10 hover:text-ivory'
                )
              }
            >
              <Icon size={16} strokeWidth={1.6} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      <div className="space-y-2 border-t border-ivory/10 p-4">
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 text-xs text-ivory/75 hover:text-ivory"
        >
          <ArrowLeft size={15} /> Back to Storefront
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 px-3 py-2 text-xs text-ivory/75 hover:text-champagne-light"
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 bg-charcoal text-ivory lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderNav()}</div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-charcoal/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="relative h-full w-64 bg-charcoal text-ivory shadow-editorial"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin menu"
              className="absolute right-3 top-3 p-1 text-ivory/75 hover:text-ivory"
            >
              <X size={20} />
            </button>
            {renderNav()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sand bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="p-1.5 text-charcoal lg:hidden"
            >
              <Menu size={20} />
            </button>
            <span className="text-xs font-medium uppercase tracking-wideui text-stone">
              Cart Flow Administration
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs font-medium text-charcoal">{user?.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-champagne-dark">
                Administrator
              </p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
