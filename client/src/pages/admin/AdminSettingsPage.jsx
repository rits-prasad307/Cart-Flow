import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/endpoints';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { usePageTitle } from '../../hooks/usePageTitle';
import { formatDateTime, getApiErrorMessage } from '../../utils/format';

export default function AdminSettingsPage() {
  usePageTitle('Store Settings');
  const { refreshSettings } = useStoreSettings();
  const [form, setForm] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => {
        setForm(res.data?.data?.settings || null);
        setAuditLogs(res.data?.data?.recentAuditLogs || []);
      })
      .catch((err) => toast.error(getApiErrorMessage(err)));
  }, []);

  if (!form) return <p className="text-sm text-stone">Loading settings...</p>;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings({
        storeName: form.storeName,
        tagline: form.tagline,
        currencySymbol: form.currencySymbol,
        freeShippingThreshold: Number(form.freeShippingThreshold),
        standardShippingFee: Number(form.standardShippingFee),
        expressShippingFee: Number(form.expressShippingFee),
        taxRatePercent: Number(form.taxRatePercent),
        announcementText: form.announcementText,
        supportEmail: form.supportEmail,
        supportPhone: form.supportPhone,
        storeAddress: form.storeAddress,
        returnWindowDays: Number(form.returnWindowDays),
      });
      await refreshSettings();
      toast.success('Store settings saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <h1 className="font-serif text-4xl font-medium text-charcoal">Store Settings</h1>

      <form onSubmit={handleSave} className="space-y-5 border border-sand bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-editorial">Store Name</label>
            <input required value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Currency Symbol</label>
            <input required value={form.currencySymbol} onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Free Shipping Threshold (₹)</label>
            <input required type="number" min="0" value={form.freeShippingThreshold} onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Standard Shipping Fee (₹)</label>
            <input required type="number" min="0" value={form.standardShippingFee} onChange={(e) => setForm({ ...form, standardShippingFee: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Express Shipping Fee (₹)</label>
            <input required type="number" min="0" value={form.expressShippingFee} onChange={(e) => setForm({ ...form, expressShippingFee: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">GST / Tax Rate (%)</label>
            <input required type="number" min="0" max="50" value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: e.target.value })} className="input-editorial" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-editorial">Announcement Bar Text</label>
            <input value={form.announcementText || ''} onChange={(e) => setForm({ ...form, announcementText: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Support Email</label>
            <input required type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Support Phone</label>
            <input required value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} className="input-editorial" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-editorial">Store Address</label>
            <input required value={form.storeAddress} onChange={(e) => setForm({ ...form, storeAddress: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-editorial">Return Window (days)</label>
            <input required type="number" min="0" max="90" value={form.returnWindowDays} onChange={(e) => setForm({ ...form, returnWindowDays: e.target.value })} className="input-editorial" />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-burgundy">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      <section className="border border-sand bg-white">
        <div className="border-b border-sand px-6 py-4">
          <h2 className="font-serif text-2xl font-medium text-charcoal">Recent Administrative Actions</h2>
        </div>
        <ul className="divide-y divide-sand/70 text-xs">
          {auditLogs.length === 0 ? (
            <li className="p-6 text-stone">No administrative audit entries recorded yet.</li>
          ) : (
            auditLogs.map((log) => (
              <li key={log._id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3">
                <div>
                  <span className="font-medium text-charcoal">{log.action}</span>
                  <span className="ml-2 text-stone">{log.summary}</span>
                </div>
                <span className="text-stone/80">
                  {log.actor?.name || 'Admin'} · {formatDateTime(log.createdAt)}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
