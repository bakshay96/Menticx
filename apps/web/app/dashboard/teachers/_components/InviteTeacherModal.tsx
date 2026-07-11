'use client';

import { useState } from 'react';
import { X, Send, User, Lock, Mail, Heading, Phone } from 'lucide-react';
import { useInviteTeacherMutation } from '@/store/api/teachersApi';
import { useGetTeacherCoursesQuery } from '@/store/api/coursesApi';
import toast from 'react-hot-toast';

interface InviteTeacherModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function InviteTeacherModal({ onClose, onSuccess }: InviteTeacherModalProps) {
  const [inviteTeacher, { isLoading }] = useInviteTeacherMutation();
  const { data: coursesData } = useGetTeacherCoursesQuery({});
  const allCourses = (coursesData?.data as { items: any[] })?.items ?? [];

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    designation: '',
    bio: '',
    phone: '',
    assignedCourseIds: [] as string[],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      toast.error('Name, email, and password are required');
      return;
    }
    try {
      await inviteTeacher(form).unwrap();
      toast.success('Teacher invited successfully');
      onSuccess();
    } catch (err: any) {
      toast.error(err?.data?.error || 'Failed to invite teacher');
    }
  };

  const toggleCourse = (courseId: string) => {
    setForm((prev) => {
      const alreadyAssigned = prev.assignedCourseIds.includes(courseId);
      const assignedCourseIds = alreadyAssigned
        ? prev.assignedCourseIds.filter((id) => id !== courseId)
        : [...prev.assignedCourseIds, courseId];
      return { ...prev, assignedCourseIds };
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="card w-full max-w-lg bg-gray-900 border border-white/10 flex flex-col max-h-[90vh] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <User size={20} className="text-indigo-400" /> Invite New Teacher
          </h2>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-all">
            <X size={18} />
          </button>
        </div>

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <div className="relative">
                <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  className="input pl-9"
                  placeholder="e.g. Dr. John Doe"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Email Address *</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  className="input pl-9"
                  type="email"
                  placeholder="teacher@academy.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Password *</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  className="input pl-9"
                  type="password"
                  placeholder="Set initial password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Phone Number</label>
              <div className="relative">
                <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  className="input pl-9"
                  placeholder="+91 XXXXX XXXXX"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="label">Designation / Subject Speciality</label>
            <div className="relative">
              <Heading size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                className="input pl-9"
                placeholder="e.g. Senior Physics Faculty"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">Short Biography</label>
            <textarea
              className="input min-h-[80px] resize-y"
              placeholder="Tell students about the teacher's qualifications and experience..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>

          {/* Course Allocation section */}
          <div>
            <label className="label mb-2 block">Allocate Courses</label>
            {allCourses.length === 0 ? (
              <p className="text-xs text-gray-500">No courses created yet in your academy.</p>
            ) : (
              <div className="max-h-[160px] overflow-y-auto border border-white/5 bg-gray-950 rounded-xl p-3 space-y-2">
                {allCourses.map((course) => (
                  <label
                    key={course._id}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer text-sm text-gray-300 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={form.assignedCourseIds.includes(course._id)}
                      onChange={() => toggleCourse(course._id)}
                      className="rounded border-gray-700 bg-gray-900 text-indigo-600 focus:ring-indigo-500/20"
                    />
                    <span>{course.title}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
            <button type="button" onClick={onClose} className="btn btn-secondary btn-sm" disabled={isLoading}>
              Cancel
            </button>
            <button type="submit" disabled={isLoading} className="btn btn-primary btn-sm flex items-center gap-1.5">
              {isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send size={14} />
              )}
              Invite
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
