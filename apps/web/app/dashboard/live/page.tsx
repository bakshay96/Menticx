'use client';

import Link from 'next/link';
import { Video, Plus, Calendar, Clock, ExternalLink } from 'lucide-react';
import { useGetLiveLecturesQuery } from '@/store/api/liveLecturesApi';
import { useGetTeacherCoursesQuery } from '@/store/api/coursesApi';

export default function LiveLecturesPage() {
  const { data, isLoading } = useGetLiveLecturesQuery({});
  const { data: coursesData } = useGetTeacherCoursesQuery({});

  const lectures = (data?.data ?? []) as {
    _id: string; title: string; scheduledAt: string; durationMinutes: number;
    meetUrl: string; isPublished: boolean; courseId: { _id: string; title: string } | string;
  }[];

  const now = new Date();
  const upcoming = lectures.filter((l) => new Date(l.scheduledAt) >= now);
  const past = lectures.filter((l) => new Date(l.scheduledAt) < now);

  return (
    <div className="page-container animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title flex items-center gap-3">
            <Video size={24} className="text-cyan-400" /> Live Lectures
          </h1>
          <p className="section-subtitle">Schedule and manage live sessions for your students</p>
        </div>
        <Link href="/dashboard/live/new" className="btn btn-primary">
          <Plus size={18} /> Schedule Lecture
        </Link>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
        </div>
      )}

      {!isLoading && lectures.length === 0 && (
        <div className="card p-16 text-center">
          <Video size={64} className="text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No live lectures yet</h3>
          <p className="text-gray-400 mb-6">Schedule your first live session with students</p>
          <Link href="/dashboard/live/new" className="btn btn-primary mx-auto">
            <Plus size={16} /> Schedule Lecture
          </Link>
        </div>
      )}

      {!isLoading && upcoming.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Upcoming</h2>
          <div className="space-y-3">
            {upcoming.map((l) => (
              <LectureCard key={l._id} lecture={l} isPast={false} />
            ))}
          </div>
        </div>
      )}

      {!isLoading && past.length > 0 && (
        <div>
          <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Past Lectures</h2>
          <div className="space-y-3">
            {past.map((l) => (
              <LectureCard key={l._id} lecture={l} isPast={true} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function LectureCard({ lecture, isPast }: {
  lecture: {
    _id: string; title: string; scheduledAt: string; durationMinutes: number;
    meetUrl: string; isPublished: boolean; courseId: { _id: string; title: string } | string;
  };
  isPast: boolean;
}) {
  const courseTitle = typeof lecture.courseId === 'object' ? lecture.courseId.title : 'Unknown Course';

  return (
    <div className={`card p-4 flex items-center gap-4 hover:border-white/10 transition-all
                    ${isPast ? 'opacity-60' : ''}`}>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0
                      ${isPast ? 'bg-gray-800' : 'bg-cyan-500/20'}`}>
        <Video size={22} className={isPast ? 'text-gray-600' : 'text-cyan-400'} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate">{lecture.title}</p>
        <p className="text-xs text-gray-400 mt-0.5">{courseTitle}</p>
        <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
          <span className="flex items-center gap-1">
            <Calendar size={11} />
            {new Date(lecture.scheduledAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={11} /> {lecture.durationMinutes} min
          </span>
        </div>
      </div>
      {!isPast && (
        <a href={lecture.meetUrl} target="_blank" rel="noopener noreferrer"
          className="btn btn-sm bg-cyan-700 hover:bg-cyan-600 text-white shrink-0">
          <ExternalLink size={14} /> Join
        </a>
      )}
    </div>
  );
}
