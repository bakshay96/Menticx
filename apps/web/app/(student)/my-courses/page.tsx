'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, PlayCircle, Clock, CheckCircle2, ArrowRight, Layers, CreditCard, Sparkles } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import { useGetMyCoursesQuery, useGetMyOrdersQuery } from '@/store/api/coursesApi';

export default function MyCoursesPage() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const { data, isLoading } = useGetMyCoursesQuery();
  const { data: ordersData, isLoading: ordersLoading } = useGetMyOrdersQuery();

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const courses = (data?.data ?? []) as any[];
  const orders = (ordersData?.data ?? []) as any[];
  const subscribedBatches = orders.filter((o) => o.batchId);

  return (
    <div className="page-container animate-fade-in">
      <div className="mb-8">
        <h1 className="section-title">My Learning Portal</h1>
        <p className="section-subtitle">Continue your studies and manage subscriptions</p>
      </div>

      {/* Enrolled Courses / Subjects Section */}
      <div className="mb-6">
        <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
          <BookOpen size={18} className="text-indigo-400" /> My Enrolled Courses
        </h2>
        <p className="text-xs text-gray-500">Access individual subjects and course lectures</p>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-0 overflow-hidden">
              <div className="skeleton aspect-video" />
              <div className="p-4 space-y-3">
                <div className="skeleton h-5 rounded w-3/4" />
                <div className="skeleton h-3 rounded w-full" />
                <div className="skeleton h-3 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && courses.length === 0 && (
        <div className="card p-12 text-center border-white/5">
          <BookOpen size={48} className="text-gray-600 mx-auto mb-4" />
          <h3 className="text-base font-bold text-white mb-1">No courses active</h3>
          <p className="text-xs text-gray-400 mb-5">Explore available batches and start learning today!</p>
          <Link href="/" className="btn btn-primary btn-sm mx-auto">
            Browse Classes <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {!isLoading && courses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {courses.map((enrollment: {
            course: { _id: string; title: string; thumbnailUrl?: string; description: string };
            progressPercent: number;
            lastWatchedAt?: string;
            completedSubjects: number;
            totalSubjects: number;
          }) => (
            <Link
              key={enrollment.course._id}
              href={`/my-courses/${enrollment.course._id}`}
              className="card group hover:border-indigo-500/30 hover:-translate-y-1 transition-all duration-300"
            >
              {/* Thumbnail */}
              <div className="relative aspect-video bg-gray-800 overflow-hidden">
                {enrollment.course.thumbnailUrl ? (
                  <img src={enrollment.course.thumbnailUrl} alt={enrollment.course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-purple-900 flex items-center justify-center">
                    <PlayCircle size={48} className="text-indigo-400 opacity-60" />
                  </div>
                )}
                {/* Progress overlay */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30">
                  <div
                    className="h-full bg-indigo-500 transition-all"
                    style={{ width: `${enrollment.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="p-4">
                <h3 className="font-semibold text-white mb-1 line-clamp-2 group-hover:text-indigo-300 transition-colors text-sm">
                  {enrollment.course.title}
                </h3>

                <div className="flex items-center gap-4 text-xs text-gray-400 mt-3">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 size={12} className="text-emerald-400" />
                    {enrollment.completedSubjects}/{enrollment.totalSubjects} lessons
                  </span>
                  {enrollment.lastWatchedAt && (
                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      {new Date(enrollment.lastWatchedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-400">Progress</span>
                    <span className={`font-semibold ${enrollment.progressPercent === 100 ? 'text-emerald-400' : 'text-indigo-400'}`}>
                      {enrollment.progressPercent}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${enrollment.progressPercent === 100 ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                      style={{ width: `${enrollment.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* ── Subscribed Batches Section ────────────────────── */}
      <div className="mt-12 mb-6">
        <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
          <Layers size={18} className="text-indigo-400" /> My Batch Subscriptions
        </h2>
        <p className="text-xs text-gray-500">Batches you have purchased and own</p>
      </div>

      {ordersLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="skeleton h-28 rounded-xl" />
          <div className="skeleton h-28 rounded-xl" />
        </div>
      )}

      {!ordersLoading && subscribedBatches.length === 0 && (
        <div className="card p-8 text-center border-white/5 text-gray-500 italic text-xs">
          No active batch subscriptions found.
        </div>
      )}

      {!ordersLoading && subscribedBatches.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {subscribedBatches.map((order: any) => (
            <div
              key={order._id}
              className="card p-5 border border-indigo-500/10 hover:border-indigo-500/20 bg-gradient-to-br from-indigo-950/10 to-gray-900 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="badge badge-purple uppercase text-[9px] tracking-widest font-extrabold flex items-center gap-1">
                    <Sparkles size={9} /> Batch Active
                  </span>
                  <span className="text-[10px] text-gray-500">Purchased {new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
                </div>
                <h3 className="text-base font-bold text-white">{order.batchId?.title || 'Railway Foundation Batch'}</h3>
                <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                  Gives you full access to Quantitative Aptitude, Math, General Science, Reasoning and more.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                <span className="text-gray-500">
                  Receipt: <span className="font-mono text-gray-400">{order.stripePaymentIntentId?.slice(0, 15)}...</span>
                </span>
                <span className="text-indigo-400 font-semibold flex items-center gap-1">
                  Enrolled Course Access Active
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
