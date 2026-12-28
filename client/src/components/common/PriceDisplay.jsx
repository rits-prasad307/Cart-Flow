import { formatCurrency, getDiscountPercent } from '../../utils/format';
import { cn } from '../../utils/cn';

export function PriceDisplay({ price, salePrice, size = 'md', showDiscount = false, className }) {
  const hasSale = salePrice !== null && salePrice !== undefined && Number(salePrice) < Number(price);
  const discount = getDiscountPercent(price, salePrice);

  const sizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-2xl',
  };

  return (
    <div className={cn('flex flex-wrap items-baseline gap-2 tabular-nums', className)}>
      <span className={cn('font-medium text-charcoal', sizes[size] || sizes.md)}>
        {formatCurrency(hasSale ? salePrice : price)}
      </span>
      {hasSale && (
        <span className="text-xs text-stone line-through">{formatCurrency(price)}</span>
      )}
      {hasSale && showDiscount && discount > 0 && (
        <span className="text-[11px] font-medium uppercase tracking-wider text-burgundy">
          Save {discount}%
        </span>
      )}
    </div>
  );
}
