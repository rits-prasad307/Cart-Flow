import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { EmptyState } from '../components/common/EmptyState';
import { SafeImage } from '../components/common/SafeImage';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { getPrimaryImage } from '../utils/format';

export default function WishlistPage() {
  usePageTitle('Wishlist');
  const { items, toggleWishlist } = useWishlist();
  const { addItem, mutating } = useCart();

  const handleMoveToBag = async (product) => {
    const hasVariants = product.variants && product.variants.length > 0;
    const defaultVariant = hasVariants
      ? product.variants.find((v) => v.stock > 0) || product.variants[0]
      : null;

    const ok = await addItem({
      productId: product._id,
      variantId: defaultVariant ? defaultVariant._id : null,
      quantity: 1,
    });
    if (ok) {
      await toggleWishlist(product);
    }
  };

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Wishlist' }]} />
      <h1 className="font-serif text-4xl font-medium text-charcoal sm:text-5xl">Saved Pieces</h1>
      <p className="mt-2 text-sm text-stone">
        {items.length} item{items.length === 1 ? '' : 's'} saved for later.
      </p>

      <div className="mt-8">
        {items.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart icon on any piece to curate your personal edit."
            actionLabel="Browse Collection"
            actionTo="/shop"
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((product) => {
              const outOfStock = (product.totalStock ?? product.stock) <= 0;
              return (
                <article key={product._id} className="flex flex-col border border-sand bg-white">
                  <Link
                    to={`/product/${product.slug}`}
                    className="relative aspect-[4/5] overflow-hidden bg-cream"
                  >
                    <SafeImage
                      src={getPrimaryImage(product)}
                      alt={product.name}
                      fallbackLabel={product.name}
                    />
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[10px] font-medium uppercase tracking-editorial text-stone">
                      {product.brand}
                    </p>
                    <Link
                      to={`/product/${product.slug}`}
                      className="mt-1 font-serif text-lg font-medium text-charcoal hover:text-burgundy"
                    >
                      {product.name}
                    </Link>
                    <PriceDisplay
                      price={product.price}
                      salePrice={product.salePrice}
                      size="sm"
                      className="mt-2"
                    />
                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <button
                        type="button"
                        disabled={outOfStock || mutating}
                        onClick={() => handleMoveToBag(product)}
                        className="btn-primary flex-1 px-3 py-2.5 text-[10px]"
                      >
                        <ShoppingBag size={13} />
                        {outOfStock ? 'Sold Out' : 'Move to Bag'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="flex h-9 w-9 items-center justify-center border border-sand text-stone hover:border-burgundy hover:text-burgundy"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
