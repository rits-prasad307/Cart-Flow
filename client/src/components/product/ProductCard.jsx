import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { PriceDisplay } from '../common/PriceDisplay';
import { RatingStars } from '../common/RatingStars';
import { Badge } from '../common/Badge';
import { getPrimaryImage, getDiscountPercent } from '../../utils/format';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { cn } from '../../utils/cn';

export function ProductCard({ product, layout = 'grid' }) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addItem, mutating } = useCart();

  const img = getPrimaryImage(product);
  const wished = isInWishlist(product._id);
  const outOfStock = (product.totalStock ?? product.stock) <= 0;
  const discount = getDiscountPercent(product.price, product.salePrice);
  const hasVariants = product.variants && product.variants.length > 0;

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || hasVariants) return;
    await addItem({ productId: product._id, quantity: 1 });
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  if (layout === 'list') {
    return (
      <article className="group flex flex-col gap-5 border border-sand bg-white p-4 transition-shadow hover:shadow-subtle sm:flex-row">
        <Link
          to={`/product/${product.slug}`}
          className="relative block aspect-[4/5] w-full shrink-0 overflow-hidden bg-cream sm:w-44"
        >
          <SafeImage
            src={img}
            alt={product.name}
            fallbackLabel={product.name}
            className="transition-transform duration-500 group-hover:scale-105"
          />
          {outOfStock && (
            <Badge variant="charcoal" className="absolute left-2.5 top-2.5">
              Out of Stock
            </Badge>
          )}
          {!outOfStock && discount > 0 && (
            <Badge variant="burgundy" className="absolute left-2.5 top-2.5">
              −{discount}%
            </Badge>
          )}
        </Link>
        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-editorial text-stone">
                  {product.category?.name || product.brand}
                </p>
                <Link to={`/product/${product.slug}`}>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-charcoal transition-colors group-hover:text-burgundy">
                    {product.name}
                  </h3>
                </Link>
              </div>
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                className="p-2 text-stone transition-colors hover:text-burgundy"
              >
                <Heart
                  size={18}
                  className={cn(wished && 'fill-burgundy text-burgundy')}
                  strokeWidth={1.5}
                />
              </button>
            </div>
            {product.ratingCount > 0 && (
              <RatingStars
                rating={product.ratingAverage}
                count={product.ratingCount}
                className="mt-1.5"
              />
            )}
            <p className="mt-3 line-clamp-2 text-sm text-stone">
              {product.shortDescription || product.description}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand/60 pt-4">
            <PriceDisplay
              price={product.price}
              salePrice={product.salePrice}
              size="md"
              showDiscount
            />
            {outOfStock ? (
              <Link to={`/product/${product.slug}`} className="btn-secondary py-2">
                View Details
              </Link>
            ) : hasVariants ? (
              <Link to={`/product/${product.slug}`} className="btn-primary py-2">
                Select Option
              </Link>
            ) : (
              <button
                type="button"
                disabled={mutating}
                onClick={handleQuickAdd}
                className="btn-primary py-2"
              >
                <ShoppingBag size={14} /> Add to Bag
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col border border-sand bg-white transition-all duration-300 hover:border-champagne/60 hover:shadow-editorial">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-cream">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <SafeImage
            src={img}
            alt={product.name}
            fallbackLabel={product.name}
            className="transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {outOfStock ? (
            <Badge variant="charcoal">Sold Out</Badge>
          ) : (
            <>
              {discount > 0 && <Badge variant="burgundy">−{discount}%</Badge>}
              {product.isNewArrival && discount === 0 && <Badge variant="gold">New</Badge>}
              {product.isBestSeller && !product.isNewArrival && discount === 0 && (
                <Badge variant="neutral">Best Seller</Badge>
              )}
            </>
          )}
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-ivory/90 text-charcoal backdrop-blur-sm transition-colors hover:bg-ivory hover:text-burgundy"
        >
          <Heart
            size={16}
            className={cn(wished && 'fill-burgundy text-burgundy')}
            strokeWidth={1.5}
          />
        </button>

        {/* Quick add overlay */}
        {!outOfStock && (
          <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100">
            {hasVariants ? (
              <Link
                to={`/product/${product.slug}`}
                className="flex w-full items-center justify-center gap-2 bg-charcoal/95 py-2.5 text-[11px] font-medium uppercase tracking-wideui text-ivory backdrop-blur-sm transition-colors hover:bg-burgundy"
              >
                Select Options
              </Link>
            ) : (
              <button
                type="button"
                disabled={mutating}
                onClick={handleQuickAdd}
                className="flex w-full items-center justify-center gap-2 bg-charcoal/95 py-2.5 text-[11px] font-medium uppercase tracking-wideui text-ivory backdrop-blur-sm transition-colors hover:bg-burgundy disabled:opacity-60"
              >
                <ShoppingBag size={13} /> Quick Add
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[10px] font-medium uppercase tracking-editorial text-stone">
          {product.brand || product.category?.name}
        </p>
        <Link to={`/product/${product.slug}`} className="mt-1">
          <h3 className="font-serif text-lg font-medium leading-snug text-charcoal transition-colors group-hover:text-burgundy line-clamp-2">
            {product.name}
          </h3>
        </Link>
        {product.ratingCount > 0 && (
          <RatingStars rating={product.ratingAverage} count={product.ratingCount} size={12} className="mt-1.5" />
        )}
        <div className="mt-auto pt-3">
          <PriceDisplay price={product.price} salePrice={product.salePrice} size="sm" />
        </div>
      </div>
    </article>
  );
}
