import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, ShoppingBag, Share2, Truck, RotateCcw, ShieldCheck, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { catalogApi } from '../services/endpoints';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { ProductGallery } from '../components/product/ProductGallery';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { RatingStars } from '../components/common/RatingStars';
import { QuantitySelector } from '../components/common/QuantitySelector';
import { ProductGrid } from '../components/product/ProductGrid';
import { Badge } from '../components/common/Badge';
import { PageLoader } from '../components/common/Spinner';
import { ErrorState } from '../components/common/ErrorState';
import { formatDate, getApiErrorMessage } from '../utils/format';
import { cn } from '../utils/cn';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem, mutating } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const { settings } = useStoreSettings();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  usePageTitle(product?.name || 'Product Details');

  const fetchProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.getProduct(slug);
      const data = res.data?.data;
      setProduct(data.product);
      setReviews(data.reviews || []);
      setRelated(data.relatedProducts || []);
      setQuantity(1);
      if (data.product.variants?.length > 0) {
        const firstInStock = data.product.variants.find((v) => v.stock > 0) || data.product.variants[0];
        setSelectedVariantId(firstInStock._id);
      } else {
        setSelectedVariantId(null);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Product not found.'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchProduct();
    window.scrollTo({ top: 0 });
  }, [fetchProduct]);

  if (loading) return <PageLoader label="Loading piece..." />;
  if (error || !product) {
    return (
      <div className="container-editorial py-16">
        <ErrorState title="Product unavailable" message={error || 'This item could not be found.'} onRetry={fetchProduct} />
      </div>
    );
  }

  const activeVariant =
    product.variants?.length > 0
      ? product.variants.find((v) => v._id === selectedVariantId) || product.variants[0]
      : null;

  const availableStock = activeVariant ? activeVariant.stock : product.stock;
  const outOfStock = availableStock <= 0;
  const displayPrice =
    activeVariant?.priceOverride !== null && activeVariant?.priceOverride !== undefined
      ? activeVariant.priceOverride
      : product.price;
  const displaySalePrice =
    activeVariant?.priceOverride !== null && activeVariant?.priceOverride !== undefined
      ? null
      : product.salePrice;

  const wished = isInWishlist(product._id);

  const handleAddToCart = async () => {
    if (outOfStock) return;
    await addItem({
      productId: product._id,
      variantId: activeVariant ? activeVariant._id : null,
      quantity,
    });
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url: shareUrl });
        return;
      } catch {
        // user cancelled share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Product link copied to clipboard.');
    } catch {
      toast.error('Could not copy link.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim() || reviewComment.trim().length < 8) {
      toast.error('Please write at least 8 characters for your review.');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await catalogApi.addReview(product._id, {
        rating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      setReviews((prev) => [res.data.data.review, ...prev]);
      setReviewTitle('');
      setReviewComment('');
      setRating(5);
      toast.success('Thank you for your review!');
      fetchProduct();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not submit review.'));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb
        items={[
          { label: 'Shop', to: '/shop' },
          ...(product.category
            ? [{ label: product.category.name, to: `/category/${product.category.slug}` }]
            : []),
          { label: product.name },
        ]}
      />

      {/* Product Showcase */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-14">
        <ProductGallery images={product.images} productName={product.name} />

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
              {product.brand}
            </span>
            {product.isNewArrival && <Badge variant="gold">New Arrival</Badge>}
            {product.isBestSeller && <Badge variant="neutral">Best Seller</Badge>}
          </div>

          <h1 className="mt-2 font-serif text-4xl font-medium leading-tight text-charcoal sm:text-5xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <RatingStars rating={product.ratingAverage} count={product.ratingCount} showValue />
            <span className="text-xs text-stone">
              SKU: {activeVariant?.sku || product.sku}
            </span>
          </div>

          <div className="mt-5 border-y border-sand py-5">
            <PriceDisplay
              price={displayPrice}
              salePrice={displaySalePrice}
              size="lg"
              showDiscount
            />
            <p className="mt-2 text-xs text-stone">Inclusive of applicable taxes at checkout preview</p>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-stone">
            {product.shortDescription || product.description}
          </p>

          {/* Variants */}
          {product.variants?.length > 0 && (
            <div className="mt-6">
              <p className="label-editorial mb-2.5">
                Select Option:{' '}
                <span className="text-charcoal">{activeVariant?.label}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = activeVariant?._id === variant._id;
                  const disabled = variant.stock <= 0;
                  return (
                    <button
                      key={variant._id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant._id);
                        setQuantity(1);
                      }}
                      className={cn(
                        'border px-4 py-2 text-xs font-medium transition-colors',
                        selected
                          ? 'border-charcoal bg-charcoal text-ivory'
                          : disabled
                            ? 'border-sand bg-cream text-stone/60 line-through'
                            : 'border-sand bg-white text-charcoal hover:border-charcoal'
                      )}
                    >
                      {variant.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock indicator */}
          <div className="mt-5 text-xs">
            {outOfStock ? (
              <span className="font-medium text-burgundy">Out of stock</span>
            ) : availableStock <= 5 ? (
              <span className="font-medium text-amberwarm">
                Only {availableStock} left — order soon
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-forest">
                <Check size={14} /> In stock & ready to dispatch
              </span>
            )}
          </div>

          {/* Quantity + Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantitySelector
              value={quantity}
              min={1}
              max={Math.max(1, availableStock)}
              disabled={outOfStock || mutating}
              onChange={setQuantity}
            />
            <button
              type="button"
              disabled={outOfStock || mutating}
              onClick={handleAddToCart}
              className="btn-burgundy flex-1 py-3"
            >
              <ShoppingBag size={16} />
              {outOfStock ? 'Out of Stock' : mutating ? 'Adding...' : 'Add to Bag'}
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
              className="flex h-11 w-11 items-center justify-center border border-sand bg-white text-charcoal transition-colors hover:border-burgundy hover:text-burgundy"
            >
              <Heart
                size={18}
                className={cn(wished && 'fill-burgundy text-burgundy')}
                strokeWidth={1.5}
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share product"
              className="flex h-11 w-11 items-center justify-center border border-sand bg-white text-charcoal transition-colors hover:border-charcoal"
            >
              <Share2 size={17} strokeWidth={1.5} />
            </button>
          </div>

          {/* Delivery Info */}
          <div className="mt-8 grid grid-cols-1 gap-3 border border-sand bg-white p-4 text-xs text-stone sm:grid-cols-3">
            <div className="flex items-center gap-2.5">
              <Truck size={16} className="shrink-0 text-champagne-dark" />
              <span>Free delivery over ₹{settings.freeShippingThreshold ?? 499}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <RotateCcw size={16} className="shrink-0 text-champagne-dark" />
              <span>14-day easy returns</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={16} className="shrink-0 text-champagne-dark" />
              <span>Verified checkout</span>
            </div>
          </div>

          {product.isDemoData && (
            <p className="mt-3 text-[11px] text-stone/90">
              Demo listing: {product.priceReferenceNote || 'Illustrative Indian marketplace pricing for project demonstration.'}
            </p>
          )}

          {/* Details & Materials */}
          <div className="mt-8 space-y-5 border-t border-sand pt-6 text-sm text-stone">
            <div>
              <h2 className="label-editorial mb-1.5 font-sans">About this piece</h2>
              <p className="leading-relaxed text-charcoal/90">{product.description}</p>
            </div>
            {product.materials && (
              <div>
                <h2 className="label-editorial mb-1 font-sans">Materials</h2>
                <p className="text-charcoal/90">{product.materials}</p>
              </div>
            )}
            {product.careInstructions && (
              <div>
                <h2 className="label-editorial mb-1 font-sans">Care</h2>
                <p className="text-charcoal/90">{product.careInstructions}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-20 border-t border-sand pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <h2 className="font-serif text-3xl font-medium text-charcoal">
              Client Reviews ({reviews.length})
            </h2>
            <div className="mt-6 space-y-5">
              {reviews.length === 0 ? (
                <p className="border border-sand bg-white p-6 text-sm text-stone">
                  No reviews yet. Be the first to share your thoughts on this piece.
                </p>
              ) : (
                reviews.map((rev) => (
                  <article key={rev._id} className="border border-sand bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <RatingStars rating={rev.rating} size={13} />
                      <span className="text-[11px] text-stone">{formatDate(rev.createdAt)}</span>
                    </div>
                    {rev.title && (
                      <h3 className="mt-2 font-serif text-xl font-medium text-charcoal">
                        {rev.title}
                      </h3>
                    )}
                    <p className="mt-1.5 text-sm leading-relaxed text-stone">{rev.comment}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-charcoal">{rev.authorName}</span>
                      {rev.isVerifiedPurchase && <Badge variant="success">Verified Purchase</Badge>}
                      {rev.isDemo && <Badge variant="neutral">Demo Content</Badge>}
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>

          <div className="border border-sand bg-white p-6 self-start">
            <h3 className="font-serif text-2xl font-medium text-charcoal">Write a Review</h3>
            {isAuthenticated ? (
              <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="label-editorial">Rating</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="input-editorial text-xs"
                  >
                    <option value={5}>5 — Exceptional</option>
                    <option value={4}>4 — Very Good</option>
                    <option value={3}>3 — Good</option>
                    <option value={2}>2 — Fair</option>
                    <option value={1}>1 — Poor</option>
                  </select>
                </div>
                <div>
                  <label className="label-editorial" htmlFor="rev-title">
                    Headline (optional)
                  </label>
                  <input
                    id="rev-title"
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Sum up your experience"
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="label-editorial" htmlFor="rev-comment">
                    Your Review
                  </label>
                  <textarea
                    id="rev-comment"
                    required
                    minLength={8}
                    rows={4}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share details on quality, fit, and finish..."
                    className="input-editorial"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn-primary w-full"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div className="mt-4 text-sm text-stone">
                <p>Please sign in to leave a review for this piece.</p>
                <Link to="/login" className="btn-secondary mt-4 w-full">
                  Sign In
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-sand pt-14">
          <h2 className="mb-8 font-serif text-3xl font-medium text-charcoal">You May Also Like</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
