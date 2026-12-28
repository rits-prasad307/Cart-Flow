import { Star } from 'lucide-react';
import { cn } from '../../utils/cn';

export function RatingStars({ rating = 0, count, size = 14, showValue = false, className }) {
  const rounded = Math.round(Number(rating) * 2) / 2;

  return (
    <div className={cn('inline-flex items-center gap-1.5', className)}>
      <div className="inline-flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={cn(
              'stroke-[1.5]',
              star <= Math.round(rounded)
                ? 'fill-champagne text-champagne'
                : 'fill-transparent text-sand'
            )}
          />
        ))}
      </div>
      {showValue && (
        <span className="text-xs font-medium text-charcoal tabular-nums">
          {Number(rating).toFixed(1)}
        </span>
      )}
      {count !== undefined && (
        <span className="text-xs text-stone">({count})</span>
      )}
    </div>
  );
}
