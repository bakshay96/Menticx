'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Video, Calendar, Clock, User, ExternalLink, RefreshCw } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import toast from 'react-hot-toast';

interface LiveLecture {
  _id: string;
  title: string;
  description?: string;
  courseId: { title: string };
  teacherId: { name: string; designation?: string };
  startTime: string;
  endTime: string;
  meetingLink?: string;
  status: 'upcoming' | 'live' | 'completed';
}

export default function StudentLiveLecturesPage() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  const [lectures, setLectures] = useState<LiveLecture[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchLectures();
  }, [isAuthenticated]);

  const fetchLectures = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/live-lectures?upcoming=true`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        setLectures(data.data || []);
      } else {
        toast.error(data.error || 'Failed to load live lectures');
      }
    } catch {
      toast.error('Network error loading live lectures');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title flex items-center gap-3">
            <Video size={24} className="text-indigo-400" /> Live Lectures
          </h1>
          <p className="section-subtitle">Check your live classes time schedule and join active lectures</p>
        </div>
        <button
          onClick={fetchLectures}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-xl transition-all border border-white/5"
          title="Refresh schedule"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {loading && (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-6 space-y-3">
              <div className="skeleton h-5 rounded w-1/3" />
              <div className="skeleton h-4 rounded w-2/3" />
              <div className="skeleton h-4 rounded w-1/2" />
            </div>
          ))}
        </div>
      )}

      {!loading && lectures.length === 0 && (
        <div className="card p-16 text-center border-white/5">
          <Calendar size={64} className="text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No lectures scheduled</h3>
          <p className="text-gray-400">There are no upcoming or live lectures scheduled for your courses at the moment.</p>
        </div>
      )}

      {!loading && lectures.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {lectures.map((lecture) => {
            const isLive = lecture.status === 'live';
            return (
              <div
                key={lecture._id}
                className={`card p-6 border transition-all flex flex-col justify-between relative overflow-hidden
                           ${isLive
                             ? 'border-red-500/30 bg-gradient-to-br from-red-950/10 to-gray-900 shadow-lg shadow-red-500/5'
                             : 'border-white/5 bg-gray-900/50'}`}
              >
                {isLive && (
                  <span className="absolute top-4 right-4 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                )}

                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="badge badge-indigo text-[10px] tracking-wider font-extrabold uppercase truncate max-w-[150px]">
                      {lecture.courseId?.title}
                    </span>
                    <span className={`badge text-[9px] uppercase font-bold
                                     ${isLive
                                       ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                       : 'bg-indigo-500/10 text-indigo-300'}`}>
                      {lecture.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white leading-tight">{lecture.title}</h3>
                    {lecture.description && (
                      <p className="text-gray-400 text-xs mt-1.5 leading-relaxed line-clamp-2">{lecture.description}</p>
                    )}
                  </div>

                  {/* Schedule Details */}
                  <div className="space-y-2 border-t border-b border-white/5 py-3 my-1">
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Calendar size={13} className="text-indigo-400" />
                      <span>{new Date(lecture.startTime).toLocaleDateString('en-IN', { dateStyle: 'long' })}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Clock size={13} className="text-indigo-400" />
                      <span>
                        {new Date(lecture.startTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        {' - '}
                        {new Date(lecture.endTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    {lecture.teacherId && (
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <User size={13} className="text-indigo-400" />
                        <span>Faculty: <span className="text-white font-medium">{lecture.teacherId.name}</span></span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-2">
                  {isLive && lecture.meetingLink ? (
                    <a
                      href={lecture.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-danger btn-sm w-full flex items-center justify-center gap-1.5 shadow-lg shadow-red-500/20"
                    >
                      <ExternalLink size={14} /> Join Live Class Now
                    </a>
                  ) : (
                    <button
                      disabled
                      className="btn btn-secondary btn-sm w-full cursor-not-allowed opacity-60 text-xs"
                    >
                      Class is not active
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
