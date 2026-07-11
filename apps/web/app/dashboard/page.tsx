'use client';

import Link from 'next/link';
import {
  BookOpen, Users, IndianRupee, TrendingUp, MessageSquare,
  Video, ArrowUpRight, Clock, Layers, RefreshCw
} from 'lucide-react';
import { useGetTeacherStatsQuery } from '@/store/api/coursesApi';
import { useGetQueriesQuery } from '@/store/api/queriesApi';
import { useGetLiveLecturesQuery } from '@/store/api/liveLecturesApi';

const colorMap: Record<string, string> = {
  indigo: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/20',
  purple: 'bg-purple-500/20 text-purple-400 border-purple-500/20',
  emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20',
  amber: 'bg-amber-500/20 text-amber-400 border-amber-500/20',
  cyan: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/20',
};

function formatCurrency(paise: number) {
  return `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function StatSkeleton() {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between mb-3">
        <div className="skeleton w-10 h-10 rounded-xl" />
        <div className="skeleton w-4 h-4 rounded" />
      </div>
      <div className="skeleton h-8 w-20 rounded mb-2" />
      <div className="skeleton h-3 w-28 rounded" />
    </div>
  );
}

export default function DashboardPage() {
  const { data: statsData, isLoading: statsLoading, refetch: refetchStats } = useGetTeacherStatsQuery();
  const { data: queriesData, isLoading: queriesLoading } = useGetQueriesQuery({});
  const { data: liveLectureData, isLoading: liveLecturesLoading } = useGetLiveLecturesQuery({ upcoming: true });

  const stats = statsData?.data;
  const queries = (queriesData?.data ?? []) as {
    _id: string; title: string; message: string; status: string;
    studentId: { name: string }; courseId: { title: string }; createdAt: string;
  }[];
  const upcomingLectures = (liveLectureData?.data ?? []) as {
    _id: string; title: string; scheduledAt: string; courseId: { title: string } | string;
    meetUrl: string; durationMinutes: number;
  }[];

  const recentQueries = queries.filter(q => q.status === 'open').slice(0, 5);

  const statCards = [
    {
      label: 'Total Courses',
      value: statsLoading ? '—' : String(stats?.totalCourses ?? 0),
      sub: statsLoading ? '' : `${stats?.publishedCourses ?? 0} published`,
      icon: BookOpen,
      color: 'indigo',
    },
    {
      label: 'Total Students',
      value: statsLoading ? '—' : String(stats?.totalStudents ?? 0),
      sub: 'Enrolled across all courses',
      icon: Users,
      color: 'purple',
    },
    {
      label: 'Revenue (This Month)',
      value: statsLoading ? '—' : formatCurrency(stats?.monthlyRevenue ?? 0),
      sub: `Total: ${formatCurrency(stats?.totalRevenue ?? 0)}`,
      icon: IndianRupee,
      color: 'emerald',
    },
    {
      label: 'Open Queries',
      value: statsLoading ? '—' : String(stats?.openQueries ?? 0),
      sub: 'Awaiting your reply',
      icon: MessageSquare,
      color: 'amber',
    },
  ];

  return (
    <div className="page-container animate-fade-in">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="section-title">Dashboard Overview</h1>
          <p className="section-subtitle">Welcome back! Here&apos;s what&apos;s happening with your academy today.</p>
        </div>
        <button
          onClick={() => refetchStats()}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"
          title="Refresh stats"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* ── Stats Grid ────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {statsLoading
          ? [...Array(4)].map((_, i) => <StatSkeleton key={i} />)
          : statCards.map(({ label, value, sub, icon: Icon, color }) => (
              <div key={label} className="stat-card group hover:border-white/10 transition-all duration-200">
                <div className="flex items-start justify-between">
                  <div className={`p-2.5 rounded-xl border ${colorMap[color]}`}>
                    <Icon size={20} />
                  </div>
                  <ArrowUpRight size={16} className="text-gray-600 group-hover:text-gray-400 transition-colors" />
                </div>
                <div className="mt-3">
                  <p className="stat-value">{value}</p>
                  <p className="stat-label">{label}</p>
                </div>
                <p className="text-xs text-emerald-400 mt-1">{sub}</p>
              </div>
            ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Open Queries ──────────────────────────────── */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <MessageSquare size={18} className="text-amber-400" /> Open Student Queries
            </h2>
            <Link href="/dashboard/queries" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              View all →
            </Link>
          </div>
          {queriesLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}
            </div>
          ) : recentQueries.length === 0 ? (
            <div className="py-10 text-center">
              <MessageSquare size={32} className="text-gray-600 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No open queries — all caught up! 🎉</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentQueries.map((q) => (
                <Link key={q._id} href="/dashboard/queries"
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors group">
                  <div className="w-2 h-2 rounded-full bg-amber-400 mt-2 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-200 font-medium line-clamp-1 group-hover:text-white">{q.title}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                      <span>{q.studentId?.name}</span>
                      <span>•</span>
                      <span>{q.courseId?.title}</span>
                      <span className="ml-auto flex items-center gap-1">
                        <Clock size={10} /> {new Date(q.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* ── Quick Actions ────────────────────────────── */}
        <div className="space-y-4">
          <div className="card p-6">
            <h2 className="text-lg font-bold text-white mb-4">Quick Actions</h2>
            <div className="space-y-3">
              {[
                { href: '/dashboard/courses/new', label: 'Create New Course', icon: BookOpen, color: 'bg-indigo-600 hover:bg-indigo-500' },
                { href: '/dashboard/batches/new', label: 'Create Batch', icon: Layers, color: 'bg-purple-600 hover:bg-purple-500' },
                { href: '/dashboard/live/new', label: 'Schedule Live Lecture', icon: Video, color: 'bg-cyan-700 hover:bg-cyan-600' },
                { href: '/dashboard/queries', label: 'View Student Queries', icon: MessageSquare, color: 'bg-amber-600 hover:bg-amber-500' },
                { href: '/dashboard/payments', label: 'View Earnings', icon: IndianRupee, color: 'bg-emerald-700 hover:bg-emerald-600' },
              ].map(({ href, label, icon: Icon, color }) => (
                <Link key={href} href={href}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-white text-sm font-medium transition-all ${color}`}>
                  <Icon size={16} /> {label}
                </Link>
              ))}
            </div>
          </div>

          {/* ── Upcoming Live Lectures ─────────────────── */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Video size={14} className="text-cyan-400" /> Upcoming Live
              </h3>
              <Link href="/dashboard/live" className="text-xs text-indigo-400 hover:text-indigo-300">View all</Link>
            </div>
            {liveLecturesLoading ? (
              <div className="space-y-2">{[...Array(2)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
            ) : upcomingLectures.length === 0 ? (
              <p className="text-xs text-gray-500 py-4 text-center">No upcoming lectures</p>
            ) : (
              <div className="space-y-2">
                {upcomingLectures.slice(0, 3).map((l) => (
                  <div key={l._id} className="p-2.5 rounded-xl bg-white/5">
                    <p className="text-sm text-white font-medium line-clamp-1">{l.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(l.scheduledAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
