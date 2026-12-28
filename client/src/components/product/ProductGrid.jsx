import { ProductCard } from './ProductCard';
import { ProductGridSkeleton } from '../common/Skeleton';
import { EmptyState } from '../common/EmptyState';
import { Search } from 'lucide-react';

export function ProductGrid({
  products = [],
  loading = false,
  layout = 'grid',
  emptyTitle = 'No pieces match your selection',
  emptyDescription = 'Try adjusting your filters or exploring another collection.',
  emptyActionLabel,
  onEmptyAction,
}) {
  if (loading) {
    return <ProductGridSkeleton count={8} />;
  }

  if (!products.length) {
    return (
      <EmptyState
        icon={Search}
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  if (layout === 'list') {
    return (
      <div className="space-y-4">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} layout="list" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} layout="grid" />
      ))}
    </div>
  );
}
