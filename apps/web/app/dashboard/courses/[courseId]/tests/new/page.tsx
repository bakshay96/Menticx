'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, ChevronDown, ChevronUp, HelpCircle, CheckCircle2 } from 'lucide-react';
import { useCreateTestMutation } from '@/store/api/testsApi';
import toast from 'react-hot-toast';

interface MCQOption { label: 'A' | 'B' | 'C' | 'D'; text: string; }
interface Question {
  questionText: string;
  options: MCQOption[];
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  marks: number;
  explanation: string;
}

const emptyQuestion = (): Question => ({
  questionText: '',
  options: [
    { label: 'A', text: '' },
    { label: 'B', text: '' },
    { label: 'C', text: '' },
    { label: 'D', text: '' },
  ],
  correctAnswer: 'A',
  marks: 1,
  explanation: '',
});

export default function NewTestPage({ params }: { params: { courseId: string } }) {
  const router = useRouter();
  const [createTest, { isLoading }] = useCreateTestMutation();

  const [form, setForm] = useState({
    title: '',
    instructions: '',
    passMark: 60,
    timeLimitMinutes: '' as number | '',
    maxAttempts: 0,
    shuffleQuestions: false,
  });
  const [questions, setQuestions] = useState<Question[]>([emptyQuestion()]);
  const [expanded, setExpanded] = useState<number[]>([0]);

  const toggleExpand = (i: number) => setExpanded((prev) =>
    prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
  );

  const updateQuestion = (i: number, field: keyof Question, val: unknown) => {
    const qs = [...questions];
    (qs[i] as any)[field] = val;
    setQuestions(qs);
  };

  const updateOption = (qi: number, optIdx: number, text: string) => {
    const qs = [...questions];
    qs[qi].options[optIdx].text = text;
    setQuestions(qs);
  };

  const removeQuestion = (i: number) => {
    if (questions.length <= 1) { toast.error('At least one question required'); return; }
    setQuestions(questions.filter((_, idx) => idx !== i));
    setExpanded(expanded.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Validate all questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) { toast.error(`Q${i + 1}: Question text is required`); return; }
      if (q.options.some((o) => !o.text.trim())) { toast.error(`Q${i + 1}: All 4 options are required`); return; }
    }

    try {
      await createTest({
        courseId: params.courseId,
        title: form.title,
        instructions: form.instructions || undefined,
        questions,
        passMark: form.passMark,
        timeLimitMinutes: form.timeLimitMinutes || undefined,
        maxAttempts: form.maxAttempts,
        shuffleQuestions: form.shuffleQuestions,
      } as unknown as Parameters<typeof createTest>[0]).unwrap();
      toast.success('Test created!');
      router.push(`/dashboard/courses/${params.courseId}/edit`);
    } catch {
      toast.error('Failed to create test');
    }
  };

  const totalMarks = questions.reduce((s, q) => s + q.marks, 0);

  return (
    <div className="page-container max-w-4xl animate-fade-in">
      <div className="mb-6">
        <h1 className="section-title flex items-center gap-3">
          <HelpCircle size={24} className="text-purple-400" /> Create MCQ Test
        </h1>
        <p className="section-subtitle">Build a test with predefined correct answers — results are auto-graded</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Test Settings */}
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-bold text-white border-b border-white/5 pb-3">Test Settings</h2>
          <div>
            <label className="label">Test Title *</label>
            <input className="input" placeholder="e.g. Chapter 3 — Laws of Motion" required
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="label">Instructions (optional)</label>
            <textarea className="input resize-none h-20" placeholder="Instructions for students..."
              value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="label">Pass Mark (%)</label>
              <input className="input" type="number" min="1" max="100"
                value={form.passMark} onChange={(e) => setForm({ ...form, passMark: parseInt(e.target.value) })} />
            </div>
            <div>
              <label className="label">Time Limit (min)</label>
              <input className="input" type="number" min="1" placeholder="No limit"
                value={form.timeLimitMinutes}
                onChange={(e) => setForm({ ...form, timeLimitMinutes: e.target.value ? parseInt(e.target.value) : '' })} />
            </div>
            <div>
              <label className="label">Max Attempts</label>
              <input className="input" type="number" min="0" placeholder="0 = unlimited"
                value={form.maxAttempts} onChange={(e) => setForm({ ...form, maxAttempts: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.shuffleQuestions}
                  onChange={(e) => setForm({ ...form, shuffleQuestions: e.target.checked })}
                  className="w-4 h-4 rounded accent-indigo-600" />
                <span className="text-sm text-gray-300">Shuffle questions</span>
              </label>
            </div>
          </div>
          <div className="flex gap-4 text-sm">
            <span className="text-gray-400">{questions.length} questions</span>
            <span className="text-indigo-300 font-semibold">{totalMarks} total marks</span>
            <span className="text-emerald-300">Pass at {form.passMark}% ({Math.ceil(totalMarks * form.passMark / 100)} marks)</span>
          </div>
        </div>

        {/* Questions */}
        {questions.map((q, qi) => (
          <div key={qi} className="card overflow-hidden">
            {/* Question header */}
            <div
              className="flex items-center gap-3 p-4 cursor-pointer hover:bg-white/5 transition-colors"
              onClick={() => toggleExpand(qi)}
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold shrink-0
                             ${q.questionText ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-400'}`}>
                {qi + 1}
              </div>
              <p className="flex-1 text-sm font-medium text-white truncate">
                {q.questionText || `Question ${qi + 1} — click to edit`}
              </p>
              <div className="flex items-center gap-2">
                {q.questionText && q.options.every((o) => o.text) && (
                  <CheckCircle2 size={14} className="text-emerald-400" />
                )}
                <span className="badge badge-indigo">{q.marks} mark{q.marks !== 1 ? 's' : ''}</span>
                <button type="button" onClick={(e) => { e.stopPropagation(); removeQuestion(qi); }}
                  className="p-1 text-gray-500 hover:text-red-400 transition-colors">
                  <Trash2 size={14} />
                </button>
                {expanded.includes(qi) ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
              </div>
            </div>

            {/* Question body */}
            {expanded.includes(qi) && (
              <div className="p-4 border-t border-white/5 space-y-4">
                <div>
                  <label className="label">Question Text *</label>
                  <textarea className="input resize-none h-20" placeholder="Enter your question here..."
                    value={q.questionText} onChange={(e) => updateQuestion(qi, 'questionText', e.target.value)} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {q.options.map((opt, oi) => (
                    <div key={opt.label}>
                      <label className="label flex items-center gap-2">
                        <span className={`w-5 h-5 rounded flex items-center justify-center text-xs font-bold
                                        ${q.correctAnswer === opt.label ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-400'}`}>
                          {opt.label}
                        </span>
                        Option {opt.label}
                        {q.correctAnswer === opt.label && <span className="text-emerald-400 text-xs">(Correct)</span>}
                      </label>
                      <input className="input" placeholder={`Option ${opt.label} text`}
                        value={opt.text} onChange={(e) => updateOption(qi, oi, e.target.value)} />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Correct Answer *</label>
                    <select className="input" value={q.correctAnswer}
                      onChange={(e) => updateQuestion(qi, 'correctAnswer', e.target.value as 'A' | 'B' | 'C' | 'D')}>
                      {(['A', 'B', 'C', 'D'] as const).map((l) => (
                        <option key={l} value={l}>{l} — {q.options.find((o) => o.label === l)?.text || `Option ${l}`}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Marks</label>
                    <input className="input" type="number" min="1" max="10" value={q.marks}
                      onChange={(e) => updateQuestion(qi, 'marks', parseInt(e.target.value) || 1)} />
                  </div>
                </div>

                <div>
                  <label className="label">Explanation (shown after submission)</label>
                  <input className="input" placeholder="Why is this answer correct? (optional)"
                    value={q.explanation} onChange={(e) => updateQuestion(qi, 'explanation', e.target.value)} />
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Add Question */}
        <button type="button" onClick={() => { setQuestions([...questions, emptyQuestion()]); setExpanded([...expanded, questions.length]); }}
          className="w-full btn btn-secondary py-3 border-dashed border-white/20">
          <Plus size={18} /> Add Question
        </button>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.back()} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg">
            {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle2 size={18} />}
            {isLoading ? 'Creating Test...' : 'Create Test'}
          </button>
        </div>
      </form>
    </div>
  );
}
