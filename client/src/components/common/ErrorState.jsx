import { AlertCircle } from 'lucide-react';

export function ErrorState({
  title = 'Unable to load content',
  message = 'Something interrupted the request. Please try again.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center border border-burgundy/20 bg-white px-6 py-14 text-center"
    >
      <AlertCircle size={28} strokeWidth={1.4} className="mb-3 text-burgundy" />
      <h3 className="font-serif text-2xl font-medium text-charcoal">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-stone">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-6">
          Try Again
        </button>
      )}
    </div>
  );
}
