import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-wideui text-stone">
        <li>
          <Link to="/" className="transition-colors hover:text-charcoal">
            Home
          </Link>
        </li>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              <ChevronRight size={12} className="text-sand" aria-hidden="true" />
              {item.to && !isLast ? (
                <Link to={item.to} className="transition-colors hover:text-charcoal">
                  {item.label}
                </Link>
              ) : (
                <span className="text-charcoal" aria-current={isLast ? 'page' : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
