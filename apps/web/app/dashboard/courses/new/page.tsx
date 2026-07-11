'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Save, BookOpen, Upload } from 'lucide-react';
import { useCreateCourseMutation } from '@/store/api/coursesApi';
import toast from 'react-hot-toast';

export default function NewCoursePage() {
  const router = useRouter();
  const [createCourse, { isLoading }] = useCreateCourseMutation();

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    currency: 'inr',
    level: 'beginner',
    language: 'en',
    tags: [] as string[],
    requirements: [''],
    whatYouLearn: [''],
  });
  const [tagInput, setTagInput] = useState('');

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !form.tags.includes(tag) && form.tags.length < 10) {
      setForm({ ...form, tags: [...form.tags, tag] });
      setTagInput('');
    }
  };

  const updateListItem = (key: 'requirements' | 'whatYouLearn', idx: number, val: string) => {
    const list = [...form[key]];
    list[idx] = val;
    setForm({ ...form, [key]: list });
  };

  const addListItem = (key: 'requirements' | 'whatYouLearn') => {
    setForm({ ...form, [key]: [...form[key], ''] });
  };

  const removeListItem = (key: 'requirements' | 'whatYouLearn', idx: number) => {
    setForm({ ...form, [key]: form[key].filter((_, i) => i !== idx) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.description) { toast.error('Title and description are required'); return; }
    try {
      const payload = {
        ...form,
        price: form.price > 0 ? Math.round(form.price * 100) : 0, // convert to paise
        requirements: form.requirements.filter(Boolean),
        whatYouLearn: form.whatYouLearn.filter(Boolean),
      };
      const result = await createCourse(payload).unwrap();
      const courseId = (result.data as { _id: string })._id;
      toast.success('Course created!');
      router.push(`/dashboard/courses/${courseId}/edit`);
    } catch (err: unknown) {
      toast.error((err as { data?: { error?: string } }).data?.error || 'Failed to create course');
    }
  };

  return (
    <div className="page-container max-w-3xl animate-fade-in">
      <div className="mb-8">
        <h1 className="section-title flex items-center gap-3"><BookOpen size={24} className="text-indigo-400" /> New Course</h1>
        <p className="section-subtitle">Create your course — you can add subjects and videos after saving</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="card p-6 space-y-5">
          <h2 className="text-base font-bold text-white border-b border-white/5 pb-3">Basic Information</h2>

          <div>
            <label className="label">Course Title *</label>
            <input className="input" placeholder="e.g. Physics Grade 11 — Complete Course"
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>

          <div>
            <label className="label">Description *</label>
            <textarea className="input min-h-[120px] resize-y" placeholder="What will students learn in this course?"
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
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

          <div>
            <label className="label">Price (₹) — Leave 0 for free</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-medium">₹</span>
              <input className="input pl-8" type="number" min="0" step="1" placeholder="999"
                value={form.price || ''} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} />
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-4">Tags</h2>
          <div className="flex gap-2 mb-3">
            <input className="input flex-1" placeholder="Add a tag (e.g. physics, grade-11)" value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} />
            <button type="button" onClick={addTag} className="btn btn-secondary shrink-0"><Plus size={16} /> Add</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {form.tags.map((tag) => (
              <span key={tag} className="badge badge-indigo cursor-pointer" onClick={() => setForm({ ...form, tags: form.tags.filter((t) => t !== tag) })}>
                {tag} ×
              </span>
            ))}
          </div>
        </div>

        {/* What students learn */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-4">What Students Will Learn</h2>
          {form.whatYouLearn.map((item, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input className="input flex-1" placeholder={`Learning outcome ${i + 1}`} value={item}
                onChange={(e) => updateListItem('whatYouLearn', i, e.target.value)} />
              <button type="button" onClick={() => removeListItem('whatYouLearn', i)}
                className="p-2.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => addListItem('whatYouLearn')} className="btn btn-secondary btn-sm mt-1">
            <Plus size={14} /> Add outcome
          </button>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.back()} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg">
            {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={18} />}
            {isLoading ? 'Creating...' : 'Create Course'}
          </button>
        </div>
      </form>
    </div>
  );
}
