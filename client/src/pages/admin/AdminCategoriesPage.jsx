import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { Badge } from '../../components/common/Badge';
import { getApiErrorMessage } from '../../utils/format';

export default function AdminCategoriesPage() {
  usePageTitle('Manage Categories');
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', slug: '', description: '', image: '', displayOrder: 0, isFeatured: true, isActive: true });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.listCategories();
      setCategories(res.data?.data?.categories || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminApi.updateCategory(editingId, form);
        toast.success('Category updated.');
      } else {
        await adminApi.createCategory(form);
        toast.success('Category created.');
      }
      setShowForm(false);
      setEditingId(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    try {
      await adminApi.deleteCategory(deleteTarget._id);
      toast.success('Category deleted.');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-4xl font-medium text-charcoal">Categories</h1>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm({ name: '', slug: '', description: '', image: '', displayOrder: categories.length + 1, isFeatured: true, isActive: true });
            setShowForm(true);
          }}
          className="btn-burgundy py-2.5"
        >
          <Plus size={15} /> New Category
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="border border-sand bg-white p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-editorial">Category Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-editorial">Slug (auto-generated if blank)</label>
              <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="input-editorial" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-editorial">Description</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-editorial">Image URL / Path</label>
              <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-editorial">Display Order</label>
              <input type="number" min="0" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} className="input-editorial" />
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-burgundy" /> Featured</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-burgundy" /> Active</label>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">Save Category</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto border border-sand bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand bg-cream/60 text-[11px] uppercase tracking-wideui text-stone">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium">Products</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/70">
            {categories.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-medium text-charcoal">{c.name}</td>
                <td className="px-4 py-3 text-xs text-stone">{c.slug}</td>
                <td className="px-4 py-3 text-xs tabular-nums">{c.productCount}</td>
                <td className="px-4 py-3"><Badge variant={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Hidden'}</Badge></td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => { setEditingId(c._id); setForm({ name: c.name, slug: c.slug, description: c.description || '', image: c.image || '', displayOrder: c.displayOrder || 0, isFeatured: c.isFeatured, isActive: c.isActive }); setShowForm(true); }} className="p-1.5 text-stone hover:text-charcoal" aria-label="Edit"><Edit2 size={15} /></button>
                  <button type="button" onClick={() => setDeleteTarget(c)} className="p-1.5 text-stone hover:text-burgundy" aria-label="Delete"><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete category?"
        description={`Deletion is blocked automatically if products are still assigned to "${deleteTarget?.name}".`}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
