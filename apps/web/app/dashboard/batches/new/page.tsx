'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Layers, Save, Plus, ArrowLeft } from 'lucide-react';
import { useCreateBatchMutation } from '@/store/api/batchesApi';
import toast from 'react-hot-toast';

export default function NewBatchPage() {
  const router = useRouter();
  const [createBatch, { isLoading }] = useCreateBatchMutation();

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    currency: 'inr',
    level: 'beginner',
    language: 'en',
    tags: [] as string[],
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title) { toast.error('Batch title is required'); return; }
    try {
      const result = await createBatch({
        ...form,
        price: form.price > 0 ? Math.round(form.price * 100) : 0,
        whatYouLearn: form.whatYouLearn.filter(Boolean),
      } as Parameters<typeof createBatch>[0]).unwrap();
      const batchId = (result.data as { _id: string })._id;
      toast.success('Batch created! Now add courses to it.');
      router.push(`/dashboard/batches/${batchId}/edit`);
    } catch (err: unknown) {
      toast.error((err as { data?: { error?: string } }).data?.error || 'Failed to create batch');
    }
  };

  return (
    <div className="page-container max-w-3xl animate-fade-in">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => router.push('/dashboard/batches')}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="section-title flex items-center gap-3">
            <Layers size={24} className="text-purple-400" /> New Batch
          </h1>
          <p className="section-subtitle">Create a batch — then add and manage courses inside it</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="card p-6 space-y-5">
          <h2 className="text-base font-bold text-white border-b border-white/5 pb-3">Basic Information</h2>

          <div>
            <label className="label">Batch Title *</label>
            <input className="input" placeholder="e.g. RRB Foundation Batch 2025"
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[120px] resize-y"
              placeholder="What does this batch include? Who is it for?"
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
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
            <label className="label">Price (₹) — 0 for free</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-medium">₹</span>
              <input className="input pl-8" type="number" min="0" step="1" placeholder="4999"
                value={form.price || ''} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} />
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-4">Tags</h2>
          <div className="flex gap-2 mb-3">
            <input className="input flex-1" placeholder="e.g. rrb, exam-prep, physics" value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} />
            <button type="button" onClick={addTag} className="btn btn-secondary shrink-0"><Plus size={16} /> Add</button>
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

        {/* What students learn */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-4">What Students Will Learn</h2>
          {form.whatYouLearn.map((item, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input className="input flex-1" placeholder={`Learning outcome ${i + 1}`} value={item}
                onChange={(e) => {
                  const list = [...form.whatYouLearn];
                  list[i] = e.target.value;
                  setForm({ ...form, whatYouLearn: list });
                }} />
              <button type="button"
                onClick={() => setForm({ ...form, whatYouLearn: form.whatYouLearn.filter((_, j) => j !== i) })}
                className="p-2.5 text-gray-500 hover:text-red-400 rounded-xl transition-colors">
                ×
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setForm({ ...form, whatYouLearn: [...form.whatYouLearn, ''] })}
            className="btn btn-secondary btn-sm mt-1">
            <Plus size={14} /> Add outcome
          </button>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.back()} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg">
            {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={18} />}
            {isLoading ? 'Creating...' : 'Create Batch'}
          </button>
        </div>
      </form>
    </div>
  );
}
