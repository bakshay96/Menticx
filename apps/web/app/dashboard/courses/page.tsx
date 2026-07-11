'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, BookOpen, Eye, EyeOff, Edit, Trash2, Users, PlayCircle } from 'lucide-react';
import { useGetTeacherCoursesQuery, usePublishCourseMutation, useDeleteCourseMutation } from '@/store/api/coursesApi';
import toast from 'react-hot-toast';

export default function TeacherCoursesPage() {
  const { data, isLoading, refetch } = useGetTeacherCoursesQuery({});
  const [publishCourse] = usePublishCourseMutation();
  const [deleteCourse] = useDeleteCourseMutation();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const courses = (data?.data as { items: unknown[] })?.items ?? [];

  const handlePublish = async (id: string, current: boolean) => {
    try {
      await publishCourse({ id, isPublished: !current }).unwrap();
      toast.success(!current ? 'Course published!' : 'Course unpublished');
      refetch();
    } catch {
      toast.error('Failed to update course status');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this course? This action cannot be undone.')) return;
    setDeletingId(id);
    try {
      await deleteCourse(id).unwrap();
      toast.success('Course deleted');
      refetch();
    } catch {
      toast.error('Failed to delete course');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title">Courses</h1>
          <p className="section-subtitle">Manage your course library</p>
        </div>
        <Link href="/dashboard/courses/new" className="btn btn-primary">
          <Plus size={18} /> New Course
        </Link>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-4 flex gap-4">
              <div className="skeleton w-24 h-16 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-1/2 rounded" />
                <div className="skeleton h-3 w-3/4 rounded" />
                <div className="skeleton h-3 w-1/4 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && courses.length === 0 && (
        <div className="card p-16 text-center">
          <BookOpen size={64} className="text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No courses yet</h3>
          <p className="text-gray-400 mb-6">Create your first course to start teaching</p>
          <Link href="/dashboard/courses/new" className="btn btn-primary mx-auto">
            <Plus size={16} /> Create Course
          </Link>
        </div>
      )}

      {!isLoading && courses.length > 0 && (
        <div className="space-y-3">
          {(courses as {
            _id: string; title: string; description: string; price: number; currency: string;
            isPublished: boolean; enrollmentCount: number; thumbnailUrl?: string;
          }[]).map((course) => (
            <div key={course._id} className="card p-4 flex items-center gap-4 hover:border-white/10 transition-all group">
              {/* Thumbnail */}
              <div className="w-24 h-16 rounded-xl bg-gray-800 shrink-0 overflow-hidden">
                {course.thumbnailUrl
                  ? <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center">
                      <PlayCircle size={24} className="text-gray-600" />
                    </div>
                }
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-white truncate">{course.title}</h3>
                  <span className={`badge shrink-0 ${course.isPublished ? 'badge-emerald' : 'badge-amber'}`}>
                    {course.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                <p className="text-gray-400 text-sm truncate mb-1">{course.description}</p>
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Users size={12} /> {course.enrollmentCount} students
                  </span>
                  <span className="font-medium text-white">
                    {course.price === 0 ? 'Free' : `₹${(course.price / 100).toLocaleString('en-IN')}`}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <Link href={`/dashboard/courses/${course._id}/edit`}
                  className="p-2 text-gray-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors">
                  <Edit size={16} />
                </Link>
                <button onClick={() => handlePublish(course._id, course.isPublished)}
                  className="p-2 text-gray-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                  title={course.isPublished ? 'Unpublish' : 'Publish'}>
                  {course.isPublished ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button onClick={() => handleDelete(course._id)}
                  disabled={deletingId === course._id}
                  className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                  {deletingId === course._id
                    ? <div className="w-4 h-4 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                    : <Trash2 size={16} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
