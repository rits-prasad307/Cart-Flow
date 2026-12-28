import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { Badge } from '../../components/common/Badge';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { formatCurrency, formatDate, getApiErrorMessage } from '../../utils/format';

const EMPTY = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  minOrderValue: 0,
  maxDiscountAmount: '',
  expiresAt: '',
  usageLimit: '',
  isActive: true,
};

export default function AdminCouponsPage() {
  usePageTitle('Manage Coupons');
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.listCoupons();
      setCoupons(res.data?.data?.coupons || []);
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
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        discountValue: Number(form.discountValue),
        minOrderValue: Number(form.minOrderValue || 0),
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        expiresAt: form.expiresAt || null,
      };
      if (editingId) {
        await adminApi.updateCoupon(editingId, payload);
        toast.success('Coupon updated.');
      } else {
        await adminApi.createCoupon(payload);
        toast.success('Coupon created.');
      }
      setShowForm(false);
      setEditingId(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-4xl font-medium text-charcoal">Coupons & Discounts</h1>
        <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY); setShowForm(true); }} className="btn-burgundy py-2.5">
          <Plus size={15} /> New Coupon
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="border border-sand bg-white p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label-editorial">Code</label>
              <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input-editorial" placeholder="LUXE15" />
            </div>
            <div>
              <label className="label-editorial">Type</label>
              <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} className="input-editorial">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="label-editorial">Value</label>
              <input required type="number" min="1" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-editorial">Min Order (₹)</label>
              <input type="number" min="0" value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-editorial">Max Discount (₹, optional)</label>
              <input type="number" min="0" value={form.maxDiscountAmount} onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-editorial">Expiry Date (optional)</label>
              <input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="input-editorial" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-editorial">Description</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-editorial">Usage Limit (optional)</label>
              <input type="number" min="1" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className="input-editorial" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-burgundy" />
            Active
          </label>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">Save Coupon</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto border border-sand bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand bg-cream/60 text-[11px] uppercase tracking-wideui text-stone">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Discount</th>
              <th className="px-4 py-3 font-medium">Min Order</th>
              <th className="px-4 py-3 font-medium">Usage</th>
              <th className="px-4 py-3 font-medium">Expiry</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/70">
            {coupons.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-medium text-charcoal">{c.code}</td>
                <td className="px-4 py-3 text-xs tabular-nums">
                  {c.discountType === 'percentage' ? `${c.discountValue}%` : formatCurrency(c.discountValue)}
                </td>
                <td className="px-4 py-3 text-xs tabular-nums">{formatCurrency(c.minOrderValue)}</td>
                <td className="px-4 py-3 text-xs tabular-nums">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                <td className="px-4 py-3 text-xs text-stone">{c.expiresAt ? formatDate(c.expiresAt) : 'No expiry'}</td>
                <td className="px-4 py-3"><Badge variant={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</Badge></td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => {
                    setEditingId(c._id);
                    setForm({
                      code: c.code,
                      description: c.description || '',
                      discountType: c.discountType,
                      discountValue: c.discountValue,
                      minOrderValue: c.minOrderValue || 0,
                      maxDiscountAmount: c.maxDiscountAmount || '',
                      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
                      usageLimit: c.usageLimit || '',
                      isActive: c.isActive,
                    });
                    setShowForm(true);
                  }} className="p-1.5 text-stone hover:text-charcoal" aria-label="Edit"><Edit2 size={15} /></button>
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
        onConfirm={async () => {
          await adminApi.deleteCoupon(deleteTarget._id);
          toast.success('Coupon deleted.');
          setDeleteTarget(null);
          load();
        }}
        title="Delete coupon?"
        description={`Delete "${deleteTarget?.code}" permanently?`}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
