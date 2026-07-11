'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Video, Save, ArrowLeft, ExternalLink } from 'lucide-react';
import { useCreateLiveLectureMutation } from '@/store/api/liveLecturesApi';
import { useGetTeacherCoursesQuery } from '@/store/api/coursesApi';
import toast from 'react-hot-toast';

export default function NewLiveLecturePage() {
  const router = useRouter();
  const [createLecture, { isLoading }] = useCreateLiveLectureMutation();
  const { data: coursesData } = useGetTeacherCoursesQuery({});

  const courses = (coursesData?.data as { items: { _id: string; title: string }[] })?.items ?? [];

  const [form, setForm] = useState({
    courseId: '',
    title: '',
    description: '',
    scheduledAt: '',
    durationMinutes: 60,
    meetUrl: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.courseId) { toast.error('Select a course'); return; }
    if (!form.meetUrl) { toast.error('Meeting URL is required'); return; }
    try {
      await createLecture({
        ...form,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
      } as Parameters<typeof createLecture>[0]).unwrap();
      toast.success('Live lecture scheduled!');
      router.push('/dashboard/live');
    } catch (err: unknown) {
      toast.error((err as { data?: { error?: string } }).data?.error || 'Failed to schedule lecture');
    }
  };

  // Get min datetime (now)
  const minDatetime = new Date().toISOString().slice(0, 16);

  return (
    <div className="page-container max-w-2xl animate-fade-in">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => router.push('/dashboard/live')}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="section-title flex items-center gap-3">
            <Video size={24} className="text-cyan-400" /> Schedule Live Lecture
          </h1>
          <p className="section-subtitle">Use Google Meet, Zoom, or any meeting tool</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6 space-y-5">
          <div>
            <label className="label">Course *</label>
            <select className="input" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} required>
              <option value="">— Select a course —</option>
              {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Lecture Title *</label>
            <input className="input" placeholder="e.g. Thermodynamics — Lecture 3" required
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[80px] resize-y" placeholder="What will you cover in this session?"
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Scheduled Date & Time *</label>
              <input className="input" type="datetime-local" required min={minDatetime}
                value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
            </div>
            <div>
              <label className="label">Duration (minutes)</label>
              <input className="input" type="number" min="15" max="480" step="15"
                value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: parseInt(e.target.value) || 60 })} />
            </div>
          </div>

          <div>
            <label className="label">Meeting URL * (Google Meet / Zoom / Teams)</label>
            <div className="relative">
              <ExternalLink size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input pl-9" type="url" placeholder="https://meet.google.com/xxx-xxxx-xxx" required
                value={form.meetUrl} onChange={(e) => setForm({ ...form, meetUrl: e.target.value })} />
            </div>
            <p className="text-xs text-gray-500 mt-1">Students will see this link when the session starts</p>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.back()} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg">
            {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={18} />}
            {isLoading ? 'Scheduling...' : 'Schedule Lecture'}
          </button>
        </div>
      </form>
    </div>
  );
}
