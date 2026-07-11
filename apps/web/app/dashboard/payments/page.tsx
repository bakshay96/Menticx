'use client';

import { useState, useEffect } from 'react';
import { IndianRupee, ShoppingCart, CheckCircle, AlertCircle, ArrowUpRight, TrendingUp, RefreshCw, Save, Landmark, QrCode } from 'lucide-react';
import { api } from '@/store/api/apiSlice';
import toast from 'react-hot-toast';

const paymentsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getOrders: builder.query<{
      data: {
        orders: {
          _id: string;
          studentId: { name: string; email: string };
          courseId: { title: string };
          amount: number;
          teacherEarnings: number;
          platformFee: number;
          status: string;
          createdAt: string;
        }[];
        stats: { totalRevenue: number; totalOrders: number; completedOrders: number };
      };
    }, void>({
      query: () => '/orders',
    }),
    getRazorpayPayout: builder.query<{
      data: { accountNumber?: string; ifscCode?: string; accountHolderName?: string; upiId?: string; isSetupComplete: boolean };
    }, void>({
      query: () => '/tenants/razorpay/payout',
    }),
    saveRazorpayPayout: builder.mutation<{ data: any }, { accountNumber?: string; ifscCode?: string; accountHolderName?: string; upiId?: string }>({
      query: (body) => ({ url: '/tenants/razorpay/payout', method: 'POST', body }),
    }),
  }),
});

const { useGetOrdersQuery, useGetRazorpayPayoutQuery, useSaveRazorpayPayoutMutation } = paymentsApi;

function formatINR(paise: number) {
  return `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export default function PaymentsPage() {
  const { data, isLoading, refetch: refetchOrders } = useGetOrdersQuery();
  const { data: payoutData, isLoading: payoutLoading, refetch: refetchPayout } = useGetRazorpayPayoutQuery();
  const [savePayout, { isLoading: saving }] = useSaveRazorpayPayoutMutation();

  const orders = data?.data?.orders ?? [];
  const stats = data?.data?.stats;
  const payoutDetails = payoutData?.data;

  const [form, setForm] = useState({
    accountNumber: '',
    ifscCode: '',
    accountHolderName: '',
    upiId: '',
  });

  useEffect(() => {
    if (payoutDetails) {
      setForm({
        accountNumber: payoutDetails.accountNumber || '',
        ifscCode: payoutDetails.ifscCode || '',
        accountHolderName: payoutDetails.accountHolderName || '',
        upiId: payoutDetails.upiId || '',
      });
    }
  }, [payoutDetails]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await savePayout(form).unwrap();
      toast.success('Razorpay settlement details updated');
      refetchPayout();
    } catch {
      toast.error('Failed to update settlement details');
    }
  };

  const handleRefresh = () => {
    refetchOrders();
    refetchPayout();
    toast.success('Payment data refreshed');
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="section-title flex items-center gap-3">
            <IndianRupee size={24} className="text-emerald-400" /> Payments &amp; Earnings
          </h1>
          <p className="section-subtitle">Track your revenue and configure Razorpay settlement options</p>
        </div>
        <button
          onClick={handleRefresh}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all border border-white/5"
          title="Refresh"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Razorpay Settlement Setup Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 card p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2 border-b border-white/5 pb-3">
            <Landmark size={18} className="text-emerald-400" /> Razorpay Settlement Configuration
          </h2>
          <p className="text-xs text-gray-400 leading-relaxed">
            Specify your bank account or UPI details below. Razorpay payments collected from students will be settled weekly into this account after a 10% platform fee deduction.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Account Holder Name</label>
                <input
                  className="input"
                  placeholder="e.g. John Doe"
                  value={form.accountHolderName}
                  onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Bank Account Number</label>
                <input
                  className="input"
                  placeholder="e.g. 50100012345678"
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">IFSC Code</label>
                <input
                  className="input"
                  placeholder="e.g. HDFC0000123"
                  value={form.ifscCode}
                  onChange={(e) => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })}
                />
              </div>
              <div>
                <label className="label flex items-center gap-1.5">
                  <QrCode size={13} className="text-indigo-400" /> UPI ID (Optional fallback)
                </label>
                <input
                  className="input"
                  placeholder="e.g. john@okaxis"
                  value={form.upiId}
                  onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className="btn btn-primary btn-sm flex items-center gap-1.5">
                {saving ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                Save Settings
              </button>
            </div>
          </form>
        </div>

        {/* Razorpay status info */}
        <div className="card p-6 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="font-bold text-white text-sm">Settlement Status</h3>
            {payoutLoading ? (
              <div className="skeleton h-8 w-32 rounded" />
            ) : payoutDetails?.isSetupComplete ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-xs font-semibold">
                <CheckCircle size={12} /> Active / Complete
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full text-xs font-semibold">
                <AlertCircle size={12} /> Setup Required
              </div>
            )}

            <div className="text-xs text-gray-500 space-y-2 pt-2">
              <p>📍 Payout mode: Razorpay Direct Settlement</p>
              <p>🕒 Settlement cycle: Every Friday</p>
              <p>💱 Currency support: INR (₹) only</p>
            </div>
          </div>

          <div className="border-t border-white/5 pt-4 mt-6 text-xs text-gray-400">
            Need to change settlement mode or support multiple currencies? Contact Platform Support.
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          {
            label: 'Total Earnings',
            value: isLoading ? '—' : formatINR(stats?.totalRevenue ?? 0),
            icon: IndianRupee,
            color: 'emerald',
            sub: 'After platform fee',
          },
          {
            label: 'Total Orders',
            value: isLoading ? '—' : String(stats?.totalOrders ?? 0),
            icon: ShoppingCart,
            color: 'indigo',
            sub: `${stats?.completedOrders ?? 0} completed`,
          },
          {
            label: 'Success Rate',
            value: isLoading ? '—' : stats?.totalOrders
              ? `${Math.round((stats.completedOrders / stats.totalOrders) * 100)}%`
              : '0%',
            icon: TrendingUp,
            color: 'purple',
            sub: 'Completed / Total',
          },
        ].map(({ label, value, icon: Icon, color, sub }) => (
          <div key={label} className="stat-card">
            <div className="flex items-start justify-between mb-3">
              <div className={`p-2.5 rounded-xl border
                ${color === 'emerald' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20' :
                  color === 'indigo' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/20' :
                  'bg-purple-500/20 text-purple-400 border-purple-500/20'}`}>
                <Icon size={20} />
              </div>
              <ArrowUpRight size={16} className="text-gray-600" />
            </div>
            <p className="stat-value">{value}</p>
            <p className="stat-label">{label}</p>
            <p className="text-xs text-gray-500 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {/* Orders table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5">
          <h2 className="font-bold text-white">Transaction History</h2>
        </div>
        {isLoading ? (
          <div className="p-4 space-y-2">
            {[...Array(5)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center">
            <ShoppingCart size={40} className="text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No transactions yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Course</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Your Earnings</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-sm text-white">{order.studentId?.name ?? '—'}</p>
                      <p className="text-xs text-gray-500">{order.studentId?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-gray-300 truncate max-w-[200px]">{order.courseId?.title ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-medium text-white">{formatINR(order.amount)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-medium text-emerald-400">{formatINR(order.teacherEarnings)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge text-xs ${
                        order.status === 'completed' ? 'badge-emerald' :
                        order.status === 'pending' ? 'badge-amber' : 'badge-red'
                      }`}>
                        {order.status === 'completed' ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-400">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
