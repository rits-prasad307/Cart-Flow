import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/endpoints';
import { usePageTitle } from '../../hooks/usePageTitle';
import { Badge } from '../../components/common/Badge';
import { formatCurrency, formatDate, getApiErrorMessage } from '../../utils/format';

export default function AdminUsersPage() {
  usePageTitle('Manage Customers');
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listUsers({ q, limit: 30 });
      setUsers(res.data?.data?.users || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (u) => {
    const next = u.status === 'active' ? 'suspended' : 'active';
    try {
      await adminApi.updateUserStatus(u._id, next);
      toast.success(`User marked ${next}.`);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-4xl font-medium text-charcoal">Customers</h1>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by name or email..."
        className="input-editorial max-w-xs py-2 text-xs"
      />
      <div className="overflow-x-auto border border-sand bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand bg-cream/60 text-[11px] uppercase tracking-wideui text-stone">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Orders</th>
              <th className="px-4 py-3 font-medium">Spent</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/70">
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-stone">Loading users...</td></tr>
            ) : users.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-charcoal">{u.name}</p>
                  <p className="text-xs text-stone">{u.email}</p>
                </td>
                <td className="px-4 py-3"><Badge variant={u.role === 'admin' ? 'gold' : 'neutral'}>{u.role}</Badge></td>
                <td className="px-4 py-3 text-xs tabular-nums">{u.orderCount}</td>
                <td className="px-4 py-3 text-xs tabular-nums">{formatCurrency(u.totalSpent)}</td>
                <td className="px-4 py-3 text-xs text-stone">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3"><Badge variant={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge></td>
                <td className="px-4 py-3 text-right">
                  {u.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => toggleStatus(u)}
                      className="text-xs font-medium uppercase tracking-wideui text-burgundy hover:underline"
                    >
                      {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
