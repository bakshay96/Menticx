'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, Trash2, Edit, CheckCircle, XCircle, Users, ArrowUpRight } from 'lucide-react';
import toast from 'react-hot-toast';

interface Tenant {
  _id: string;
  name: string;
  slug: string;
  subscriptionPlan: string;
  maxCourses: number;
  maxStudents: number;
  isActive: boolean;
  ownerId?: {
    name: string;
    email: string;
  };
}

export default function ManageTenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [editForm, setEditForm] = useState({
    plan: 'free',
    maxCourses: 5,
    maxStudents: 50,
  });

  useEffect(() => {
    fetchTenants();
  }, []);

  const fetchTenants = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/tenants`, {
        headers: {
          'x-admin-key': process.env.NEXT_PUBLIC_PLATFORM_ADMIN_KEY || 'platform_admin_default_sec_key',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        setTenants(data.data.tenants || []);
      } else {
        toast.error(data.error || 'Failed to fetch academies');
      }
    } catch {
      toast.error('Network error fetching academies');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/tenants/${id}/suspend`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': process.env.NEXT_PUBLIC_PLATFORM_ADMIN_KEY || 'platform_admin_default_sec_key',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Academy status updated!`);
        fetchTenants();
      } else {
        toast.error(data.error || 'Failed to update academy status');
      }
    } catch {
      toast.error('Network error updating academy status');
    }
  };

  const handleOpenPlanModal = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setEditForm({
      plan: tenant.subscriptionPlan,
      maxCourses: tenant.maxCourses,
      maxStudents: tenant.maxStudents,
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/tenants/${selectedTenant._id}/plan`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': process.env.NEXT_PUBLIC_PLATFORM_ADMIN_KEY || 'platform_admin_default_sec_key',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
        body: JSON.stringify({
          plan: editForm.plan,
          maxCourses: Number(editForm.maxCourses),
          maxStudents: Number(editForm.maxStudents),
          storageQuotaBytes: 10 * 1024 * 1024 * 1024, // 10 GB default
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Subscription plan updated!');
        setSelectedTenant(null);
        fetchTenants();
      } else {
        toast.error(data.error || 'Failed to update plan');
      }
    } catch {
      toast.error('Network error saving plan');
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title">Manage Academies</h1>
          <p className="section-subtitle">Tweak limits, allocate premium plans, and suspend/activate tenant schools.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 rounded-full border-4 border-red-500/30 border-t-red-500 animate-spin" />
        </div>
      ) : tenants.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400">No academies registered yet.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto border border-white/5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/5 text-gray-400 text-xs font-semibold uppercase">
                <th className="p-4">Academy Info</th>
                <th className="p-4">Owner Info</th>
                <th className="p-4">Plan Status</th>
                <th className="p-4">Limits (Courses/Students)</th>
                <th className="p-4">Domain Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {tenants.map((t) => (
                <tr key={t._id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-white leading-snug">{t.name}</p>
                    <p className="text-gray-500 text-xs mt-0.5">{t.slug}.localhost:3000</p>
                  </td>
                  <td className="p-4">
                    <p className="text-gray-200 font-medium">{t.ownerId?.name || 'Academy Owner'}</p>
                    <p className="text-gray-500 text-xs mt-0.5">{t.ownerId?.email || 'N/A'}</p>
                  </td>
                  <td className="p-4">
                    <span className={`badge capitalize ${
                      t.subscriptionPlan === 'enterprise' ? 'badge-indigo' :
                      t.subscriptionPlan === 'pro' ? 'badge-emerald' : 'badge-amber'
                    }`}>
                      {t.subscriptionPlan}
                    </span>
                  </td>
                  <td className="p-4 text-gray-300">
                    {t.maxCourses} Courses / {t.maxStudents} Students
                  </td>
                  <td className="p-4">
                    <span className={`badge ${t.isActive ? 'badge-emerald' : 'badge-red'}`}>
                      {t.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleOpenPlanModal(t)}
                        className="p-2 text-gray-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-xl transition-all"
                        title="Edit Plan Limits"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleToggleActive(t._id, t.isActive)}
                        className={`p-2 rounded-xl transition-all ${
                          t.isActive
                            ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10'
                            : 'text-gray-400 hover:text-emerald-400 hover:bg-emerald-500/10'
                        }`}
                        title={t.isActive ? 'Suspend Academy' : 'Activate Academy'}
                      >
                        {t.isActive ? <XCircle size={16} /> : <CheckCircle size={16} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Plan Modal */}
      {selectedTenant && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-md w-full p-6 animate-scale-in border border-white/10 shadow-2xl">
            <h2 className="text-lg font-bold text-white mb-1">Modify School Subscriptions</h2>
            <p className="text-gray-400 text-xs mb-6">Updating {selectedTenant.name}</p>

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div>
                <label className="label">Tier Plan</label>
                <select
                  className="input"
                  value={editForm.plan}
                  onChange={(e) => setEditForm({ ...editForm, plan: e.target.value })}
                >
                  <option value="free">Free</option>
                  <option value="starter">Starter</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Max Courses</label>
                  <input
                    type="number"
                    min="1"
                    className="input"
                    value={editForm.maxCourses}
                    onChange={(e) => setEditForm({ ...editForm, maxCourses: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="label">Max Students</label>
                  <input
                    type="number"
                    min="1"
                    className="input"
                    value={editForm.maxStudents}
                    onChange={(e) => setEditForm({ ...editForm, maxStudents: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setSelectedTenant(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
