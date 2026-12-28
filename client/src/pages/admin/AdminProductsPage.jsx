import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { Badge } from '../../components/common/Badge';
import { SafeImage } from '../../components/common/SafeImage';
import { Pagination } from '../../components/common/Pagination';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { formatCurrency, getPrimaryImage, getApiErrorMessage } from '../../utils/format';

export default function AdminProductsPage() {
  usePageTitle('Manage Products');
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listProducts({ q, stockFilter, page, limit: 15 });
      setProducts(res.data?.data?.products || []);
      setPagination(res.data?.data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [q, stockFilter, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleDelete = async () => {
    try {
      await adminApi.deleteProduct(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-medium text-charcoal">Products</h1>
          <p className="text-xs text-stone tabular-nums">{pagination.total} catalog entries</p>
        </div>
        <Link to="/admin/products/new" className="btn-burgundy py-2.5">
          <Plus size={15} /> New Product
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search name, SKU, or brand..."
          className="input-editorial max-w-xs py-2 text-xs"
        />
        <select
          value={stockFilter}
          onChange={(e) => {
            setStockFilter(e.target.value);
            setPage(1);
          }}
          className="input-editorial w-auto py-2 text-xs"
        >
          <option value="">All Stock States</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      <div className="overflow-x-auto border border-sand bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand bg-cream/60 text-[11px] uppercase tracking-wideui text-stone">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/70">
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-stone">Loading products...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-stone">No products found.</td></tr>
            ) : (
              products.map((p) => (
                <tr key={p._id} className="hover:bg-cream/25">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-10 shrink-0 overflow-hidden bg-cream">
                        <SafeImage src={getPrimaryImage(p)} alt={p.name} fallbackLabel={p.name} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-charcoal">{p.name}</p>
                        <p className="text-[11px] text-stone">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone">{p.sku}</td>
                  <td className="px-4 py-3 text-xs text-stone">{p.category?.name || '—'}</td>
                  <td className="px-4 py-3 text-xs tabular-nums">
                    <span className="font-medium text-charcoal">{formatCurrency(p.salePrice ?? p.price)}</span>
                    {p.salePrice && (
                      <span className="ml-1.5 text-stone line-through">{formatCurrency(p.price)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium tabular-nums">
                    <span className={p.stock === 0 ? 'text-burgundy' : p.stock <= p.lowStockThreshold ? 'text-amberwarm' : 'text-forest'}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={p.isPublished ? 'success' : 'neutral'}>
                      {p.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/admin/products/${p._id}/edit`}
                        aria-label={`Edit ${p.name}`}
                        className="p-1.5 text-stone hover:text-charcoal"
                      >
                        <Edit2 size={15} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Delete ${p.name}`}
                        className="p-1.5 text-stone hover:text-burgundy"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete product?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.name}"? Existing orders retain their historical snapshots.`}
        confirmLabel="Delete Product"
        danger
      />
    </div>
  );
}
