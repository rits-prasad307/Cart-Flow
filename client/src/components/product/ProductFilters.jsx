import { SlidersHorizontal, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export function ProductFilters({
  filters,
  facets = { categories: [], brands: [] },
  onChange,
  onReset,
  hideCategoryFilter = false,
  className,
}) {
  const hasActiveFilters =
    filters.category ||
    filters.brand ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.minRating ||
    filters.inStock === 'true';

  return (
    <aside className={cn('space-y-6', className)} aria-label="Product filters">
      <div className="flex items-center justify-between border-b border-sand pb-3">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wideui text-charcoal">
          <SlidersHorizontal size={14} /> Filters
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-burgundy hover:underline"
          >
            <X size={12} /> Clear All
          </button>
        )}
      </div>

      {/* Category */}
      {!hideCategoryFilter && facets.categories?.length > 0 && (
        <fieldset>
          <legend className="label-editorial mb-2.5">Category</legend>
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-charcoal">
              <input
                type="radio"
                name="category"
                checked={!filters.category}
                onChange={() => onChange({ category: '' })}
                className="accent-burgundy"
              />
              <span>All Collections</span>
            </label>
            {facets.categories.map((cat) => (
              <label
                key={cat.slug}
                className="flex cursor-pointer items-center gap-2.5 text-sm text-charcoal"
              >
                <input
                  type="radio"
                  name="category"
                  checked={filters.category === cat.slug}
                  onChange={() => onChange({ category: cat.slug })}
                  className="accent-burgundy"
                />
                <span>{cat.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {/* Price range */}
      <fieldset>
        <legend className="label-editorial mb-2.5">Price Range (₹)</legend>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={filters.minPrice || ''}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            aria-label="Minimum price"
            className="input-editorial px-3 py-2 text-xs tabular-nums"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={filters.maxPrice || ''}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            aria-label="Maximum price"
            className="input-editorial px-3 py-2 text-xs tabular-nums"
          />
        </div>
      </fieldset>

      {/* Brand */}
      {facets.brands?.length > 0 && (
        <fieldset>
          <legend className="label-editorial mb-2.5">Brand / House</legend>
          <select
            value={filters.brand || ''}
            onChange={(e) => onChange({ brand: e.target.value })}
            aria-label="Filter by brand"
            className="input-editorial text-xs"
          >
            <option value="">All Houses</option>
            {facets.brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </fieldset>
      )}

      {/* Minimum rating */}
      <fieldset>
        <legend className="label-editorial mb-2.5">Rating</legend>
        <select
          value={filters.minRating || ''}
          onChange={(e) => onChange({ minRating: e.target.value })}
          aria-label="Minimum rating"
          className="input-editorial text-xs"
        >
          <option value="">Any rating</option>
          <option value="4">4★ & above</option>
          <option value="3">3★ & above</option>
        </select>
      </fieldset>

      {/* Availability */}
      <fieldset>
        <legend className="label-editorial mb-2.5">Availability</legend>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-charcoal">
          <input
            type="checkbox"
            checked={filters.inStock === 'true'}
            onChange={(e) => onChange({ inStock: e.target.checked ? 'true' : '' })}
            className="h-4 w-4 accent-burgundy"
          />
          <span>In stock only</span>
        </label>
      </fieldset>
    </aside>
  );
}
