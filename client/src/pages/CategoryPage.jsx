import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { catalogApi } from '../services/endpoints';
import ShopPage from './ShopPage';
import { PageLoader } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';

export default function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    catalogApi
      .getCategory(slug)
      .then((res) => setCategory(res.data?.data?.category || null))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <PageLoader label="Loading collection..." />;
  if (notFound || !category) {
    return (
      <div className="container-editorial py-16">
        <EmptyState
          title="Collection not found"
          description="This category may have been moved or renamed."
          actionLabel="Explore All Products"
          actionTo="/shop"
        />
      </div>
    );
  }

  return <ShopPage presetCategory={slug} categoryMeta={category} />;
}
