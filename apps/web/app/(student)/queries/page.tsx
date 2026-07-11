'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare, Plus, CheckCircle, Clock, Send, Sparkles, RefreshCw } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import { useGetMyCoursesQuery } from '@/store/api/coursesApi';
import toast from 'react-hot-toast';

interface QueryReply {
  _id: string;
  userId: { name: string; role: string };
  message: string;
  createdAt: string;
}

interface StudentQuery {
  _id: string;
  title: string;
  description: string;
  courseId: { title: string };
  status: 'open' | 'resolved';
  replies: QueryReply[];
  createdAt: string;
}

export default function StudentQueriesPage() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const { data: coursesData } = useGetMyCoursesQuery();

  const enrolledCourses = (coursesData?.data ?? []) as any[];

  const [queries, setQueries] = useState<StudentQuery[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [showNewForm, setShowNewForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courseId, setCourseId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reply states
  const [activeReplyQueryId, setActiveReplyQueryId] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [replying, setReplying] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchQueries();
  }, [isAuthenticated]);

  const fetchQueries = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/queries`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        setQueries(data.data || []);
      } else {
        toast.error(data.error || 'Failed to load queries');
      }
    } catch {
      toast.error('Network error loading queries');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) {
      toast.error('Please select a course');
      return;
    }
    if (!title.trim() || !description.trim()) {
      toast.error('Please fill all fields');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/queries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
        body: JSON.stringify({ courseId, title: title.trim(), description: description.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Query raised successfully! 🚀');
        setTitle('');
        setDescription('');
        setCourseId('');
        setShowNewForm(false);
        fetchQueries();
      } else {
        toast.error(data.error || 'Failed to submit query');
      }
    } catch {
      toast.error('Network error submitting query');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (queryId: string) => {
    if (!replyMessage.trim()) return;
    setReplying(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/queries/${queryId}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
        body: JSON.stringify({ message: replyMessage.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Reply sent!');
        setReplyMessage('');
        fetchQueries();
      } else {
        toast.error(data.error || 'Failed to send reply');
      }
    } catch {
      toast.error('Network error sending reply');
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title flex items-center gap-3">
            <MessageSquare size={24} className="text-indigo-400" /> My Queries &amp; Doubts
          </h1>
          <p className="section-subtitle">Raise questions to your subject teachers and track resolutions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchQueries}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all border border-white/5"
            title="Refresh queries"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => setShowNewForm(!showNewForm)}
            className="btn btn-primary btn-sm flex items-center gap-1.5"
          >
            <Plus size={14} /> Ask a Doubt
          </button>
        </div>
      </div>

      {/* Raised doubts query submission form */}
      {showNewForm && (
        <div className="card p-6 mb-8 max-w-2xl border-indigo-500/20 bg-indigo-950/5">
          <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
            <Sparkles size={16} className="text-indigo-400" /> New Doubt Query Form
          </h2>
          <form onSubmit={handleCreateQuery} className="space-y-4">
            <div>
              <label className="label">Select Subject/Course *</label>
              <select
                className="input"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
              >
                <option value="">— Select Enrolled Course —</option>
                {enrolledCourses.map((e: any) => (
                  <option key={e.course._id} value={e.course._id}>
                    {e.course.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Topic/Query Title *</label>
              <input
                className="input"
                placeholder="e.g. Chapter 2 laws of motion doubt"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">Detailed Explanation *</label>
              <textarea
                className="input min-h-[100px] resize-y"
                placeholder="Explain what exactly you need help with. Include equation steps or question details."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary btn-sm flex items-center gap-1.5"
              >
                {submitting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  'Raise Doubt'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading && (
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => <div key={i} className="skeleton h-24 rounded-xl" />)}
        </div>
      )}

      {!loading && queries.length === 0 && (
        <div className="card p-16 text-center border-white/5">
          <MessageSquare size={64} className="text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No doubts raised</h3>
          <p className="text-gray-400 mb-6">If you have any questions regarding your studies, raise them here!</p>
          <button
            onClick={() => setShowNewForm(true)}
            className="btn btn-primary btn-sm mx-auto flex items-center gap-1.5"
          >
            <Plus size={14} /> Ask First Doubt
          </button>
        </div>
      )}

      {!loading && queries.length > 0 && (
        <div className="space-y-6">
          {queries.map((query) => {
            const isResolved = query.status === 'resolved';
            return (
              <div key={query._id} className="card p-6 space-y-4">
                {/* Query Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                  <div>
                    <span className="badge badge-indigo text-[10px] tracking-wider uppercase font-extrabold">
                      {query.courseId?.title}
                    </span>
                    <h3 className="text-base font-bold text-white mt-1.5">{query.title}</h3>
                  </div>

                  <span className={`badge text-xs self-start sm:self-auto
                                   ${isResolved
                                     ? 'badge-emerald'
                                     : 'badge-amber animate-pulse'}`}>
                    {isResolved ? <CheckCircle size={10} /> : <Clock size={10} />}
                    {query.status}
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs text-gray-300 bg-white/5 p-4 rounded-xl border border-white/5 whitespace-pre-line leading-relaxed">
                  {query.description}
                </p>

                {/* Replies checklist */}
                <div className="space-y-3 pt-2">
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Discussion thread ({query.replies?.length ?? 0})</p>
                  
                  {query.replies?.length > 0 && (
                    <div className="space-y-3 pl-4 border-l border-white/5">
                      {query.replies.map((reply) => {
                        const isTeacher = reply.userId?.role === 'academy_owner' || reply.userId?.role === 'teacher';
                        return (
                          <div key={reply._id} className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold ${isTeacher ? 'text-indigo-400' : 'text-gray-400'}`}>
                                {reply.userId?.name} {isTeacher && '👨‍🏫'}
                              </span>
                              <span className="text-[9px] text-gray-600">
                                {new Date(reply.createdAt).toLocaleDateString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                              </span>
                            </div>
                            <p className="text-xs text-gray-300">{reply.message}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add Reply */}
                  <div className="pt-2">
                    {activeReplyQueryId === query._id ? (
                      <div className="flex gap-2">
                        <input
                          className="input flex-1 py-1.5 text-xs"
                          placeholder="Type reply message..."
                          value={replyMessage}
                          onChange={(e) => setReplyMessage(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSendReply(query._id)}
                        />
                        <button
                          onClick={() => handleSendReply(query._id)}
                          disabled={replying || !replyMessage.trim()}
                          className="btn btn-primary btn-sm py-1.5 flex items-center gap-1 shrink-0"
                        >
                          <Send size={12} /> Send
                        </button>
                        <button
                          onClick={() => setActiveReplyQueryId(null)}
                          className="btn btn-secondary btn-sm py-1.5 shrink-0 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setActiveReplyQueryId(query._id);
                          setReplyMessage('');
                        }}
                        className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 hover:underline"
                      >
                        + Add message to thread
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
