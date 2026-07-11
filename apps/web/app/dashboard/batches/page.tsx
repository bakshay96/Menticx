'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Layers, Eye, EyeOff, Trash2, Edit, BookOpen, Users, IndianRupee, X, Calendar, Award, CheckCircle, Video } from 'lucide-react';
import { useGetBatchesQuery, usePublishBatchMutation, useDeleteBatchMutation } from '@/store/api/batchesApi';
import toast from 'react-hot-toast';

export default function BatchesPage() {
  const { data, isLoading, refetch } = useGetBatchesQuery({ mine: true });
  const [publishBatch] = usePublishBatchMutation();
  const [deleteBatch] = useDeleteBatchMutation();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedBatch, setSelectedBatch] = useState<any | null>(null);

  const batches = (data?.data as { items: unknown[] })?.items ?? [];

  const handlePublish = async (id: string, current: boolean) => {
    try {
      await publishBatch({ id, isPublished: !current }).unwrap();
      toast.success(!current ? 'Batch published!' : 'Batch unpublished');
      refetch();
    } catch {
      toast.error('Failed to update batch status');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this batch? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      await deleteBatch(id).unwrap();
      toast.success('Batch deleted');
      refetch();
    } catch {
      toast.error('Failed to delete batch');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title flex items-center gap-3">
            <Layers size={24} className="text-purple-400" /> Batches
          </h1>
          <p className="section-subtitle">Group multiple courses into one purchasable batch (e.g. RRB Foundation Batch)</p>
        </div>
        <Link href="/dashboard/batches/new" className="btn btn-primary">
          <Plus size={18} /> New Batch
        </Link>
      </div>

      {/* Info card */}
      <div className="card p-4 mb-6 flex items-start gap-3 bg-purple-500/10 border-purple-500/20">
        <Layers size={18} className="text-purple-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-purple-300">What is a Batch?</p>
          <p className="text-xs text-purple-400/80 mt-1">
            A batch (e.g. &ldquo;RRB Foundation Batch&rdquo;) lets you merge multiple courses — Physics, Math, Science — into one
            purchasable bundle. Students buy the batch and get access to all included courses.
            You can set per-course expiry dates and choose which courses to include. Click any batch to view its full details.
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-4 flex gap-4">
              <div className="skeleton w-24 h-16 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-1/2 rounded" />
                <div className="skeleton h-3 w-3/4 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && batches.length === 0 && (
        <div className="card p-16 text-center">
          <Layers size={64} className="text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No batches yet</h3>
          <p className="text-gray-400 mb-6">Create your first batch to bundle courses together</p>
          <Link href="/dashboard/batches/new" className="btn btn-primary mx-auto">
            <Plus size={16} /> Create Batch
          </Link>
        </div>
      )}

      {!isLoading && batches.length > 0 && (
        <div className="space-y-3">
          {batches.map((batch: any) => (
            <div
              key={batch._id}
              onClick={() => setSelectedBatch(batch)}
              className="card p-4 flex items-center gap-4 hover:border-indigo-500/30 hover:bg-white/5 transition-all group cursor-pointer relative"
            >
              {/* Thumbnail */}
              <div className="w-24 h-16 rounded-xl bg-gradient-to-br from-purple-900 to-indigo-900 shrink-0 flex items-center justify-center">
                <Layers size={28} className="text-purple-400" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-white truncate">{batch.title}</h3>
                  <span className={`badge shrink-0 ${batch.isPublished ? 'badge-emerald' : 'badge-amber'}`}>
                    {batch.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                {batch.description && (
                  <p className="text-gray-400 text-sm truncate mb-1">{batch.description}</p>
                )}
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <BookOpen size={12} /> {batch.courses?.length ?? 0} courses
                  </span>
                  <span className="flex items-center gap-1">
                    <Users size={12} /> {batch.enrollmentCount} enrolled
                  </span>
                  <span className="flex items-center gap-1 font-medium text-white">
                    <IndianRupee size={12} />
                    {batch.price === 0 ? 'Free' : `₹${(batch.price / 100).toLocaleString('en-IN')}`}
                  </span>
                </div>
                {batch.courses?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {batch.courses.slice(0, 4).map((c: any) => (
                      <span key={c.courseId._id} className="text-xs px-2 py-0.5 bg-white/5 rounded-lg text-gray-400">
                        {c.courseId.title}
                      </span>
                    ))}
                    {batch.courses.length > 4 && (
                      <span className="text-xs px-2 py-0.5 bg-white/5 rounded-lg text-gray-500">
                        +{batch.courses.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                <Link href={`/dashboard/batches/${batch._id}/edit`}
                  className="p-2 text-gray-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors">
                  <Edit size={16} />
                </Link>
                <button onClick={() => handlePublish(batch._id, batch.isPublished)}
                  className="p-2 text-gray-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                  title={batch.isPublished ? 'Unpublish' : 'Publish'}>
                  {batch.isPublished ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button onClick={() => handleDelete(batch._id)} disabled={deletingId === batch._id}
                  className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                  {deletingId === batch._id
                    ? <div className="w-4 h-4 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                    : <Trash2 size={16} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Premium Batch Detail View Modal ────────────────────── */}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-scale-up">
            {/* Modal Header */}
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                  <Layers size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">{selectedBatch.title}</h2>
                  <span className={`badge text-xs mt-1 ${selectedBatch.isPublished ? 'badge-emerald' : 'badge-amber'}`}>
                    {selectedBatch.isPublished ? 'Published Batch' : 'Draft Batch'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedBatch(null)}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-gray-300">
              {/* Description */}
              {selectedBatch.description && (
                <div className="space-y-1.5">
                  <h3 className="font-bold text-white uppercase text-[10px] tracking-wider text-gray-400">Description</h3>
                  <p className="leading-relaxed bg-white/5 p-4 rounded-xl border border-white/5">{selectedBatch.description}</p>
                </div>
              )}

              {/* Pricing and Enrollments stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Pricing Model</p>
                  <p className="text-xl font-extrabold text-white mt-1">
                    {selectedBatch.price === 0 ? 'Free' : `₹${(selectedBatch.price / 100).toLocaleString('en-IN')}`}
                  </p>
                  {selectedBatch.discountPrice > 0 && (
                    <p className="text-xs text-emerald-400 mt-0.5">Discount Offer: ₹{(selectedBatch.discountPrice / 100).toLocaleString('en-IN')}</p>
                  )}
                </div>

                <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Total Enrollments</p>
                  <p className="text-xl font-extrabold text-white mt-1 flex items-center gap-1.5">
                    <Users size={16} className="text-purple-400" />
                    {selectedBatch.enrollmentCount} Students
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">All-time completions</p>
                </div>

                <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Bundled Subjects</p>
                  <p className="text-xl font-extrabold text-white mt-1 flex items-center gap-1.5">
                    <BookOpen size={16} className="text-indigo-400" />
                    {selectedBatch.courses?.length ?? 0} Courses
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">Assigned Faculty allocated</p>
                </div>
              </div>

              {/* Discount Offer Validity Details */}
              {selectedBatch.discountPrice > 0 && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-3">
                  <Calendar size={18} className="text-emerald-400" />
                  <div>
                    <p className="font-semibold text-emerald-300 text-xs">Active Discount Validity Window</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {selectedBatch.discountStartDate ? new Date(selectedBatch.discountStartDate).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'Anytime'}
                      {' '} to {' '}
                      {selectedBatch.discountEndDate ? new Date(selectedBatch.discountEndDate).toLocaleDateString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Unlimited'}
                    </p>
                  </div>
                </div>
              )}

              {/* Syllabus, chapters & teachers checklist */}
              <div className="space-y-3">
                <h3 className="font-bold text-white uppercase text-[10px] tracking-wider text-gray-400">Bundled Courses &amp; Chapter Status</h3>
                <div className="space-y-4">
                  {selectedBatch.courses?.map((c: any, i: number) => {
                    const course = c.courseId;
                    const chapters = course?.subjectIds ?? [];
                    const completedLectures = chapters.filter((ch: any) => ch.videoStatus === 'ready').length;

                    return (
                      <div key={course?._id || i} className="bg-white/5 border border-white/5 rounded-xl p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2">
                          <div>
                            <h4 className="font-bold text-white text-sm flex items-center gap-2">
                              <span className="w-5 h-5 rounded bg-indigo-500/20 flex items-center justify-center text-[10px] text-indigo-300 font-bold shrink-0">{i + 1}</span>
                              {course?.title || 'Course Details Missing'}
                            </h4>
                            <p className="text-xs text-gray-500 mt-0.5 capitalize">Level: {course?.level || 'Beginner'}</p>
                          </div>
                          {course?.teacherId && (
                            <div className="flex items-center gap-2 bg-gray-800 px-3 py-1 rounded-full border border-white/5 self-start sm:self-auto">
                              <div className="w-4 h-4 rounded-full bg-indigo-600/30 flex items-center justify-center text-[9px] font-bold text-indigo-300">
                                {course.teacherId.name?.[0]?.toUpperCase() || '👨'}
                              </div>
                              <span className="text-[10px] font-semibold text-gray-300">
                                {course.teacherId.name} ({course.teacherId.designation || 'Faculty'})
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Chapters / Syllabus */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-gray-400">
                            <span className="font-bold">Syllabus Chapters ({chapters.length})</span>
                            <span className="text-[10px] font-semibold text-indigo-400 flex items-center gap-1">
                              <CheckCircle size={10} /> {completedLectures} / {chapters.length} Lectures Ready
                            </span>
                          </div>

                          {chapters.length === 0 ? (
                            <p className="text-xs text-gray-500 italic pl-6 py-1">No subjects or chapters added to this course yet.</p>
                          ) : (
                            <div className="space-y-1.5 pl-6">
                              {chapters.map((ch: any, idx: number) => (
                                <div key={ch._id || idx} className="flex items-center justify-between text-xs py-1 hover:text-white transition-colors">
                                  <span className="truncate pr-4 text-gray-400">{idx + 1}. {ch.title}</span>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {ch.duration && <span className="text-[10px] text-gray-600">{Math.round(ch.duration / 60)} mins</span>}
                                    <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-extrabold ${ch.videoStatus === 'ready' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                                      {ch.videoStatus || 'processing'}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-white/5 bg-gray-950 flex justify-end">
              <button
                onClick={() => setSelectedBatch(null)}
                className="btn btn-secondary btn-sm"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
