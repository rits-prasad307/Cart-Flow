import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { Badge } from '../../components/common/Badge';
import { RatingStars } from '../../components/common/RatingStars';
import { formatDate, getApiErrorMessage } from '../../utils/format';

export default function AdminReviewsPage() {
  usePageTitle('Moderate Reviews');
  const [reviews, setReviews] = useState([]);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.listReviews();
      setReviews(res.data?.data?.reviews || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id, status) => {
    try {
      await adminApi.updateReviewStatus(id, status);
      toast.success(`Review marked ${status}.`);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await adminApi.deleteReview(id);
      toast.success('Review removed.');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-4xl font-medium text-charcoal">Reviews Moderation</h1>
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <p className="border border-sand bg-white p-6 text-sm text-stone">No reviews yet.</p>
        ) : (
          reviews.map((r) => (
            <article key={r._id} className="border border-sand bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars rating={r.rating} size={13} />
                    <span className="text-xs font-medium text-charcoal">{r.authorName}</span>
                    {r.isDemo && <Badge variant="neutral">Demo</Badge>}
                    <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning'}>
                      {r.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-stone">
                    Product: {r.product?.name || '—'} · {formatDate(r.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {r.status !== 'approved' && (
                    <button type="button" onClick={() => setStatus(r._id, 'approved')} className="btn-secondary px-3 py-1.5 text-[10px]">
                      Approve
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button type="button" onClick={() => setStatus(r._id, 'rejected')} className="btn-secondary px-3 py-1.5 text-[10px]">
                      Reject
                    </button>
                  )}
                  <button type="button" onClick={() => handleDelete(r._id)} aria-label="Delete review" className="p-1.5 text-stone hover:text-burgundy">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              {r.title && <h3 className="mt-2 font-serif text-xl text-charcoal">{r.title}</h3>}
              <p className="mt-1 text-sm text-stone">{r.comment}</p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
