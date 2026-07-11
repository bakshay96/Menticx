'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Layers, Save, ArrowLeft, Plus, Trash2, Eye, EyeOff,
  BookOpen, Clock, IndianRupee, X, CheckCircle
} from 'lucide-react';
import { useGetBatchQuery, useUpdateBatchMutation, usePublishBatchMutation, useAddCourseToBatchMutation, useRemoveCourseFromBatchMutation } from '@/store/api/batchesApi';
import { useGetTeacherCoursesQuery, type Course } from '@/store/api/coursesApi';
import toast from 'react-hot-toast';

export default function EditBatchPage() {
  const params = useParams<{ batchId: string }>();
  const batchId = params?.batchId || '';
  const router = useRouter();

  const { data: batchData, isLoading, refetch } = useGetBatchQuery(batchId);
  const { data: coursesData } = useGetTeacherCoursesQuery({});
  const [updateBatch, { isLoading: saving }] = useUpdateBatchMutation();
  const [publishBatch] = usePublishBatchMutation();
  const [addCourse] = useAddCourseToBatchMutation();
  const [removeCourse] = useRemoveCourseFromBatchMutation();

  const batch = batchData?.data;
  const allCourses = (coursesData?.data as { items: Course[] })?.items ?? [];

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    level: 'beginner',
    language: 'en',
    tags: [] as string[],
    whatYouLearn: [''],
    discountPrice: 0,
    discountStartDate: '',
    discountEndDate: '',
  });
  const [tagInput, setTagInput] = useState('');
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [expiryDays, setExpiryDays] = useState<string>('');
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [tab, setTab] = useState<'info' | 'courses'>('courses');

  useEffect(() => {
    if (batch) {
      setForm({
        title: batch.title,
        description: batch.description ?? '',
        price: batch.price / 100,
        level: batch.level,
        language: batch.language,
        tags: batch.tags ?? [],
        whatYouLearn: batch.whatYouLearn?.length ? batch.whatYouLearn : [''],
        discountPrice: batch.discountPrice ? batch.discountPrice / 100 : 0,
        discountStartDate: batch.discountStartDate ? new Date(batch.discountStartDate).toISOString().slice(0, 16) : '',
        discountEndDate: batch.discountEndDate ? new Date(batch.discountEndDate).toISOString().slice(0, 16) : '',
      });
    }
  }, [batch]);

  const batchCourseIds = new Set(batch?.courses?.map((c: any) => c.courseId._id) ?? []);
  const availableCourses = allCourses.filter((c) => !batchCourseIds.has(c._id));

  const handleSave = async () => {
    if (!form.title) { toast.error('Title is required'); return; }
    try {
      await updateBatch({
        id: batchId,
        body: {
          ...form,
          price: Math.round(form.price * 100),
          discountPrice: form.discountPrice > 0 ? Math.round(form.discountPrice * 100) : null,
          discountStartDate: form.discountStartDate ? new Date(form.discountStartDate).toISOString() : null,
          discountEndDate: form.discountEndDate ? new Date(form.discountEndDate).toISOString() : null,
          whatYouLearn: form.whatYouLearn.filter(Boolean),
        } as any,
      }).unwrap();
      toast.success('Batch updated!');
    } catch {
      toast.error('Failed to save changes');
    }
  };

  const handlePublishToggle = async () => {
    if (!batch) return;
    try {
      await publishBatch({ id: batchId, isPublished: !batch.isPublished }).unwrap();
      toast.success(!batch.isPublished ? 'Batch published!' : 'Batch unpublished');
      refetch();
    } catch {
      toast.error('Failed to update publish status');
    }
  };

  const handleAddCourse = async () => {
    if (!selectedCourseId) { toast.error('Select a course first'); return; }
    setAdding(true);
    try {
      await addCourse({
        batchId,
        courseId: selectedCourseId,
        expiryDays: expiryDays ? parseInt(expiryDays) : null,
      }).unwrap();
      toast.success('Course added to batch!');
      setSelectedCourseId('');
      setExpiryDays('');
      setShowAddCourse(false);
      refetch();
    } catch (err: unknown) {
      toast.error((err as { data?: { error?: string } }).data?.error || 'Failed to add course');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveCourse = async (courseId: string) => {
    if (!confirm('Remove this course from the batch?')) return;
    setRemovingId(courseId);
    try {
      await removeCourse({ batchId, courseId }).unwrap();
      toast.success('Course removed from batch');
      refetch();
    } catch {
      toast.error('Failed to remove course');
    } finally {
      setRemovingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="page-container animate-fade-in">
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!batch) {
    return <div className="page-container"><p className="text-gray-400">Batch not found.</p></div>;
  }

  return (
    <div className="page-container animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/dashboard/batches')}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="section-title flex items-center gap-2">
              <Layers size={22} className="text-purple-400" /> Edit Batch
            </h1>
            <p className="section-subtitle">{batch.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handlePublishToggle}
            className={`btn btn-sm flex items-center gap-2 ${batch.isPublished ? 'btn-secondary' : 'btn-success'}`}>
            {batch.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
            {batch.isPublished ? 'Unpublish' : 'Publish'}
          </button>
          {tab === 'info' && (
            <button onClick={handleSave} disabled={saving} className="btn btn-primary">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={16} />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-white/5 p-1 rounded-xl w-fit">
        {(['courses', 'info'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all
                       ${tab === t ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'}`}>
            {t === 'courses' ? `Courses (${batch.courses?.length ?? 0})` : 'Batch Settings'}
          </button>
        ))}
      </div>

      {/* ── Courses Tab ─────────────────────────────────── */}
      {tab === 'courses' && (
        <div className="max-w-4xl space-y-4">
          {/* Add course button */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">
              {batch.courses?.length ?? 0} courses in this batch
              {batch.isPublished && ' • Currently published'}
            </p>
            <button onClick={() => setShowAddCourse(!showAddCourse)} className="btn btn-primary btn-sm">
              <Plus size={14} /> Add Course
            </button>
          </div>

          {/* Add course panel */}
          {showAddCourse && (
            <div className="card p-5 border-purple-500/30 bg-purple-500/5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white text-sm">Add Course to Batch</h3>
                <button onClick={() => setShowAddCourse(false)} className="text-gray-500 hover:text-white"><X size={16} /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="label">Select Course *</label>
                  <select className="input" value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)}>
                    <option value="">— Choose a course —</option>
                    {availableCourses.map((c) => (
                      <option key={c._id} value={c._id}>{c.title} (₹{(c.price / 100).toLocaleString('en-IN')})</option>
                    ))}
                  </select>
                  {availableCourses.length === 0 && (
                    <p className="text-xs text-amber-400 mt-1">
                      All your courses are already in this batch. <a href="/dashboard/courses/new" className="underline">Create a new course</a> first.
                    </p>
                  )}
                </div>
                <div>
                  <label className="label">
                    Expiry Days <span className="text-gray-500">(leave blank for lifetime access)</span>
                  </label>
                  <input className="input" type="number" min="1" placeholder="e.g. 365 for 1-year access"
                    value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <button onClick={handleAddCourse} disabled={adding || !selectedCourseId} className="btn btn-primary btn-sm">
                    {adding ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle size={14} />}
                    Add to Batch
                  </button>
                  <button onClick={() => setShowAddCourse(false)} className="btn btn-secondary btn-sm">Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* Courses list */}
          {!batch.courses?.length ? (
            <div className="card p-12 text-center">
              <BookOpen size={48} className="text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 mb-4">No courses in this batch yet</p>
              <button onClick={() => setShowAddCourse(true)} className="btn btn-primary mx-auto btn-sm">
                <Plus size={14} /> Add Your First Course
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {batch.courses.map((entry) => {
                const c = entry.courseId;
                return (
                  <div key={c._id} className="card p-4 flex items-center gap-4 group hover:border-white/10 transition-all">
                    <div className="w-16 h-12 rounded-xl bg-gradient-to-br from-indigo-900 to-purple-900 flex items-center justify-center shrink-0">
                      <BookOpen size={20} className="text-indigo-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-white truncate">{c.title}</p>
                        <span className={`badge shrink-0 text-xs ${c.isPublished ? 'badge-emerald' : 'badge-amber'}`}>
                          {c.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <IndianRupee size={11} />
                          {c.price === 0 ? 'Free' : `₹${(c.price / 100).toLocaleString('en-IN')}`}
                        </span>
                        <span className="capitalize">{c.level}</span>
                        {entry.expiryDays && (
                          <span className="flex items-center gap-1 text-amber-400">
                            <Clock size={11} /> Expires in {entry.expiryDays} days
                          </span>
                        )}
                        {!entry.expiryDays && (
                          <span className="text-emerald-400">Lifetime access</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveCourse(c._id)}
                      disabled={removingId === c._id}
                      className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all shrink-0">
                      {removingId === c._id
                        ? <div className="w-4 h-4 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                        : <Trash2 size={15} />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Settings Tab ─────────────────────────────────── */}
      {tab === 'info' && (
        <div className="max-w-3xl space-y-6">
          <div className="card p-6 space-y-5">
            <h2 className="text-base font-bold text-white border-b border-white/5 pb-3">Batch Settings</h2>
            <div>
              <label className="label">Batch Title *</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input min-h-[120px] resize-y" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Level</label>
                <select className="input" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="label">Language</label>
                <select className="input" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="gu">Gujarati</option>
                  <option value="mr">Marathi</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Batch Price (₹)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">₹</span>
                  <input className="input pl-8" type="number" min="0" step="1"
                    value={form.price || ''} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div>
                <label className="label">Discount Price (₹)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">₹</span>
                  <input className="input pl-8" type="number" min="0" step="1" placeholder="Leave 0 for none"
                    value={form.discountPrice || ''} onChange={(e) => setForm({ ...form, discountPrice: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div>
                <label className="label">Discount End Date</label>
                <input className="input" type="datetime-local"
                  value={form.discountEndDate} onChange={(e) => setForm({ ...form, discountEndDate: e.target.value })} />
              </div>
            </div>
            {form.discountPrice > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Discount Start Date</label>
                  <input className="input" type="datetime-local"
                    value={form.discountStartDate} onChange={(e) => setForm({ ...form, discountStartDate: e.target.value })} />
                </div>
              </div>
            )}
          </div>

          <div className="card p-6">
            <h2 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-4">Tags</h2>
            <div className="flex gap-2 mb-3">
              <input className="input flex-1" placeholder="Add a tag" value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const t = tagInput.trim().toLowerCase();
                    if (t && !form.tags.includes(t)) setForm({ ...form, tags: [...form.tags, t] });
                    setTagInput('');
                  }
                }} />
              <button type="button" className="btn btn-secondary shrink-0"
                onClick={() => {
                  const t = tagInput.trim().toLowerCase();
                  if (t && !form.tags.includes(t)) setForm({ ...form, tags: [...form.tags, t] });
                  setTagInput('');
                }}>
                <Plus size={16} /> Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.tags.map((tag) => (
                <span key={tag} className="badge badge-purple cursor-pointer"
                  onClick={() => setForm({ ...form, tags: form.tags.filter((t) => t !== tag) })}>
                  {tag} ×
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
