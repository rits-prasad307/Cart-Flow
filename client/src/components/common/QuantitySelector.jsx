import { Minus, Plus } from 'lucide-react';
import { cn } from '../../utils/cn';

export function QuantitySelector({
  value,
  min = 1,
  max = 50,
  disabled = false,
  onChange,
  size = 'md',
  className,
}) {
  const h = size === 'sm' ? 'h-8' : 'h-10';
  const w = size === 'sm' ? 'w-8' : 'w-10';

  return (
    <div
      className={cn(
        'inline-flex items-center border border-sand bg-white',
        disabled && 'opacity-60',
        className
      )}
    >
      <button
        type="button"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label="Decrease quantity"
        className={cn(
          'flex items-center justify-center text-charcoal transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:text-stone/50',
          h,
          w
        )}
      >
        <Minus size={14} />
      </button>
      <span
        className={cn(
          'flex min-w-[2.25rem] items-center justify-center px-2 text-sm font-medium tabular-nums text-charcoal',
          h
        )}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        aria-label="Increase quantity"
        className={cn(
          'flex items-center justify-center text-charcoal transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:text-stone/50',
          h,
          w
        )}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
