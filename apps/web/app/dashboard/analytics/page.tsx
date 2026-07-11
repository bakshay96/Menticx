'use client';

import { TrendingUp, BookOpen, Users, IndianRupee, BarChart2, PieChart } from 'lucide-react';
import { useGetTeacherStatsQuery } from '@/store/api/coursesApi';
import { useGetTeacherCoursesQuery } from '@/store/api/coursesApi';

function formatINR(paise: number) {
  return `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export default function AnalyticsPage() {
  const { data: statsData, isLoading: statsLoading } = useGetTeacherStatsQuery();
  const { data: coursesData, isLoading: coursesLoading } = useGetTeacherCoursesQuery({});

  const stats = statsData?.data;
  const courses = (coursesData?.data as { items: {
    _id: string; title: string; enrollmentCount: number; price: number; isPublished: boolean; level: string;
  }[] })?.items ?? [];

  // Sort by enrollment descending
  const topCourses = [...courses].sort((a, b) => b.enrollmentCount - a.enrollmentCount).slice(0, 5);

  return (
    <div className="page-container animate-fade-in">
      <div className="mb-8">
        <h1 className="section-title flex items-center gap-3">
          <TrendingUp size={24} className="text-indigo-400" /> Analytics
        </h1>
        <p className="section-subtitle">Overview of your academy performance</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Courses', value: statsLoading ? '—' : String(stats?.totalCourses ?? 0), icon: BookOpen, color: 'indigo' },
          { label: 'Published', value: statsLoading ? '—' : String(stats?.publishedCourses ?? 0), icon: BarChart2, color: 'emerald' },
          { label: 'Students', value: statsLoading ? '—' : String(stats?.totalStudents ?? 0), icon: Users, color: 'purple' },
          { label: 'Monthly Revenue', value: statsLoading ? '—' : formatINR(stats?.monthlyRevenue ?? 0), icon: IndianRupee, color: 'amber' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="stat-card">
            <div className={`p-2.5 rounded-xl border mb-3 w-fit
              ${color === 'indigo' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/20' :
                color === 'emerald' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20' :
                color === 'purple' ? 'bg-purple-500/20 text-purple-400 border-purple-500/20' :
                'bg-amber-500/20 text-amber-400 border-amber-500/20'}`}>
              <Icon size={18} />
            </div>
            <p className="stat-value">{value}</p>
            <p className="stat-label">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Courses by Enrollment */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-white mb-5 flex items-center gap-2">
            <BarChart2 size={16} className="text-indigo-400" /> Top Courses by Enrollment
          </h2>
          {coursesLoading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="skeleton h-10 rounded-xl" />)}</div>
          ) : topCourses.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 text-center">No courses yet</p>
          ) : (
            <div className="space-y-3">
              {topCourses.map((course, idx) => {
                const maxEnroll = topCourses[0]?.enrollmentCount || 1;
                const pct = Math.round((course.enrollmentCount / maxEnroll) * 100);
                return (
                  <div key={course._id}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-gray-200 truncate max-w-[200px]">
                        #{idx + 1} {course.title}
                      </span>
                      <span className="text-gray-400 shrink-0 ml-2">{course.enrollmentCount} students</span>
                    </div>
                    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Course status breakdown */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-white mb-5 flex items-center gap-2">
            <PieChart size={16} className="text-purple-400" /> Course Status
          </h2>
          {coursesLoading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-10 rounded-xl" />)}</div>
          ) : (
            <div className="space-y-4">
              {[
                { label: 'Published', count: courses.filter(c => c.isPublished).length, color: 'bg-emerald-500' },
                { label: 'Drafts', count: courses.filter(c => !c.isPublished).length, color: 'bg-amber-500' },
                { label: 'Free Courses', count: courses.filter(c => c.price === 0).length, color: 'bg-indigo-500' },
                { label: 'Paid Courses', count: courses.filter(c => c.price > 0).length, color: 'bg-purple-500' },
              ].map(({ label, count, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-3 h-3 rounded-full ${color}`} />
                    <span className="text-sm text-gray-300">{label}</span>
                  </div>
                  <span className="text-sm font-semibold text-white">{count}</span>
                </div>
              ))}
              {courses.length === 0 && (
                <p className="text-gray-500 text-sm py-4 text-center">No courses created yet</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Levels breakdown */}
      {!coursesLoading && courses.length > 0 && (
        <div className="card p-6 mt-6">
          <h2 className="text-base font-bold text-white mb-5 flex items-center gap-2">
            <TrendingUp size={16} className="text-amber-400" /> Courses by Level
          </h2>
          <div className="flex gap-4 flex-wrap">
            {(['beginner', 'intermediate', 'advanced'] as const).map((level) => {
              const count = courses.filter(c => c.level === level).length;
              return (
                <div key={level} className="flex-1 min-w-[120px] p-4 bg-white/5 rounded-xl text-center">
                  <p className="text-2xl font-bold text-white">{count}</p>
                  <p className="text-xs text-gray-400 capitalize mt-1">{level}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
