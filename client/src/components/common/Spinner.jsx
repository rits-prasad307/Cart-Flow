import { cn } from '../../utils/cn';

export function Spinner({ size = 'md', className }) {
  const sizes = { sm: 'h-4 w-4 border-2', md: 'h-6 w-6 border-2', lg: 'h-9 w-9 border-2' };
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        'inline-block animate-spin rounded-full border-sand border-t-burgundy',
        sizes[size] || sizes.md,
        className
      )}
    />
  );
}

export function PageLoader({ label = 'Loading Cart Flow...' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 py-16">
      <Spinner size="lg" />
      <p className="text-xs uppercase tracking-wideui text-stone">{label}</p>
    </div>
  );
}
