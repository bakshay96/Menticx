'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, Users, Star, PlayCircle, ArrowLeft, ArrowRight, ShieldAlert, Award } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import toast from 'react-hot-toast';

interface CourseDetail {
  _id: string;
  title: string;
  description: string;
  price: number;
  level: string;
  language: string;
  enrollmentCount: number;
  tags: string[];
  subjects: Array<{
    _id: string;
    title: string;
    description?: string;
    isFree: boolean;
  }>;
}

export default function CourseDetailsPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params?.courseId ?? '';
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCourse();
  }, [courseId]);

  const fetchCourse = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/courses/${courseId}`);
      const data = await res.json();
      if (data.success) {
        setCourse(data.data);
      } else {
        toast.error('Failed to load course details');
        router.push('/');
      }
    } catch {
      toast.error('Network error loading course details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-indigo-500/30 border-t-indigo-500 animate-spin" />
      </div>
    );
  }

  if (!course) return null;

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      {/* Navbar space */}
      <div className="border-b border-white/5 bg-gray-900/40 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
            <ArrowLeft size={16} /> Back to Courses
          </Link>
          <div className="flex gap-2">
            {!isAuthenticated ? (
              <Link href="/login" className="btn btn-secondary btn-sm">Sign in</Link>
            ) : (
              <Link href="/my-courses" className="btn btn-secondary btn-sm">My Portal</Link>
            )}
          </div>
        </div>
      </div>

      {/* Hero Header */}
      <div className="bg-gradient-to-b from-indigo-950/20 to-gray-950 border-b border-white/5 py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex flex-wrap gap-2">
              <span className="badge badge-indigo capitalize">{course.level}</span>
              <span className="badge badge-amber uppercase">{course.language}</span>
            </div>

            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
              {course.title}
            </h1>

            <p className="text-gray-300 text-lg leading-relaxed max-w-3xl">
              {course.description}
            </p>

            <div className="flex flex-wrap gap-6 text-sm text-gray-400">
              <span className="flex items-center gap-2">
                <BookOpen size={16} className="text-indigo-400" /> {course.subjects?.length || 0} Lessons
              </span>
              <span className="flex items-center gap-2">
                <Users size={16} className="text-indigo-400" /> {course.enrollmentCount} Enrolled Students
              </span>
              <span className="flex items-center gap-2">
                <Award size={16} className="text-indigo-400" /> Professional Certification
              </span>
            </div>
          </div>

          {/* Pricing Box */}
          <div className="card p-6 border border-white/10 shadow-2xl h-fit sticky top-24 bg-gray-900/60 backdrop-blur-md">
            <div className="space-y-4">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Course Fee</p>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-white">
                  {course.price === 0 ? 'Free' : `₹${(course.price / 100).toLocaleString('en-IN')}`}
                </span>
                {course.price > 0 && <span className="text-gray-500 text-sm">one-time charge</span>}
              </div>

              {course.price === 0 ? (
                <button
                  onClick={async () => {
                    if (!isAuthenticated) {
                      router.push('/login');
                      return;
                    }
                    // Trigger free checkout directly
                    try {
                      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/checkout`, {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
                        },
                        body: JSON.stringify({ courseId }),
                      });
                      const data = await res.json();
                      if (data.success && data.data.enrolled) {
                        toast.success('Successfully enrolled!');
                        router.push(`/my-courses/${courseId}`);
                      } else {
                        toast.error(data.error || 'Failed to enroll');
                      }
                    } catch {
                      toast.error('Network error during enrollment');
                    }
                  }}
                  className="btn btn-primary w-full btn-lg"
                >
                  Enroll Now
                </button>
              ) : (
                <Link href={`/checkout/${courseId}`} className="btn btn-primary w-full btn-lg flex items-center justify-center gap-2">
                  Buy Now <ArrowRight size={16} />
                </Link>
              )}

              <p className="text-xs text-center text-gray-500">30-Day Money-Back Guarantee</p>
            </div>
          </div>
        </div>
      </div>

      {/* Curriculum / Syllabus */}
      <div className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-white mb-6">Course Syllabus</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Lessons List */}
          <div className="space-y-4">
            {course.subjects && course.subjects.length > 0 ? (
              course.subjects.map((sub, idx) => (
                <div key={sub._id} className="card p-4 border border-white/5 flex gap-4 items-center">
                  <div className="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center font-bold text-indigo-400 shrink-0 text-sm">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white text-sm truncate">{sub.title}</h3>
                    {sub.description && <p className="text-gray-400 text-xs mt-0.5 line-clamp-1">{sub.description}</p>}
                  </div>
                  {sub.isFree && (
                    <span className="badge badge-emerald shrink-0">Free Preview</span>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-sm">Syllabus is being updated. Check back soon!</p>
            )}
          </div>

          {/* Right Side: What you get */}
          <div className="card p-6 bg-gradient-to-br from-gray-900 to-indigo-950/10 border border-white/5 h-fit space-y-4">
            <h3 className="font-bold text-white">This Course Includes</h3>
            <ul className="space-y-3 text-sm text-gray-300">
              <li className="flex items-center gap-3">✓ Full lifetime access to all lessons</li>
              <li className="flex items-center gap-3">✓ Access HLS high-definition video playback</li>
              <li className="flex items-center gap-3">✓ Chapter-wise MCQ tests & assessment reports</li>
              <li className="flex items-center gap-3">✓ Direct 1-on-1 query resolution with teachers</li>
              <li className="flex items-center gap-3">✓ Certificate of completion (PDF format)</li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
