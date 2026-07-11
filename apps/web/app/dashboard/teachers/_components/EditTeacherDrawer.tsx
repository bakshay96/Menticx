'use client';

import { useState, useEffect } from 'react';
import { X, Save, User, Heading, Phone, BookOpen, AlertCircle } from 'lucide-react';
import { useUpdateTeacherMutation, type Teacher } from '@/store/api/teachersApi';
import { useGetTeacherCoursesQuery } from '@/store/api/coursesApi';
import toast from 'react-hot-toast';

interface EditTeacherDrawerProps {
  teacher: Teacher;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditTeacherDrawer({ teacher, onClose, onSuccess }: EditTeacherDrawerProps) {
  const [updateTeacher, { isLoading }] = useUpdateTeacherMutation();
  const { data: coursesData } = useGetTeacherCoursesQuery({});
  const allCourses = (coursesData?.data as { items: any[] })?.items ?? [];

  const [form, setForm] = useState({
    name: '',
    designation: '',
    bio: '',
    phone: '',
    assignedCourseIds: [] as string[],
  });

  useEffect(() => {
    if (teacher) {
      setForm({
        name: teacher.name || '',
        designation: teacher.designation || '',
        bio: teacher.bio || '',
        phone: teacher.phone || '',
        assignedCourseIds: teacher.assignedCourseIds?.map((c) => c._id) ?? [],
      });
    }
  }, [teacher]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    try {
      await updateTeacher({
        id: teacher._id,
        body: form,
      }).unwrap();
      toast.success('Teacher updated successfully');
      onSuccess();
    } catch (err: any) {
      toast.error(err?.data?.error || 'Failed to update teacher');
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      {/* Background click handler */}
      <div className="absolute inset-0 -z-10" onClick={onClose} />

      <div className="w-full max-w-md bg-gray-900 border-l border-white/10 h-full flex flex-col shadow-2xl animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <User size={20} className="text-indigo-400" /> Edit Teacher Profile
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">{teacher.email}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-all">
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <div className="relative">
              <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                className="input pl-9"
                placeholder="Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                placeholder="Phone number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">Designation / Speciality</label>
            <div className="relative">
              <Heading size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                className="input pl-9"
                placeholder="e.g. Chemistry Mentor"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">Biography</label>
            <textarea
              className="input min-h-[100px] resize-y"
              placeholder="Teacher biography..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>

          {/* Course Allocation Section */}
          <div>
            <label className="label mb-2 block flex items-center gap-1.5">
              <BookOpen size={14} /> Allocate Courses
            </label>
            {allCourses.length === 0 ? (
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <AlertCircle size={12} /> No courses found to assign.
              </p>
            ) : (
              <div className="border border-white/5 bg-gray-950 rounded-xl p-3 space-y-2 max-h-[200px] overflow-y-auto">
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

          {/* Action buttons at the bottom */}
          <div className="pt-5 border-t border-white/5 flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="btn btn-secondary btn-sm" disabled={isLoading}>
              Cancel
            </button>
            <button type="submit" disabled={isLoading} className="btn btn-primary btn-sm flex items-center gap-1.5">
              {isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save size={14} />
              )}
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
