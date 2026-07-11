'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Plus, Trash2, Save, BookOpen, ArrowLeft, Video, GripVertical, Eye, EyeOff, User } from 'lucide-react';
import { useGetCourseQuery, useUpdateCourseMutation, usePublishCourseMutation } from '@/store/api/coursesApi';
import { useGetTeachersQuery } from '@/store/api/teachersApi';
import { api } from '@/store/api/apiSlice';
import toast from 'react-hot-toast';

// Inline subject API calls (using RTK query base)
const subjectEndpoints = api.injectEndpoints({
  endpoints: (builder) => ({
    getSubjects: builder.query<{ data: SubjectRow[] }, string>({
      query: (courseId) => `/subjects?courseId=${courseId}`,
      providesTags: ['Subject'],
    }),
    createSubject: builder.mutation<{ data: SubjectRow }, { courseId: string; title: string; order: number; isFree: boolean; description?: string }>({
      query: (body) => ({ url: '/subjects', method: 'POST', body }),
      invalidatesTags: ['Subject'],
    }),
    updateSubject: builder.mutation<{ data: SubjectRow }, { id: string; body: Partial<SubjectRow> }>({
      query: ({ id, body }) => ({ url: `/subjects/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Subject'],
    }),
    deleteSubject: builder.mutation<void, string>({
      query: (id) => ({ url: `/subjects/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Subject'],
    }),
  }),
});

interface SubjectRow {
  _id: string;
  title: string;
  order: number;
  isFree: boolean;
  isPublished: boolean;
  videoStatus: string;
  duration?: number;
  description?: string;
}

const {
  useGetSubjectsQuery,
  useCreateSubjectMutation,
  useUpdateSubjectMutation,
  useDeleteSubjectMutation,
} = subjectEndpoints;

export default function EditCoursePage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params?.courseId || '';
  const router = useRouter();

  const { data: courseData, isLoading: courseLoading } = useGetCourseQuery(courseId);
  const { data: subjectData, isLoading: subjectsLoading, refetch: refetchSubjects } = useGetSubjectsQuery(courseId);
  const { data: teachersData } = useGetTeachersQuery({});
  const [updateCourse, { isLoading: saving }] = useUpdateCourseMutation();
  const [publishCourse] = usePublishCourseMutation();
  const [createSubject] = useCreateSubjectMutation();
  const [updateSubject] = useUpdateSubjectMutation();
  const [deleteSubject] = useDeleteSubjectMutation();

  const course = courseData?.data;
  const subjects = subjectData?.data ?? [];
  const teachers = teachersData?.data?.teachers ?? [];

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    level: 'beginner',
    language: 'en',
    tags: [] as string[],
    requirements: [''],
    whatYouLearn: [''],
    teacherId: '',
  });
  const [tagInput, setTagInput] = useState('');
  const [newSubjectTitle, setNewSubjectTitle] = useState('');
  const [addingSubject, setAddingSubject] = useState(false);
  const [tab, setTab] = useState<'info' | 'subjects'>('info');

  useEffect(() => {
    if (course) {
      setForm({
        title: course.title,
        description: course.description,
        price: course.price / 100,
        level: course.level,
        language: course.language,
        tags: course.tags ?? [],
        requirements: course.requirements?.length ? course.requirements : [''],
        whatYouLearn: course.whatYouLearn?.length ? course.whatYouLearn : [''],
        teacherId: (course as any).teacherId?._id || (course as any).teacherId || '',
      });
    }
  }, [course]);

  const handleSave = async () => {
    if (!form.title || !form.description) { toast.error('Title and description are required'); return; }
    try {
      await updateCourse({
        id: courseId,
        body: {
          ...form,
          price: Math.round(form.price * 100),
          requirements: form.requirements.filter(Boolean),
          whatYouLearn: form.whatYouLearn.filter(Boolean),
          teacherId: form.teacherId || null,
        } as any,
      }).unwrap();
      toast.success('Course updated!');
    } catch {
      toast.error('Failed to save changes');
    }
  };

  const handlePublishToggle = async () => {
    if (!course) return;
    try {
      await publishCourse({ id: courseId, isPublished: !course.isPublished }).unwrap();
      toast.success(!course.isPublished ? 'Course published!' : 'Course unpublished');
    } catch {
      toast.error('Failed to update publish status');
    }
  };

  const handleAddSubject = async () => {
    if (!newSubjectTitle.trim()) return;
    setAddingSubject(true);
    try {
      await createSubject({
        courseId,
        title: newSubjectTitle.trim(),
        order: subjects.length,
        isFree: false,
      }).unwrap();
      setNewSubjectTitle('');
      toast.success('Subject added!');
      refetchSubjects();
    } catch {
      toast.error('Failed to add subject');
    } finally {
      setAddingSubject(false);
    }
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('Delete this subject? This cannot be undone.')) return;
    try {
      await deleteSubject(id).unwrap();
      toast.success('Subject deleted');
      refetchSubjects();
    } catch {
      toast.error('Failed to delete subject');
    }
  };

  const toggleFree = async (subject: SubjectRow) => {
    try {
      await updateSubject({ id: subject._id, body: { isFree: !subject.isFree } }).unwrap();
      refetchSubjects();
    } catch {
      toast.error('Failed to update subject');
    }
  };

  const updateListItem = (key: 'requirements' | 'whatYouLearn', idx: number, val: string) => {
    const list = [...form[key]];
    list[idx] = val;
    setForm({ ...form, [key]: list });
  };

  if (courseLoading) {
    return (
      <div className="page-container animate-fade-in">
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="page-container">
        <p className="text-gray-400">Course not found.</p>
      </div>
    );
  }

  return (
    <div className="page-container animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/dashboard/courses')}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="section-title flex items-center gap-2">
              <BookOpen size={22} className="text-indigo-400" /> Edit Course
            </h1>
            <p className="section-subtitle">{course.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handlePublishToggle}
            className={`btn btn-sm flex items-center gap-2 ${course.isPublished ? 'btn-secondary' : 'btn-success'}`}>
            {course.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
            {course.isPublished ? 'Unpublish' : 'Publish'}
          </button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary">
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={16} />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-white/5 p-1 rounded-xl w-fit">
        {(['info', 'subjects'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all capitalize
                       ${tab === t ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'}`}>
            {t === 'subjects' ? 'Subjects / Chapters' : 'Basic Info'}
          </button>
        ))}
      </div>

      {tab === 'info' && (
        <div className="space-y-6 max-w-3xl">
          {/* Basic Info */}
          <div className="card p-6 space-y-5">
            <h2 className="text-base font-bold text-white border-b border-white/5 pb-3">Basic Information</h2>
            <div>
              <label className="label">Course Title *</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="label">Description *</label>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Price (₹) — 0 for free</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-medium">₹</span>
                  <input className="input pl-8" type="number" min="0" step="1"
                    value={form.price || ''} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div>
                <label className="label">Assigned Subject Teacher</label>
                <select className="input" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
                  <option value="">— Select Subject Teacher —</option>
                  {teachers.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name} ({t.designation || 'Faculty'})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Tags */}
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
                <span key={tag} className="badge badge-indigo cursor-pointer"
                  onClick={() => setForm({ ...form, tags: form.tags.filter((t) => t !== tag) })}>
                  {tag} ×
                </span>
              ))}
            </div>
          </div>

          {/* What Students Learn */}
          <div className="card p-6">
            <h2 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-4">What Students Will Learn</h2>
            {form.whatYouLearn.map((item, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input className="input flex-1" placeholder={`Learning outcome ${i + 1}`} value={item}
                  onChange={(e) => updateListItem('whatYouLearn', i, e.target.value)} />
                <button type="button" onClick={() => setForm({ ...form, whatYouLearn: form.whatYouLearn.filter((_, j) => j !== i) })}
                  className="p-2.5 text-gray-500 hover:text-red-400 rounded-xl transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setForm({ ...form, whatYouLearn: [...form.whatYouLearn, ''] })}
              className="btn btn-secondary btn-sm mt-1">
              <Plus size={14} /> Add outcome
            </button>
          </div>
        </div>
      )}

      {tab === 'subjects' && (
        <div className="max-w-3xl space-y-4">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-white">Subjects / Chapters</h2>
              <span className="text-sm text-gray-500">{subjects.length} subjects</span>
            </div>

            {subjectsLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}
              </div>
            ) : subjects.length === 0 ? (
              <div className="py-10 text-center">
                <Video size={48} className="text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400">No subjects yet — add your first chapter below</p>
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {subjects.map((subject, idx) => (
                  <div key={subject._id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl group">
                    <GripVertical size={16} className="text-gray-600 cursor-grab shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white">{subject.title}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                        <span>#{idx + 1}</span>
                        {subject.duration && <span>• {Math.round(subject.duration / 60)} min</span>}
                        <span className={`capitalize ${
                          subject.videoStatus === 'ready' ? 'text-emerald-400' :
                          subject.videoStatus === 'processing' ? 'text-amber-400' :
                          subject.videoStatus === 'failed' ? 'text-red-400' : 'text-gray-500'
                        }`}>• {subject.videoStatus}</span>
                      </div>
                    </div>
                    <button onClick={() => toggleFree(subject)}
                      className={`text-xs px-2 py-1 rounded-lg border transition-all shrink-0
                                 ${subject.isFree
                                   ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                   : 'bg-white/5 text-gray-500 border-white/10 hover:border-indigo-500/30'}`}>
                      {subject.isFree ? 'Free Preview' : 'Paid'}
                    </button>
                    <button onClick={() => handleDeleteSubject(subject._id)}
                      className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all shrink-0">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add new subject */}
            <div className="flex gap-2 pt-4 border-t border-white/5">
              <input
                className="input flex-1"
                placeholder="Add new subject title (e.g. Chapter 1 — Kinematics)"
                value={newSubjectTitle}
                onChange={(e) => setNewSubjectTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSubject()}
              />
              <button onClick={handleAddSubject} disabled={addingSubject || !newSubjectTitle.trim()}
                className="btn btn-primary shrink-0">
                {addingSubject
                  ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <Plus size={16} />}
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
