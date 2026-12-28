import { Link } from 'react-router-dom';
import { Trash2, AlertTriangle } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { QuantitySelector } from '../common/QuantitySelector';
import { formatCurrency } from '../../utils/format';

export function CartItemRow({ item, disabled, onUpdateQty, onRemove }) {
  return (
    <div className="flex flex-col gap-4 border-b border-sand py-5 sm:flex-row sm:items-center">
      <Link
        to={`/product/${item.slug}`}
        className="h-28 w-24 shrink-0 overflow-hidden border border-sand bg-cream"
      >
        <SafeImage src={item.image} alt={item.name} fallbackLabel={item.name} />
      </Link>

      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-medium uppercase tracking-editorial text-stone">
          {item.brand}
        </p>
        <Link
          to={`/product/${item.slug}`}
          className="mt-0.5 block font-serif text-xl font-medium text-charcoal hover:text-burgundy"
        >
          {item.name}
        </Link>
        {item.variantLabel && (
          <p className="mt-0.5 text-xs text-stone">Option: {item.variantLabel}</p>
        )}
        <div className="mt-1.5 flex items-baseline gap-2 text-sm tabular-nums">
          <span className="font-medium text-charcoal">{formatCurrency(item.unitPrice)}</span>
          {item.originalUnitPrice > item.unitPrice && (
            <span className="text-xs text-stone line-through">
              {formatCurrency(item.originalUnitPrice)}
            </span>
          )}
        </div>

        {!item.inStock && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-burgundy">
            <AlertTriangle size={13} /> Out of stock — remove to proceed to checkout
          </p>
        )}
        {item.inStock && item.insufficientStock && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-amberwarm">
            <AlertTriangle size={13} /> Only {item.availableStock} left in stock
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end sm:gap-3">
        <QuantitySelector
          size="sm"
          value={item.quantity}
          max={Math.max(1, item.availableStock || 1)}
          disabled={disabled || !item.inStock}
          onChange={(qty) => onUpdateQty(item, qty)}
        />
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium tabular-nums text-charcoal">
            {formatCurrency(item.lineTotal)}
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRemove(item)}
            aria-label={`Remove ${item.name}`}
            className="text-stone transition-colors hover:text-burgundy disabled:opacity-50"
          >
            <Trash2 size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
