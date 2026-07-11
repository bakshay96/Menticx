'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, Users, GraduationCap, DollarSign, TrendingUp, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

interface AdminStats {
  totalTenants: number;
  activeTenants: number;
  totalStudents: number;
  totalOrders: number;
  totalRevenue: number;
  platformEarnings: number;
}

export default function PlatformAdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/stats`, {
        headers: {
          'x-admin-key': process.env.NEXT_PUBLIC_PLATFORM_ADMIN_KEY || 'platform_admin_default_sec_key',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      } else {
        toast.error(data.error || 'Failed to fetch platform statistics');
      }
    } catch {
      toast.error('Network error fetching platform statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container flex items-center justify-center min-h-[50vh]">
        <div className="w-12 h-12 rounded-full border-4 border-red-500/30 border-t-red-500 animate-spin" />
      </div>
    );
  }

  const statItems = [
    { label: 'Total Academies', value: stats?.totalTenants ?? 0, icon: GraduationCap, color: 'text-indigo-400 bg-indigo-500/10' },
    { label: 'Active Academies', value: stats?.activeTenants ?? 0, icon: GraduationCap, color: 'text-emerald-400 bg-emerald-500/10' },
    { label: 'Total Students', value: stats?.totalStudents ?? 0, icon: Users, color: 'text-cyan-400 bg-cyan-500/10' },
    { label: 'Platform Transactions', value: stats?.totalOrders ?? 0, icon: TrendingUp, color: 'text-purple-400 bg-purple-500/10' },
    { label: 'Total Revenue', value: `₹${((stats?.totalRevenue ?? 0) / 100).toLocaleString('en-IN')}`, icon: DollarSign, color: 'text-yellow-400 bg-yellow-500/10' },
    { label: 'Platform Earnings (10%)', value: `₹${((stats?.platformEarnings ?? 0) / 100).toLocaleString('en-IN')}`, icon: DollarSign, color: 'text-red-400 bg-red-500/10' },
  ];

  return (
    <div className="page-container animate-fade-in">
      <div className="mb-8">
        <h1 className="section-title flex items-center gap-3">
          <ShieldAlert className="text-red-500" /> Platform Administration
        </h1>
        <p className="section-subtitle">Real-time global metrics across all educational academies and tenancies.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
        {statItems.map((item, idx) => (
          <div key={idx} className="card p-6 flex items-center justify-between border border-white/5 hover:border-red-500/20 transition-all duration-300">
            <div>
              <p className="text-gray-400 text-sm font-medium mb-1">{item.label}</p>
              <h2 className="text-3xl font-extrabold text-white">{item.value}</h2>
            </div>
            <div className={`p-4 rounded-2xl ${item.color}`}>
              <item.icon size={24} />
            </div>
          </div>
        ))}
      </div>

      {/* Warnings & Notices */}
      <div className="card p-6 border border-yellow-500/20 bg-yellow-500/5 flex items-start gap-4">
        <div className="p-2 rounded-lg bg-yellow-500/20 text-yellow-400 shrink-0">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h3 className="font-bold text-white mb-1">Administrative Advisory</h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            Changes made in this master dashboard directly affect live production environments, including teacher payouts and school operations. Always verify tenant IDs before suspending domains or modifying subscription limits.
          </p>
        </div>
      </div>
    </div>
  );
}
