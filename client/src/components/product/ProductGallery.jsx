import { useState, useEffect } from 'react';
import { ZoomIn, X } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';
import { cn } from '../../utils/cn';

export function ProductGallery({ images = [], productName }) {
  const safeImages =
    images.length > 0 ? images : [{ url: '', alt: productName || 'Product image' }];
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    const primaryIdx = safeImages.findIndex((i) => i.isPrimary);
    setActiveIndex(primaryIdx >= 0 ? primaryIdx : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productName, images.length]);

  const active = safeImages[activeIndex] || safeImages[0];

  return (
    <div>
      <div className="group relative aspect-[4/5] w-full overflow-hidden border border-sand bg-cream">
        <SafeImage
          src={active.url}
          alt={active.alt || productName}
          fallbackLabel={productName}
          loading="eager"
          className="cursor-zoom-in transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {active.url && (
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Enlarge product image"
            className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-ivory/90 text-charcoal backdrop-blur-sm transition-colors hover:bg-charcoal hover:text-ivory"
          >
            <ZoomIn size={18} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {safeImages.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View image ${idx + 1}`}
              className={cn(
                'aspect-square overflow-hidden border bg-cream transition-all',
                idx === activeIndex
                  ? 'border-charcoal ring-1 ring-charcoal'
                  : 'border-sand opacity-75 hover:opacity-100'
              )}
            >
              <SafeImage src={img.url} alt={img.alt || productName} fallbackLabel={productName} />
            </button>
          ))}
        </div>
      )}

      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/90 p-4"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged product image"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-ivory text-charcoal hover:bg-cream"
          >
            <X size={20} />
          </button>
          <img
            src={active.url}
            alt={active.alt || productName}
            className="max-h-[90vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
