import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Search, Heart, User, ShoppingBag, Menu, X, ChevronDown, LayoutDashboard } from 'lucide-react';
import { Logo } from '../common/Logo';
import { AnnouncementBar } from './AnnouncementBar';
import { SearchOverlay } from '../product/SearchOverlay';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { catalogApi } from '../../services/endpoints';
import { cn } from '../../utils/cn';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/shop?newArrival=true', label: 'New Arrivals' },
  { to: '/shop?bestSeller=true', label: 'Best Sellers' },
];

export function Header() {
  const { cart } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setCatOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    catalogApi
      .listCategories()
      .then((res) => setCategories(res.data?.data?.categories || []))
      .catch(() => {});
  }, []);

  return (
    <>
      <AnnouncementBar />
      <header className="sticky top-0 z-40 border-b border-sand bg-ivory/95 backdrop-blur-md">
        <div className="container-editorial flex h-20 items-center justify-between gap-4">
          {/* Mobile Menu Trigger + Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 text-charcoal lg:hidden"
            >
              <Menu size={22} strokeWidth={1.5} />
            </button>
            <Logo />
          </div>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  'text-[11px] font-medium uppercase tracking-wideui transition-colors hover:text-burgundy',
                  isActive ? 'text-burgundy' : 'text-charcoal'
                )
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/shop"
              className={({ isActive }) =>
                cn(
                  'text-[11px] font-medium uppercase tracking-wideui transition-colors hover:text-burgundy',
                  isActive && !location.search ? 'text-burgundy' : 'text-charcoal'
                )
              }
            >
              Shop
            </NavLink>

            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatOpen((v) => !v)}
                aria-expanded={catOpen}
                className="inline-flex items-center gap-1 py-2 text-[11px] font-medium uppercase tracking-wideui text-charcoal transition-colors hover:text-burgundy"
              >
                Categories <ChevronDown size={13} />
              </button>
              {catOpen && (
                <div className="absolute left-0 top-full w-60 border border-sand bg-white py-2 shadow-editorial">
                  {categories.length === 0 ? (
                    <span className="block px-4 py-2 text-xs text-stone">Loading collections...</span>
                  ) : (
                    categories.map((cat) => (
                      <Link
                        key={cat._id}
                        to={`/category/${cat.slug}`}
                        className="flex items-center justify-between px-4 py-2.5 text-xs text-charcoal transition-colors hover:bg-cream hover:text-burgundy"
                      >
                        <span>{cat.name}</span>
                        <span className="text-[10px] text-stone tabular-nums">
                          {cat.productCount}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <Link
              to="/shop?newArrival=true"
              className="text-[11px] font-medium uppercase tracking-wideui text-charcoal transition-colors hover:text-burgundy"
            >
              New Arrivals
            </Link>
            <Link
              to="/shop?bestSeller=true"
              className="text-[11px] font-medium uppercase tracking-wideui text-charcoal transition-colors hover:text-burgundy"
            >
              Best Sellers
            </Link>
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="hidden items-center gap-1.5 border border-champagne/40 bg-champagne/10 px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wideui text-champagne-dark hover:bg-champagne/20 md:inline-flex"
                title="Admin Dashboard"
              >
                <LayoutDashboard size={13} /> Admin
              </Link>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              className="p-2 text-charcoal transition-colors hover:text-burgundy"
            >
              <Search size={19} strokeWidth={1.5} />
            </button>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistCount} items)`}
              className="relative p-2 text-charcoal transition-colors hover:text-burgundy"
            >
              <Heart size={19} strokeWidth={1.5} />
              {wishlistCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-champagne px-1 text-[9px] font-semibold text-ivory tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              aria-label={isAuthenticated ? `Account (${user?.name})` : 'Sign in'}
              className="p-2 text-charcoal transition-colors hover:text-burgundy"
            >
              <User size={19} strokeWidth={1.5} />
            </Link>

            <Link
              to="/cart"
              aria-label={`Shopping bag (${cart.itemCount} items)`}
              className="relative inline-flex items-center gap-1.5 p-2 text-charcoal transition-colors hover:text-burgundy"
            >
              <ShoppingBag size={19} strokeWidth={1.5} />
              <span
                data-testid="header-cart-count"
                className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-charcoal px-1 text-[10px] font-medium text-ivory tabular-nums"
              >
                {cart.itemCount || 0}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-charcoal/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto bg-ivory p-6 shadow-editorial"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-sand pb-4">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1 text-charcoal"
              >
                <X size={22} />
              </button>
            </div>

            <nav className="mt-6 flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="border-b border-sand/60 py-3 text-xs font-medium uppercase tracking-wideui text-charcoal hover:text-burgundy"
                >
                  {item.label}
                </Link>
              ))}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="border-b border-sand/60 py-3 text-xs font-medium uppercase tracking-wideui text-champagne-dark"
                >
                  Admin Dashboard
                </Link>
              )}
            </nav>

            {categories.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-[10px] font-medium uppercase tracking-editorial text-stone">
                  Categories
                </p>
                <div className="flex flex-col gap-1">
                  {categories.map((cat) => (
                    <Link
                      key={cat._id}
                      to={`/category/${cat.slug}`}
                      className="py-1.5 text-sm text-charcoal hover:text-burgundy"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-auto border-t border-sand pt-5 text-xs text-stone">
              <Link to={isAuthenticated ? '/account' : '/login'} className="block py-1.5 text-charcoal">
                {isAuthenticated ? `Account (${user?.name})` : 'Sign In / Create Account'}
              </Link>
              <Link to="/contact" className="block py-1.5 hover:text-charcoal">
                Contact Concierge
              </Link>
            </div>
          </div>
        </div>
      )}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
