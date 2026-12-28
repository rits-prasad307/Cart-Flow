import { useSearchParams, Link } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';

export default function CheckoutCancelledPage() {
  usePageTitle('Payment Not Completed');
  const [params] = useSearchParams();
  const status = params.get('status') || 'cancelled';
  const isFailed = status === 'failed';

  return (
    <div className="container-editorial py-20">
      <div className="mx-auto max-w-xl border border-sand bg-white p-10 text-center">
        <XCircle size={42} className="mx-auto text-burgundy" strokeWidth={1.3} />
        <h1 className="mt-4 font-serif text-4xl font-medium text-charcoal">
          {isFailed ? 'Payment Could Not Be Verified' : 'Checkout Cancelled'}
        </h1>
        <p className="mt-3 text-sm text-stone">
          {isFailed
            ? 'Your payment was declined or failed verification. No stock was deducted and your shopping bag remains intact.'
            : 'No worries — your items are still safely saved in your shopping bag whenever you are ready.'}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/checkout" className="btn-burgundy">
            Return to Checkout
          </Link>
          <Link to="/cart" className="btn-secondary">
            Review Bag
          </Link>
        </div>
      </div>
    </div>
  );
}
