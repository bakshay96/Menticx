'use client';

import { useState } from 'react';
import { Users, Search, IndianRupee, BookOpen, Mail } from 'lucide-react';
import { api } from '@/store/api/apiSlice';
import toast from 'react-hot-toast';

// Inject endpoint for students
const studentsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getStudents: builder.query<{
      data: {
        students: {
          _id: string; name: string; email: string; avatarUrl?: string;
          totalSpent: number; coursesEnrolled: number; lastPurchaseAt: string; createdAt: string;
        }[];
        total: number;
      };
    }, { page?: number }>({
      query: ({ page = 1 } = {}) => `/orders/students?page=${page}&limit=20`,
    }),
  }),
});

const { useGetStudentsQuery } = studentsApi;

export default function StudentsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const { data, isLoading } = useGetStudentsQuery({ page });

  const allStudents = data?.data?.students ?? [];
  const total = data?.data?.total ?? 0;

  const students = search.trim()
    ? allStudents.filter((s) =>
        s.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.email?.toLowerCase().includes(search.toLowerCase())
      )
    : allStudents;

  return (
    <div className="page-container animate-fade-in">
      <div className="mb-8">
        <h1 className="section-title flex items-center gap-3">
          <Users size={24} className="text-purple-400" /> Students
        </h1>
        <p className="section-subtitle">All students enrolled in your courses</p>
      </div>

      {/* Search + stats */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-10"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/5 text-sm text-gray-400 shrink-0">
          <Users size={16} className="text-purple-400" />
          <span className="text-white font-semibold">{total}</span> total students
        </div>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-4 flex items-center gap-4">
              <div className="skeleton w-10 h-10 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-32 rounded" />
                <div className="skeleton h-3 w-48 rounded" />
              </div>
              <div className="skeleton h-4 w-20 rounded" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && students.length === 0 && (
        <div className="card p-16 text-center">
          <Users size={64} className="text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">
            {search ? 'No students match your search' : 'No students yet'}
          </h3>
          <p className="text-gray-400">
            {search ? 'Try a different search term' : 'When students enroll in your courses, they\'ll appear here'}
          </p>
        </div>
      )}

      {!isLoading && students.length > 0 && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Courses</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Spent</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Last Purchase</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student._id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                          {student.name?.[0]?.toUpperCase() ?? '?'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{student.name}</p>
                          <p className="text-xs text-gray-500">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1 text-sm text-gray-300">
                        <BookOpen size={13} className="text-indigo-400" />
                        {student.coursesEnrolled}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1 text-sm font-medium text-emerald-400">
                        <IndianRupee size={13} />
                        {(student.totalSpent / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-400">
                        {student.lastPurchaseAt
                          ? new Date(student.lastPurchaseAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })
                          : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <a href={`mailto:${student.email}`}
                        className="p-1.5 text-gray-500 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all inline-flex">
                        <Mail size={15} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {total > 20 && (
            <div className="px-4 py-3 border-t border-white/5 flex items-center justify-between text-sm text-gray-400">
              <span>Page {page} of {Math.ceil(total / 20)}</span>
              <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                  className="btn btn-secondary btn-sm disabled:opacity-40">Previous</button>
                <button disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)}
                  className="btn btn-secondary btn-sm disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
