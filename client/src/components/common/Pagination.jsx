import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

export function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
        className="flex h-10 w-10 items-center justify-center border border-sand bg-white text-charcoal transition-colors hover:border-charcoal disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft size={16} />
      </button>
      {start > 1 && (
        <>
          <button
            type="button"
            onClick={() => onPageChange(1)}
            className="flex h-10 min-w-[2.5rem] items-center justify-center border border-sand bg-white px-3 text-xs text-charcoal hover:border-charcoal"
          >
            1
          </button>
          {start > 2 && <span className="px-1 text-stone">…</span>}
        </>
      )}
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={cn(
            'flex h-10 min-w-[2.5rem] items-center justify-center border px-3 text-xs font-medium transition-colors',
            p === page
              ? 'border-charcoal bg-charcoal text-ivory'
              : 'border-sand bg-white text-charcoal hover:border-charcoal'
          )}
        >
          {p}
        </button>
      ))}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-stone">…</span>}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            className="flex h-10 min-w-[2.5rem] items-center justify-center border border-sand bg-white px-3 text-xs text-charcoal hover:border-charcoal"
          >
            {totalPages}
          </button>
        </>
      )}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
        className="flex h-10 w-10 items-center justify-center border border-sand bg-white text-charcoal transition-colors hover:border-charcoal disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}
