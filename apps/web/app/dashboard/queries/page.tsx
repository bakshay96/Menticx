'use client';

import { useState } from 'react';
import { MessageSquare, Send, CheckCircle, Clock, AlertCircle, FileText } from 'lucide-react';
import { useGetQueriesQuery, useReplyQueryMutation, useResolveQueryMutation, useSendResultMutation } from '@/store/api/queriesApi';
import toast from 'react-hot-toast';

type QueryStatus = 'open' | 'in_progress' | 'resolved';

const statusConfig = {
  open: { label: 'Open', icon: AlertCircle, class: 'badge-red' },
  in_progress: { label: 'In Progress', icon: Clock, class: 'badge-amber' },
  resolved: { label: 'Resolved', icon: CheckCircle, class: 'badge-emerald' },
};

export default function TeacherQueriesPage() {
  const { data, isLoading, refetch } = useGetQueriesQuery({});
  const [reply] = useReplyQueryMutation();
  const [resolve] = useResolveQueryMutation();
  const [sendResult] = useSendResultMutation();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [filter, setFilter] = useState<QueryStatus | 'all'>('all');

  const queries = (data?.data ?? []) as {
    _id: string; title: string; message: string; status: QueryStatus;
    studentId: { name: string; email: string };
    courseId: { title: string };
    replies: { _id: string; message: string; senderRole: string; createdAt: string; attachmentUrl?: string }[];
    linkedTestAttemptId?: string;
    createdAt: string;
  }[];

  const filtered = filter === 'all' ? queries : queries.filter((q) => q.status === filter);
  const selected = queries.find((q) => q._id === selectedId);

  const handleReply = async () => {
    if (!selectedId || !replyText.trim()) return;
    try {
      await reply({ id: selectedId, message: replyText }).unwrap();
      setReplyText('');
      toast.success('Reply sent');
      refetch();
    } catch {
      toast.error('Failed to send reply');
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await resolve(id).unwrap();
      toast.success('Query resolved');
      refetch();
    } catch {
      toast.error('Failed to resolve query');
    }
  };

  const handleSendResult = async (attemptId: string) => {
    try {
      const result = await sendResult(attemptId).unwrap() as { data: { pdfUrl: string } };
      toast.success('Result PDF sent to student!');
    } catch {
      toast.error('Failed to send result');
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="mb-6">
        <h1 className="section-title flex items-center gap-3">
          <MessageSquare size={24} className="text-indigo-400" /> Student Queries
        </h1>
        <p className="section-subtitle">Manage and respond to student doubts</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {(['all', 'open', 'in_progress', 'resolved'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all capitalize
                       ${filter === f ? 'bg-indigo-600 text-white' : 'bg-white/5 text-gray-400 hover:text-white'}`}>
            {f === 'in_progress' ? 'In Progress' : f.charAt(0).toUpperCase() + f.slice(1)}
            {f !== 'all' && (
              <span className="ml-2 text-xs opacity-70">
                ({queries.filter((q) => q.status === f).length})
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-280px)]">
        {/* ── Query List ──────────────────────────────── */}
        <div className="card overflow-y-auto">
          {isLoading && (
            <div className="p-4 space-y-3">
              {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
            </div>
          )}
          {!isLoading && filtered.length === 0 && (
            <div className="p-12 text-center">
              <MessageSquare size={48} className="text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">No queries found</p>
            </div>
          )}
          {filtered.map((q) => {
            const { label, icon: StatusIcon, class: cls } = statusConfig[q.status];
            return (
              <div key={q._id} onClick={() => setSelectedId(q._id)}
                className={`p-4 border-b border-white/5 cursor-pointer hover:bg-white/5 transition-colors
                           ${selectedId === q._id ? 'bg-indigo-600/10 border-l-2 border-l-indigo-500' : ''}`}>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-white font-medium text-sm line-clamp-1">{q.title}</p>
                  <span className={`badge ${cls} shrink-0`}><StatusIcon size={10} />{label}</span>
                </div>
                <p className="text-gray-400 text-xs line-clamp-2 mb-2">{q.message}</p>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{q.studentId?.name}</span>
                  <span>{q.courseId?.title}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Query Detail ────────────────────────────── */}
        <div className="card flex flex-col overflow-hidden">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div>
                <MessageSquare size={48} className="text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400">Select a query to view and reply</p>
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="p-4 border-b border-white/5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-white mb-1">{selected.title}</h3>
                    <div className="flex gap-3 text-xs text-gray-400">
                      <span>From: <strong className="text-gray-300">{selected.studentId?.name}</strong></span>
                      <span>Course: <strong className="text-gray-300">{selected.courseId?.title}</strong></span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {selected.linkedTestAttemptId && (
                      <button onClick={() => handleSendResult(selected.linkedTestAttemptId!)}
                        className="btn btn-secondary btn-sm"><FileText size={14} /> Send Result</button>
                    )}
                    {selected.status !== 'resolved' && (
                      <button onClick={() => handleResolve(selected._id)} className="btn btn-success btn-sm">
                        <CheckCircle size={14} /> Resolve
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Messages thread */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {/* Original query */}
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold text-gray-300 shrink-0">
                    {selected.studentId?.name?.[0]}
                  </div>
                  <div className="flex-1">
                    <div className="bg-gray-800 rounded-2xl rounded-tl-sm p-3">
                      <p className="text-sm text-gray-200">{selected.message}</p>
                    </div>
                    <p className="text-xs text-gray-600 mt-1 ml-1">{new Date(selected.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                {/* Replies */}
                {selected.replies.map((r) => (
                  <div key={r._id} className={`flex gap-3 ${r.senderRole === 'academy_owner' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0
                                   ${r.senderRole === 'academy_owner' ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-300'}`}>
                      {r.senderRole === 'academy_owner' ? 'T' : selected.studentId?.name?.[0]}
                    </div>
                    <div className={`flex-1 ${r.senderRole === 'academy_owner' ? 'items-end' : ''}`}>
                      <div className={`inline-block rounded-2xl p-3 max-w-[85%]
                                      ${r.senderRole === 'academy_owner'
                                        ? 'bg-indigo-600/30 border border-indigo-500/20 rounded-tr-sm'
                                        : 'bg-gray-800 rounded-tl-sm'}`}>
                        <p className="text-sm text-gray-200">{r.message}</p>
                        {r.attachmentUrl && (
                          <a href={r.attachmentUrl} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 mt-2 text-xs text-indigo-400 hover:text-indigo-300">
                            <FileText size={12} /> View attached PDF
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 mt-1 ml-1">{new Date(r.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Reply input */}
              {selected.status !== 'resolved' && (
                <div className="p-4 border-t border-white/5">
                  <div className="flex gap-2">
                    <textarea
                      className="input flex-1 resize-none min-h-[80px]"
                      placeholder="Type your reply..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); handleReply(); }
                      }}
                    />
                    <button onClick={handleReply} disabled={!replyText.trim()} className="btn btn-primary self-end">
                      <Send size={16} />
                    </button>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">Ctrl+Enter to send</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
