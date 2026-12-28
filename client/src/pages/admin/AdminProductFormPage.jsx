import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Upload, Trash2, ArrowLeft, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { PageLoader } from '../../components/common/Spinner';
import { SafeImage } from '../../components/common/SafeImage';
import { getApiErrorMessage } from '../../utils/format';

const INITIAL_FORM = {
  name: '',
  sku: '',
  category: '',
  brand: 'Cart Flow Atelier',
  price: '',
  salePrice: '',
  stock: 10,
  lowStockThreshold: 5,
  shortDescription: '',
  description: '',
  materials: '',
  careInstructions: '',
  tagsText: '',
  isPublished: true,
  isFeatured: false,
  isNewArrival: false,
  isBestSeller: false,
  images: [],
  variants: [],
};

export default function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  usePageTitle(isEdit ? 'Edit Product' : 'New Product');

  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState([]);
  const [newImgUrl, setNewImgUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const catRes = await adminApi.listCategories();
        const cats = catRes.data?.data?.categories || [];
        setCategories(cats);

        if (isEdit) {
          const pRes = await adminApi.getProduct(id);
          const p = pRes.data.data.product;
          setForm({
            name: p.name || '',
            sku: p.sku || '',
            category: p.category?._id || p.category || '',
            brand: p.brand || '',
            price: p.price ?? '',
            salePrice: p.salePrice ?? '',
            stock: p.stock ?? 0,
            lowStockThreshold: p.lowStockThreshold ?? 5,
            shortDescription: p.shortDescription || '',
            description: p.description || '',
            materials: p.materials || '',
            careInstructions: p.careInstructions || '',
            tagsText: (p.tags || []).join(', '),
            isPublished: Boolean(p.isPublished),
            isFeatured: Boolean(p.isFeatured),
            isNewArrival: Boolean(p.isNewArrival),
            isBestSeller: Boolean(p.isBestSeller),
            images: p.images || [],
            variants: p.variants || [],
          });
        } else if (cats.length > 0) {
          setForm((prev) => ({ ...prev, category: cats[0]._id }));
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit]);

  if (loading) return <PageLoader label="Loading product form..." />;

  const handleUploadFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const data = new FormData();
    files.forEach((f) => data.append('images', f));
    setUploading(true);
    try {
      const res = await adminApi.uploadImages(data);
      const uploaded = res.data?.data?.images || [];
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploaded],
      }));
      toast.success(`${uploaded.length} image(s) uploaded.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Image upload failed.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addImageUrl = () => {
    const url = newImgUrl.trim();
    if (!url) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, { url, alt: prev.name, isPrimary: prev.images.length === 0 }],
    }));
    setNewImgUrl('');
  };

  const addVariant = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { sku: `${prev.sku || 'CF'}-V${prev.variants.length + 1}`, label: '', color: '', size: '', stock: 5, priceOverride: null },
      ],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim().toUpperCase(),
        category: form.category,
        brand: form.brand.trim() || 'Cart Flow Atelier',
        price: Number(form.price),
        salePrice: form.salePrice !== '' && form.salePrice !== null ? Number(form.salePrice) : null,
        stock: Number(form.stock || 0),
        lowStockThreshold: Number(form.lowStockThreshold || 5),
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim(),
        materials: form.materials.trim(),
        careInstructions: form.careInstructions.trim(),
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
        isNewArrival: form.isNewArrival,
        isBestSeller: form.isBestSeller,
        images: form.images,
        variants: form.variants.map((v) => ({
          sku: v.sku.trim().toUpperCase(),
          label: v.label.trim(),
          color: v.color || '',
          size: v.size || '',
          stock: Number(v.stock || 0),
          priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
        })),
      };

      if (isEdit) {
        await adminApi.updateProduct(id, payload);
        toast.success('Product updated.');
      } else {
        await adminApi.createProduct(payload);
        toast.success('Product created.');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wideui text-stone hover:text-charcoal">
        <ArrowLeft size={14} /> Back to Products
      </Link>
      <h1 className="font-serif text-4xl font-medium text-charcoal">
        {isEdit ? 'Edit Product' : 'Create New Product'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6 border border-sand bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label-editorial">Product Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">SKU</label>
            <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} className="input-editorial" placeholder="CF-BAG-010" />
          </div>
          <div>
            <label className="label-editorial">Category</label>
            <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-editorial">
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-editorial">Brand</label>
            <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Tags (comma separated)</label>
            <input value={form.tagsText} onChange={(e) => setForm({ ...form, tagsText: e.target.value })} className="input-editorial" placeholder="leather, gift, bestseller" />
          </div>
          <div>
            <label className="label-editorial">Regular Price (₹)</label>
            <input required type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input-editorial tabular-nums" />
          </div>
          <div>
            <label className="label-editorial">Sale Price (₹, optional)</label>
            <input type="number" min="0" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} className="input-editorial tabular-nums" />
          </div>
          <div>
            <label className="label-editorial">Stock Quantity</label>
            <input required type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="input-editorial tabular-nums" />
          </div>
          <div>
            <label className="label-editorial">Low Stock Alert Threshold</label>
            <input type="number" min="0" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} className="input-editorial tabular-nums" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-editorial">Short Description</label>
            <input value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="input-editorial" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-editorial">Full Description</label>
            <textarea required minLength={10} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Materials</label>
            <input value={form.materials} onChange={(e) => setForm({ ...form, materials: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Care Instructions</label>
            <input value={form.careInstructions} onChange={(e) => setForm({ ...form, careInstructions: e.target.value })} className="input-editorial" />
          </div>
        </div>

        {/* Images */}
        <div className="border-t border-sand pt-6 space-y-3">
          <p className="label-editorial">Product Images</p>
          <div className="flex flex-wrap gap-2">
            <label className="btn-secondary cursor-pointer py-2 text-[11px]">
              <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload Local Image(s)'}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleUploadFiles} className="hidden" />
            </label>
            <input
              type="text"
              value={newImgUrl}
              onChange={(e) => setNewImgUrl(e.target.value)}
              placeholder="Or paste HTTPS image URL..."
              className="input-editorial flex-1 py-2 text-xs"
            />
            <button type="button" onClick={addImageUrl} className="btn-primary py-2 text-[11px]">Add URL</button>
          </div>
          {form.images.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {form.images.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className={`relative border bg-cream p-1 ${img.isPrimary ? 'border-burgundy ring-1 ring-burgundy' : 'border-sand'}`}
                >
                  <div className="aspect-square w-full overflow-hidden">
                    <SafeImage
                      src={img.url}
                      alt={img.alt || form.name}
                      fallbackLabel={form.name || 'Image'}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => {
                        const filtered = prev.images.filter((_, i) => i !== idx);
                        if (filtered.length > 0 && !filtered.some((im) => im.isPrimary)) {
                          filtered[0] = { ...filtered[0], isPrimary: true };
                        }
                        return { ...prev, images: filtered };
                      })
                    }
                    className="absolute right-2 top-2 bg-ivory/90 p-1 text-burgundy"
                    aria-label="Remove image"
                  >
                    <Trash2 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        images: prev.images.map((im, i) => ({ ...im, isPrimary: i === idx })),
                      }))
                    }
                    className={`mt-1 w-full py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                      img.isPrimary
                        ? 'bg-burgundy text-ivory'
                        : 'bg-ivory text-stone hover:text-charcoal'
                    }`}
                  >
                    {img.isPrimary ? 'Primary' : 'Set Primary'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Variants */}
        <div className="border-t border-sand pt-6 space-y-3">
          <div className="flex items-center justify-between">
            <p className="label-editorial mb-0">Variants (optional — e.g. Sizes or Colors)</p>
            <button type="button" onClick={addVariant} className="inline-flex items-center gap-1 text-xs uppercase tracking-wideui text-burgundy hover:underline">
              <Plus size={13} /> Add Variant
            </button>
          </div>
          {form.variants.map((v, idx) => (
            <div key={idx} className="grid grid-cols-2 gap-2 border border-sand bg-cream/40 p-3 sm:grid-cols-5">
              <input placeholder="SKU" required value={v.sku} onChange={(e) => {
                const next = [...form.variants]; next[idx] = { ...v, sku: e.target.value }; setForm({ ...form, variants: next });
              }} className="input-editorial py-1.5 text-xs" />
              <input placeholder="Label (e.g. M · Ivory)" required value={v.label} onChange={(e) => {
                const next = [...form.variants]; next[idx] = { ...v, label: e.target.value }; setForm({ ...form, variants: next });
              }} className="input-editorial py-1.5 text-xs sm:col-span-2" />
              <input type="number" min="0" placeholder="Stock" required value={v.stock} onChange={(e) => {
                const next = [...form.variants]; next[idx] = { ...v, stock: e.target.value }; setForm({ ...form, variants: next });
              }} className="input-editorial py-1.5 text-xs" />
              <button type="button" onClick={() => setForm((prev) => ({ ...prev, variants: prev.variants.filter((_, i) => i !== idx) }))} className="text-xs text-burgundy hover:underline">
                Remove
              </button>
            </div>
          ))}
        </div>

        {/* Flags */}
        <div className="flex flex-wrap gap-6 border-t border-sand pt-6 text-sm text-charcoal">
          {[
            ['isPublished', 'Published'],
            ['isFeatured', 'Featured'],
            ['isNewArrival', 'New Arrival'],
            ['isBestSeller', 'Best Seller'],
          ].map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} className="accent-burgundy" />
              {label}
            </label>
          ))}
        </div>

        <div className="flex gap-3 border-t border-sand pt-6">
          <button type="submit" disabled={saving} className="btn-burgundy">
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
          </button>
          <Link to="/admin/products" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
