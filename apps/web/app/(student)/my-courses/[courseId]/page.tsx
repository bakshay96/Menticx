'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import VideoPlayer from '@/components/VideoPlayer';
import MCQTest from '@/components/MCQTest';
import { CheckCircle2, Lock, PlayCircle, FileText, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import { useSubmitTestMutation } from '@/store/api/testsApi';
import toast from 'react-hot-toast';

export default function CoursePlayerPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params?.courseId ?? '';
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  const [course, setCourse] = useState<{
    _id: string; title: string;
    subjects: { _id: string; title: string; duration?: number; isFree: boolean; videoStatus: string }[];
    tests: { _id: string; title: string; questions: unknown[] }[];
  } | null>(null);
  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);
  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [test, setTest] = useState<any | null>(null);
  const [testResult, setTestResult] = useState<any | null>(null);
  const [submitTest, { isLoading: submitting }] = useSubmitTestMutation();
  const [showQueryForm, setShowQueryForm] = useState(false);
  const [queryForm, setQueryForm] = useState({ title: '', message: '' });

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    fetchCourse();
  }, [courseId, isAuthenticated]);

  const fetchCourse = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/courses/${courseId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}` },
      });
      const data = await res.json();
      if (data.success) {
        setCourse(data.data);
        // Auto-select first subject
        if (data.data.subjects?.length > 0) setActiveSubjectId(data.data.subjects[0]._id);
      }
    } catch { toast.error('Failed to load course'); }
  };

  const loadVideo = async (subjectId: string) => {
    setActiveSubjectId(subjectId);
    setActiveTestId(null);
    setTest(null);
    setTestResult(null);
    setStreamUrl(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/videos/${subjectId}/stream`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}` },
      });
      const data = await res.json();
      if (data.success) setStreamUrl(data.data.streamUrl);
      else toast.error(data.error || 'Video not available');
    } catch { toast.error('Failed to load video'); }
  };

  const loadTest = async (testId: string) => {
    setActiveTestId(testId);
    setActiveSubjectId(null);
    setStreamUrl(null);
    setTestResult(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tests/${testId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}` },
      });
      const data = await res.json();
      if (data.success) setTest(data.data);
      else toast.error(data.error || 'Test not available');
    } catch { toast.error('Failed to load test'); }
  };

  const handleTestSubmit = async (answers: unknown[], timeTakenSeconds: number) => {
    if (!activeTestId) return;
    try {
      const result = await submitTest({ testId: activeTestId, answers, timeTakenSeconds }).unwrap();
      setTestResult((result as { data: unknown }).data);
      setTest(null);
    } catch (err: unknown) {
      toast.error((err as { data?: { error?: string } }).data?.error || 'Failed to submit test');
    }
  };

  const handleProgressUpdate = async (watchedSeconds: number, totalSeconds: number) => {
    if (!activeSubjectId || !courseId) return;
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/progress`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
        body: JSON.stringify({ subjectId: activeSubjectId, courseId, watchedSeconds, totalSeconds }),
      });
    } catch { /* silent */ }
  };

  const handleQuerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/queries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
        body: JSON.stringify({ ...queryForm, courseId, subjectId: activeSubjectId }),
      });
      const data = await res.json();
      if (data.success) { toast.success('Query submitted!'); setQueryForm({ title: '', message: '' }); setShowQueryForm(false); }
      else toast.error(data.error);
    } catch { toast.error('Failed to submit query'); }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col lg:flex-row">
      {/* ── Sidebar — Curriculum ─────────────────────────── */}
      <aside className="w-full lg:w-80 bg-gray-900 border-r border-white/5 lg:h-screen lg:overflow-y-auto lg:sticky lg:top-0 order-2 lg:order-1">
        <div className="p-4 border-b border-white/5">
          <h2 className="font-bold text-white text-sm">Course Content</h2>
          {course && <p className="text-xs text-gray-400 mt-0.5">{course.subjects.length} lessons</p>}
        </div>

        <div className="p-2">
          {/* Subjects */}
          <p className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Lessons</p>
          {course?.subjects.map((s, i) => (
            <button key={s._id} onClick={() => loadVideo(s._id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm mb-1 transition-all
                         ${activeSubjectId === s._id ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/20' : 'text-gray-300 hover:bg-white/5'}`}>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold
                             ${activeSubjectId === s._id ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-500'}`}>
                {s.videoStatus === 'ready' ? <PlayCircle size={14} /> : i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium">{s.title}</p>
                {s.duration && <p className="text-xs text-gray-500">{Math.round(s.duration / 60)} min</p>}
              </div>
              {s.isFree && <span className="badge badge-emerald shrink-0">Free</span>}
            </button>
          ))}

          {/* Tests */}
          {course?.tests && course.tests.length > 0 && (
            <>
              <p className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-3">Tests</p>
              {course.tests.map((t) => (
                <button key={t._id} onClick={() => loadTest(t._id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm mb-1 transition-all
                             ${activeTestId === t._id ? 'bg-purple-600/20 text-purple-200 border border-purple-500/20' : 'text-gray-300 hover:bg-white/5'}`}>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0
                                 ${activeTestId === t._id ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-500'}`}>
                    <FileText size={14} />
                  </div>
                  <span className="flex-1 truncate font-medium">{t.title}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </aside>

      {/* ── Main area ───────────────────────────────────── */}
      <main className="flex-1 order-1 lg:order-2 overflow-y-auto">
        {/* Video player */}
        {streamUrl && (
          <div className="bg-black">
            <VideoPlayer
              streamUrl={streamUrl}
              title={course?.subjects.find((s) => s._id === activeSubjectId)?.title}
              onProgressUpdate={handleProgressUpdate}
            />
          </div>
        )}

        {/* MCQ test */}
        {!!test && !testResult && (
          <div className="p-6">
            <MCQTest
              test={test as Parameters<typeof MCQTest>[0]['test']}
              onSubmit={handleTestSubmit}
              isSubmitting={submitting}
            />
          </div>
        )}

        {/* Test Result */}
        {testResult && (
          <div className="p-6 max-w-2xl mx-auto animate-slide-up">
            <div className="card p-8 text-center">
              {(testResult as { isPassed: boolean }).isPassed ? (
                <CheckCircle2 size={64} className="text-emerald-400 mx-auto mb-4" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-red-500/20 border-4 border-red-500/30 flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">✗</span>
                </div>
              )}
              <h2 className="text-3xl font-bold text-white mb-2">
                {(testResult as { isPassed: boolean }).isPassed ? '🎉 Congratulations!' : 'Keep Practicing!'}
              </h2>
              <p className="text-gray-400 mb-6">Test submitted successfully</p>

              <div className="grid grid-cols-3 gap-4 mb-6">
                {[
                  { label: 'Score', value: `${(testResult as { score: number }).score}/${(testResult as { totalMarks: number }).totalMarks}` },
                  { label: 'Percentage', value: `${(testResult as { percentage: number }).percentage}%` },
                  { label: 'Status', value: (testResult as { isPassed: boolean }).isPassed ? 'Passed ✓' : 'Failed ✗' },
                ].map(({ label, value }) => (
                  <div key={label} className={`p-4 rounded-xl ${(testResult as { isPassed: boolean }).isPassed ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                    <p className="text-2xl font-bold text-white">{value}</p>
                    <p className="text-xs text-gray-400 mt-1">{label}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 justify-center">
                <button onClick={() => { setTestResult(null); setActiveTestId(null); }}
                  className="btn btn-secondary">Back to Course</button>
                <button onClick={() => loadTest(activeTestId!)} className="btn btn-primary">Try Again</button>
              </div>
            </div>
          </div>
        )}

        {/* Welcome screen */}
        {!streamUrl && !test && !testResult && (
          <div className="flex items-center justify-center min-h-[50vh] p-8">
            <div className="text-center">
              <PlayCircle size={64} className="text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">{course?.title}</h3>
              <p className="text-gray-400">Select a lesson from the sidebar to start learning</p>
            </div>
          </div>
        )}

        {/* ── Submit Query section ─────────────────────── */}
        {activeSubjectId && (
          <div className="p-6 border-t border-white/5">
            <button onClick={() => setShowQueryForm(!showQueryForm)}
              className="flex items-center gap-2 text-sm font-medium text-gray-400 hover:text-indigo-300 transition-colors">
              <Send size={16} />
              Have a doubt? Submit a query
              {showQueryForm ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showQueryForm && (
              <form onSubmit={handleQuerySubmit} className="mt-4 card p-4 space-y-3 animate-slide-up">
                <input className="input" placeholder="Query title" value={queryForm.title}
                  onChange={(e) => setQueryForm({ ...queryForm, title: e.target.value })} required />
                <textarea className="input min-h-[100px] resize-none" placeholder="Describe your doubt in detail..."
                  value={queryForm.message} onChange={(e) => setQueryForm({ ...queryForm, message: e.target.value })} required />
                <div className="flex gap-2 justify-end">
                  <button type="button" onClick={() => setShowQueryForm(false)} className="btn btn-secondary btn-sm">Cancel</button>
                  <button type="submit" className="btn btn-primary btn-sm"><Send size={14} /> Submit Query</button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
