import { useState, useEffect } from 'react';
import { Package } from 'lucide-react';
import { cn } from '../../utils/cn';

export function SafeImage({ src, alt, className, fallbackLabel, loading = 'lazy' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-center bg-cream p-6 text-center text-stone',
          className
        )}
        role="img"
        aria-label={alt || fallbackLabel || 'Product image'}
      >
        <Package className="mb-2 h-8 w-8 stroke-[1.2] text-champagne" />
        <span className="font-serif text-sm tracking-wide text-charcoal/80 line-clamp-2">
          {fallbackLabel || alt || 'Cart Flow Atelier'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || 'Cart Flow'}
      loading={loading}
      onError={() => setFailed(true)}
      className={cn('h-full w-full object-cover', className)}
    />
  );
}
