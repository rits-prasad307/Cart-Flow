import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react';
import { catalogApi } from '../services/endpoints';
import { usePageTitle } from '../hooks/usePageTitle';
import { useDebounce } from '../hooks/useDebounce';
import { ProductGrid } from '../components/product/ProductGrid';
import { ProductFilters } from '../components/product/ProductFilters';
import { Pagination } from '../components/common/Pagination';
import { ErrorState } from '../components/common/ErrorState';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { getApiErrorMessage } from '../utils/format';

export default function ShopPage({ presetCategory = null, categoryMeta = null, pageTitle = 'Shop All' }) {
  usePageTitle(categoryMeta?.name || pageTitle);
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [facets, setFacets] = useState({ categories: [], brands: [] });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [layout, setLayout] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filters = {
    q: searchParams.get('q') || '',
    category: presetCategory || searchParams.get('category') || '',
    brand: searchParams.get('brand') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minRating: searchParams.get('minRating') || '',
    inStock: searchParams.get('inStock') || '',
    featured: searchParams.get('featured') || '',
    newArrival: searchParams.get('newArrival') || '',
    bestSeller: searchParams.get('bestSeller') || '',
    tag: searchParams.get('tag') || '',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page') || 1),
  };

  const [searchInput, setSearchInput] = useState(filters.q);
  const debouncedSearch = useDebounce(searchInput, 300);

  useEffect(() => {
    setSearchInput(filters.q);
  }, [filters.q]);

  const updateParams = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([k, v]) => {
        if (v === '' || v === null || v === undefined) {
          next.delete(k);
        } else {
          next.set(k, String(v));
        }
      });
      if (!Object.prototype.hasOwnProperty.call(patch, 'page')) {
        next.set('page', '1');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    if (debouncedSearch !== filters.q) {
      updateParams({ q: debouncedSearch });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.listProducts({
        ...filters,
        limit: 12,
      });
      const data = res.data?.data;
      setProducts(data?.products || []);
      setPagination(data?.pagination || { page: 1, totalPages: 1, total: 0 });
      if (data?.facets) setFacets(data.facets);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load products.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString(), presetCategory]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const heading =
    categoryMeta?.name ||
    (filters.tag === 'everyday-essentials'
      ? 'Everyday Essentials'
      : filters.maxPrice === '199'
        ? 'Under ₹199'
        : filters.maxPrice === '499'
          ? 'Under ₹499'
          : filters.newArrival === 'true'
            ? 'New Arrivals'
            : filters.bestSeller === 'true'
              ? 'Best Sellers'
              : filters.featured === 'true'
                ? 'Featured Picks'
                : filters.q
                  ? `Search: "${filters.q}"`
                  : 'All Collections');

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb
        items={
          categoryMeta
            ? [{ label: 'Shop', to: '/shop' }, { label: categoryMeta.name }]
            : [{ label: heading }]
        }
      />

      <div className="mb-10 border-b border-sand pb-8">
        <h1 className="font-serif text-4xl font-medium text-charcoal sm:text-5xl">{heading}</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone">
          {categoryMeta?.description ||
            'Affordable everyday Indian clothing, footwear, bags, home basics, and mobile accessories — illustrative demo catalog with server-verified pricing.'}
        </p>
        {!presetCategory && (
          <div className="mt-5 flex flex-wrap gap-2">
            {[
              { label: 'All Items', active: !filters.maxPrice && !filters.tag && !filters.category, patch: { maxPrice: '', minPrice: '', tag: '', category: '' } },
              { label: 'Under ₹199', active: filters.maxPrice === '199', patch: { maxPrice: '199', minPrice: '', tag: '', sort: 'price_asc' } },
              { label: 'Under ₹499', active: filters.maxPrice === '499', patch: { maxPrice: '499', minPrice: '', tag: '', sort: 'price_asc' } },
              { label: 'Everyday Essentials', active: filters.tag === 'everyday-essentials', patch: { tag: 'everyday-essentials', maxPrice: '', minPrice: '', sort: 'popular' } },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => updateParams(chip.patch)}
                className={`border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-wideui transition-colors ${
                  chip.active
                    ? 'border-charcoal bg-charcoal text-ivory'
                    : 'border-sand bg-white text-charcoal hover:border-champagne'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="btn-secondary px-4 py-2 lg:hidden"
          >
            <SlidersHorizontal size={14} /> Filters
          </button>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Filter by name, brand, or keyword..."
            aria-label="Search within catalog"
            className="input-editorial max-w-xs py-2 text-xs"
          />
          <p className="text-xs text-stone tabular-nums">
            {loading ? 'Loading...' : `${pagination.total} piece${pagination.total === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={filters.sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sort products"
            className="input-editorial w-auto py-2 pr-8 text-xs"
          >
            <option value="newest">Sort: Newest</option>
            <option value="popular">Sort: Best Selling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>

          <div className="hidden border border-sand bg-white sm:flex">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              className={`p-2 ${layout === 'grid' ? 'bg-charcoal text-ivory' : 'text-stone hover:text-charcoal'}`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="List view"
              className={`p-2 ${layout === 'list' ? 'bg-charcoal text-ivory' : 'text-stone hover:text-charcoal'}`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
        <div className="hidden lg:block">
          <div className="sticky top-28 border border-sand bg-white p-5">
            <ProductFilters
              filters={filters}
              facets={facets}
              onChange={updateParams}
              onReset={clearAllFilters}
              hideCategoryFilter={Boolean(presetCategory)}
            />
          </div>
        </div>

        <div>
          {error ? (
            <ErrorState message={error} onRetry={fetchCatalog} />
          ) : (
            <>
              <ProductGrid
                products={products}
                loading={loading}
                layout={layout}
                emptyActionLabel="Clear All Filters"
                onEmptyAction={clearAllFilters}
              />
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(p) => {
                  updateParams({ page: p });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/50 lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
        >
          <div
            className="h-full w-80 max-w-[90vw] overflow-y-auto bg-ivory p-6 shadow-editorial"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-serif text-2xl font-medium">Filter Pieces</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X size={20} />
              </button>
            </div>
            <ProductFilters
              filters={filters}
              facets={facets}
              onChange={updateParams}
              onReset={() => {
                clearAllFilters();
                setMobileFiltersOpen(false);
              }}
              hideCategoryFilter={Boolean(presetCategory)}
            />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="btn-primary mt-6 w-full"
            >
              Show Results ({pagination.total})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
