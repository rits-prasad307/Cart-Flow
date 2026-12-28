import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Tag, ArrowRight, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { CartItemRow } from '../components/cart/CartItemRow';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { PageLoader } from '../components/common/Spinner';
import { formatCurrency } from '../utils/format';

export default function CartPage() {
  usePageTitle('Shopping Bag');
  const {
    cart,
    loading,
    mutating,
    updateItemQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  if (loading) return <PageLoader label="Loading your bag..." />;

  const hasIssues = cart.items.some((i) => !i.inStock || i.insufficientStock);
  const { pricing } = cart;

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const result = await applyCoupon(couponInput.trim());
    if (result.ok) setCouponInput('');
  };

  const handleCheckout = () => {
    if (hasIssues) return;
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
    } else {
      navigate('/checkout');
    }
  };

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Shopping Bag' }]} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-6">
        <div>
          <h1 className="font-serif text-4xl font-medium text-charcoal sm:text-5xl">
            Shopping Bag
          </h1>
          <p className="mt-1 text-sm text-stone tabular-nums">
            {cart.itemCount} item{cart.itemCount === 1 ? '' : 's'} · Prices verified by server
          </p>
        </div>
        {cart.items.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wideui text-stone hover:text-burgundy"
          >
            <Trash2 size={14} /> Clear Bag
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={ShoppingBag}
            title="Your shopping bag is empty"
            description="Discover our curated collection of apparel, leather goods, footwear, and quiet luxury essentials."
            actionLabel="Continue Shopping"
            actionTo="/shop"
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            {pricing.amountToFreeShipping > 0 && (
              <div className="mb-5 border border-champagne/30 bg-cream px-4 py-3 text-xs text-charcoal">
                Add{' '}
                <strong className="font-semibold tabular-nums">
                  {formatCurrency(pricing.amountToFreeShipping)}
                </strong>{' '}
                more to qualify for complimentary standard shipping.
              </div>
            )}

            {cart.items.map((item) => (
              <CartItemRow
                key={`${item.productId}-${item.variantId || 'base'}`}
                item={item}
                disabled={mutating}
                onUpdateQty={updateItemQuantity}
                onRemove={removeItem}
              />
            ))}

            <div className="mt-6">
              <Link
                to="/shop"
                className="text-xs font-medium uppercase tracking-wideui text-charcoal hover:text-burgundy hover:underline"
              >
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {/* Order Summary */}
          <aside className="self-start border border-sand bg-white p-6">
            <h2 className="font-serif text-2xl font-medium text-charcoal">Order Summary</h2>

            {/* Coupon Form */}
            <div className="mt-5 border-b border-sand pb-5">
              {cart.appliedCoupon ? (
                <div className="flex items-center justify-between border border-forest/30 bg-forest/5 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 text-forest">
                    <Tag size={14} />
                    <span className="font-medium">{cart.appliedCoupon.code}</span>
                    <span>(−{formatCurrency(cart.appliedCoupon.discountAmount)})</span>
                  </div>
                  <button
                    type="button"
                    disabled={mutating}
                    onClick={removeCoupon}
                    aria-label="Remove coupon"
                    className="text-stone hover:text-burgundy"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (e.g. WELCOME10)"
                    aria-label="Coupon code"
                    className="input-editorial flex-1 py-2 text-xs uppercase"
                  />
                  <button
                    type="submit"
                    disabled={mutating || !couponInput.trim()}
                    className="btn-secondary px-4 py-2"
                  >
                    Apply
                  </button>
                </form>
              )}
              {cart.couponError && (
                <p className="mt-2 text-xs text-burgundy">{cart.couponError}</p>
              )}
            </div>

            <dl className="mt-5 space-y-3 text-sm tabular-nums">
              <div className="flex justify-between text-stone">
                <dt>Subtotal</dt>
                <dd className="text-charcoal">{formatCurrency(pricing.subtotal)}</dd>
              </div>
              {pricing.discountAmount > 0 && (
                <div className="flex justify-between text-forest">
                  <dt>Discount</dt>
                  <dd>−{formatCurrency(pricing.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-stone">
                <dt>Standard Shipping</dt>
                <dd className="text-charcoal">
                  {pricing.shippingAmount === 0 ? 'Complimentary' : formatCurrency(pricing.shippingAmount)}
                </dd>
              </div>
              <div className="flex justify-between text-stone">
                <dt>Estimated GST ({pricing.taxRatePercent}%)</dt>
                <dd className="text-charcoal">{formatCurrency(pricing.taxAmount)}</dd>
              </div>
              <div className="flex justify-between border-t border-sand pt-4 text-base font-medium text-charcoal">
                <dt>Total</dt>
                <dd>{formatCurrency(pricing.totalAmount)}</dd>
              </div>
            </dl>

            {hasIssues && (
              <p className="mt-4 text-xs text-burgundy">
                Please resolve stock issues above before proceeding to checkout.
              </p>
            )}

            <button
              type="button"
              disabled={hasIssues || mutating}
              onClick={handleCheckout}
              className="btn-burgundy mt-6 w-full py-3.5"
            >
              Proceed to Checkout <ArrowRight size={15} />
            </button>

            {!isAuthenticated && (
              <p className="mt-3 text-center text-[11px] text-stone">
                You'll sign in before completing payment. Your bag stays saved.
              </p>
            )}
          </aside>
        </div>
      )}

      <ConfirmModal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={async () => {
          await clearCart();
          setConfirmClearOpen(false);
        }}
        title="Clear shopping bag?"
        description="This will remove all items and applied coupons from your bag."
        confirmLabel="Clear Bag"
        danger
        loading={mutating}
      />
    </div>
  );
}
