import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, Edit2, MapPin, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../services/endpoints';
import { addressFormSchema } from '../validations/schemas';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Badge } from '../components/common/Badge';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { getApiErrorMessage } from '../utils/format';

export default function AddressesPage() {
  usePageTitle('Saved Addresses');
  const { user, setUser } = useAuth();
  const [addresses, setAddresses] = useState(user?.addresses || []);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      isDefault: false,
    },
  });

  useEffect(() => {
    userApi
      .listAddresses()
      .then((res) => setAddresses(res.data?.data?.addresses || []))
      .catch(() => {});
  }, []);

  const syncUserAddresses = (nextAddresses) => {
    setAddresses(nextAddresses);
    setUser((prev) => (prev ? { ...prev, addresses: nextAddresses } : prev));
  };

  const openAdd = () => {
    setEditingId(null);
    reset({
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      isDefault: addresses.length === 0,
    });
    setShowForm(true);
  };

  const openEdit = (addr) => {
    setEditingId(addr._id);
    reset({
      label: addr.label || 'Home',
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country || 'India',
      isDefault: addr.isDefault,
    });
    setShowForm(true);
  };

  const onSubmit = async (values) => {
    try {
      const res = editingId
        ? await userApi.updateAddress(editingId, values)
        : await userApi.addAddress(values);
      syncUserAddresses(res.data.data.addresses);
      toast.success(editingId ? 'Address updated.' : 'Address saved.');
      setShowForm(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleSetDefault = async (id) => {
    try {
      const res = await userApi.setDefaultAddress(id);
      syncUserAddresses(res.data.data.addresses);
      toast.success('Default address updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    try {
      const res = await userApi.deleteAddress(deleteId);
      syncUserAddresses(res.data.data.addresses);
      toast.success('Address removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Account', to: '/account' }, { label: 'Saved Addresses' }]} />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand pb-6">
        <h1 className="font-serif text-4xl font-medium text-charcoal">Saved Addresses</h1>
        <button type="button" onClick={openAdd} className="btn-primary py-2.5">
          <Plus size={15} /> Add Address
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 border border-sand bg-white p-6">
          <h2 className="font-serif text-2xl font-medium text-charcoal">
            {editingId ? 'Edit Address' : 'New Delivery Address'}
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-editorial">Label</label>
              <input {...register('label')} className="input-editorial" placeholder="Home / Office" />
            </div>
            <div>
              <label className="label-editorial">Full Name</label>
              <input {...register('fullName')} className="input-editorial" />
              {errors.fullName && <p className="mt-1 text-xs text-burgundy">{errors.fullName.message}</p>}
            </div>
            <div>
              <label className="label-editorial">Phone Number</label>
              <input {...register('phone')} className="input-editorial" placeholder="9876543210" />
              {errors.phone && <p className="mt-1 text-xs text-burgundy">{errors.phone.message}</p>}
            </div>
            <div>
              <label className="label-editorial">PIN Code (6 digits)</label>
              <input {...register('postalCode')} className="input-editorial" placeholder="400001" />
              {errors.postalCode && <p className="mt-1 text-xs text-burgundy">{errors.postalCode.message}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="label-editorial">Address Line 1</label>
              <input {...register('line1')} className="input-editorial" />
              {errors.line1 && <p className="mt-1 text-xs text-burgundy">{errors.line1.message}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="label-editorial">Apartment / Landmark (optional)</label>
              <input {...register('line2')} className="input-editorial" />
            </div>
            <div>
              <label className="label-editorial">City</label>
              <input {...register('city')} className="input-editorial" />
              {errors.city && <p className="mt-1 text-xs text-burgundy">{errors.city.message}</p>}
            </div>
            <div>
              <label className="label-editorial">State</label>
              <input {...register('state')} className="input-editorial" />
              {errors.state && <p className="mt-1 text-xs text-burgundy">{errors.state.message}</p>}
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-charcoal">
            <input type="checkbox" {...register('isDefault')} className="accent-burgundy" />
            Set as default delivery address
          </label>
          <div className="mt-6 flex gap-3">
            <button type="submit" disabled={isSubmitting} className="btn-burgundy">
              {isSubmitting ? 'Saving...' : 'Save Address'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        {addresses.length === 0 ? (
          <div className="col-span-full border border-sand bg-white p-10 text-center text-sm text-stone">
            <MapPin size={24} className="mx-auto mb-2 text-champagne" />
            No saved addresses yet. Add one for a smoother checkout experience.
          </div>
        ) : (
          addresses.map((addr) => (
            <article key={addr._id} className="flex flex-col border border-sand bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-serif text-xl font-medium text-charcoal">{addr.label}</span>
                  {addr.isDefault && <Badge variant="gold">Default</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => openEdit(addr)} aria-label="Edit address" className="p-1.5 text-stone hover:text-charcoal">
                    <Edit2 size={15} />
                  </button>
                  <button type="button" onClick={() => setDeleteId(addr._id)} aria-label="Delete address" className="p-1.5 text-stone hover:text-burgundy">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm font-medium text-charcoal">{addr.fullName}</p>
              <p className="mt-1 text-sm text-stone">{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}</p>
              <p className="text-sm text-stone">{addr.city}, {addr.state} — {addr.postalCode}</p>
              <p className="text-sm text-stone">{addr.country} · {addr.phone}</p>
              {!addr.isDefault && (
                <button
                  type="button"
                  onClick={() => handleSetDefault(addr._id)}
                  className="mt-4 inline-flex items-center gap-1 self-start text-[11px] font-medium uppercase tracking-wideui text-champagne-dark hover:underline"
                >
                  <Check size={13} /> Set as Default
                </button>
              )}
            </article>
          ))
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete address?"
        description="This delivery address will be removed from your account."
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
