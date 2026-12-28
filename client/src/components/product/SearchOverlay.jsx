import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { catalogApi } from '../../services/endpoints';
import { useDebounce } from '../../hooks/useDebounce';
import { SafeImage } from '../common/SafeImage';
import { formatCurrency, getPrimaryImage } from '../../utils/format';

export function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState({ products: [], categories: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const debounced = useDebounce(query, 240);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    if (debounced.trim().length < 2) {
      setSuggestions({ products: [], categories: [] });
      return;
    }
    setLoading(true);
    catalogApi
      .suggestions(debounced.trim())
      .then((res) => setSuggestions(res.data?.data || { products: [], categories: [] }))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [debounced, open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    onClose();
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search Cart Flow"
    >
      <div
        className="w-full border-b border-sand bg-ivory px-4 py-8 shadow-editorial sm:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto max-w-4xl">
          <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-charcoal pb-3">
            <Search size={20} className="text-stone" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search blazers, leather totes, watches, sandalwood..."
              className="w-full bg-transparent text-lg font-serif text-charcoal placeholder:text-stone/70 focus:outline-none sm:text-2xl"
              aria-label="Search products"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-stone hover:text-charcoal"
                aria-label="Clear search"
              >
                <X size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="ml-2 p-1 text-xs uppercase tracking-wideui text-stone hover:text-charcoal"
              aria-label="Close search"
            >
              Close
            </button>
          </form>

          <div className="mt-6">
            {loading && <p className="text-xs uppercase tracking-wideui text-stone">Searching...</p>}

            {!loading && debounced.trim().length >= 2 && (
              <div className="space-y-6">
                {suggestions.categories.length > 0 && (
                  <div>
                    <p className="mb-2 text-[10px] font-medium uppercase tracking-editorial text-stone">
                      Collections
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.categories.map((c) => (
                        <button
                          key={c._id}
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/category/${c.slug}`);
                          }}
                          className="border border-sand bg-white px-3.5 py-1.5 text-xs text-charcoal hover:border-charcoal"
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {suggestions.products.length > 0 ? (
                  <div>
                    <p className="mb-3 text-[10px] font-medium uppercase tracking-editorial text-stone">
                      Pieces
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                      {suggestions.products.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/product/${p.slug}`);
                          }}
                          className="flex items-center gap-3 border border-sand bg-white p-2.5 text-left transition-colors hover:border-champagne"
                        >
                          <div className="h-14 w-12 shrink-0 overflow-hidden bg-cream">
                            <SafeImage src={getPrimaryImage(p)} alt={p.name} fallbackLabel={p.name} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-serif text-base text-charcoal">{p.name}</p>
                            <p className="text-xs text-stone tabular-nums">
                              {formatCurrency(p.salePrice ?? p.price)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wideui text-burgundy hover:underline"
                    >
                      View all results for "{query}" <ArrowRight size={13} />
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-stone">No quick matches found for "{debounced}".</p>
                )}
              </div>
            )}

            {debounced.trim().length < 2 && (
              <div>
                <p className="mb-2 text-[10px] font-medium uppercase tracking-editorial text-stone">
                  Popular searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {['Linen Blazer', 'Cognac Tote', 'Chelsea Boot', 'Gold Watch', 'Santal Perfume'].map(
                    (term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(`/search?q=${encodeURIComponent(term)}`);
                        }}
                        className="border border-sand bg-white px-3.5 py-1.5 text-xs text-charcoal transition-colors hover:border-charcoal"
                      >
                        {term}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
