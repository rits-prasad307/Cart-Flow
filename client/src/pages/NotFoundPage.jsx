import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Page Not Found');

  return (
    <div className="container-editorial flex min-h-[65vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
        Error 404
      </p>
      <h1 className="mt-3 font-serif text-5xl font-medium text-charcoal sm:text-6xl">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm text-stone">
        The piece or page you're looking for may have moved or is no longer part of the collection.
      </p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-primary">Return Home</Link>
        <Link to="/shop" className="btn-secondary">Browse Shop</Link>
      </div>
    </div>
  );
}
