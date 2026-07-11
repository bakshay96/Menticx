import { headers } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, Users, Star, ArrowRight, PlayCircle, GraduationCap, ShieldAlert, Award, Rocket, CheckCircle } from 'lucide-react';

async function getTenantCourses(tenantId: string) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/courses?limit=8`,
      {
        headers: { 'x-tenant-id': tenantId },
        next: { revalidate: 60 },
      }
    );
    if (!res.ok) return { items: [] };
    const { data } = await res.json();
    return data;
  } catch {
    return { items: [] };
  }
}

async function getTenantBatches(tenantId: string) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/batches?limit=8`,
      {
        headers: { 'x-tenant-id': tenantId },
        next: { revalidate: 60 },
      }
    );
    if (!res.ok) return { items: [] };
    const { data } = await res.json();
    return data;
  } catch {
    return { items: [] };
  }
}

export default async function HomePage() {
  const headersList = headers();
  const tenantId = headersList.get('x-tenant-id') || '';
  const tenantName = headersList.get('x-tenant-name') || '';
  const primaryColor = headersList.get('x-tenant-primary-color') || '#6366f1';

  // ── Case A: SaaS Platform Root Page ──────────────────────
  if (!tenantId) {
    return (
      <main className="min-h-screen bg-gray-950 text-gray-100 flex flex-col justify-between">
        {/* Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Navbar */}
        <header className="border-b border-white/5 bg-gray-900/40 backdrop-blur sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-black text-xl text-white">
              <GraduationCap className="text-indigo-400" size={28} /> Menticx
            </Link>
            <div className="flex gap-3">
              <Link href="/login" className="btn btn-secondary btn-sm">Sign in</Link>
              <Link href="/register-academy" className="btn btn-primary btn-sm">Create Academy</Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="page-container flex-1 flex flex-col items-center justify-center text-center py-20 relative z-10">
          <div className="badge badge-indigo mb-6">
            <Rocket size={12} /> Launch Your Online Teaching Business
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white mb-6 leading-tight tracking-tight max-w-4xl">
            The Shopify for{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              Education
            </span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Create white-labeled online academies on your own subdomains. Upload course videos, create MCQ exams, resolve student queries, and collect payments.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register-academy" className="btn btn-primary btn-lg shadow-xl shadow-indigo-600/20">
              Create your Academy <ArrowRight size={18} />
            </Link>
            <Link href="/platform-admin" className="btn btn-secondary btn-lg flex items-center gap-2">
              <ShieldAlert size={18} /> Platform Admin Dashboard
            </Link>
          </div>

          {/* Features grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl mt-24 text-left">
            {[
              { title: 'Subdomain Isolation', desc: 'Every teacher gets a clean isolated environment at subdomain.academyos.com with custom styling.' },
              { title: 'Razorpay Payments', desc: 'Accept standard credit card, UPI, Netbanking payments from students directly.' },
              { title: 'MCQ Grade Engine', desc: 'Upload tests, pre-assign answers, evaluate student attempts, and generate PDF report cards.' },
            ].map((f, i) => (
              <div key={i} className="card p-6 border border-white/5 hover:border-indigo-500/25 transition-all">
                <h3 className="font-bold text-white text-base mb-2 flex items-center gap-2">
                  <CheckCircle size={16} className="text-indigo-400" /> {f.title}
                </h3>
                <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-8 bg-gray-900/20 text-center text-xs text-gray-500">
          <p>© {new Date().getFullYear()} Menticx SaaS Platform. Created for educational purposes.</p>
        </footer>
      </main>
    );
  }

  // ── Case B: Subdomain Academy Page ───────────────────────
  const coursesData = await getTenantCourses(tenantId);
  const batchesData = await getTenantBatches(tenantId);
  const courses = coursesData?.items ?? [];
  const batches = batchesData?.items ?? [];

  return (
    <main className="min-h-screen bg-gray-950">
      {/* Navbar */}
      <header className="border-b border-white/5 bg-gray-900/40 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-bold text-white flex items-center gap-2">
            <GraduationCap style={{ color: primaryColor }} size={24} /> {tenantName}
          </Link>
          <div className="flex gap-3">
            <Link href="/login" className="btn btn-secondary btn-sm">Student Portal</Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        className="relative overflow-hidden min-h-[60vh] flex items-center"
        style={{
          background: `linear-gradient(135deg, ${primaryColor}15 0%, #0f172a 100%)`,
        }}
      >
        <div
          className="absolute top-0 left-1/4 w-96 h-96 rounded-full blur-3xl opacity-10"
          style={{ background: primaryColor }}
        />

        <div className="page-container relative z-10 text-center py-12">
          <div className="badge badge-indigo mb-6 mx-auto">
            <Star size={12} /> {tenantName}
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 text-balance leading-tight">
            Learn from the{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: `linear-gradient(135deg, ${primaryColor}, #a78bfa, #06b6d4)`,
              }}
            >
              Best
            </span>
          </h1>

          <p className="text-gray-300 text-lg md:text-xl max-w-2xl mx-auto mb-10 text-balance">
            Access world-class courses, take MCQ tests, and track your progress — all on one platform designed for your success.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="#featured-courses" className="btn btn-primary btn-lg" style={{ background: primaryColor }}>
              Explore Courses <ArrowRight size={18} />
            </Link>
            <Link href="/login" className="btn btn-secondary btn-lg">
              Student Login
            </Link>
          </div>
        </div>
      </section>

      {/* Batches Section */}
      {batches.length > 0 && (
        <section id="featured-batches" className="page-container py-16 border-b border-white/5">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="section-title">Featured Batches</h2>
              <p className="section-subtitle">Specially curated subject bundles with expert faculty allocations</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {batches.map((batch: any) => {
              const now = new Date();
              const discountActive = batch.discountPrice && batch.discountPrice > 0 &&
                (!batch.discountStartDate || now >= new Date(batch.discountStartDate)) &&
                (!batch.discountEndDate || now <= new Date(batch.discountEndDate));

              const activePrice = discountActive ? batch.discountPrice : batch.price;

              return (
                <div
                  key={batch._id}
                  className="card p-6 flex flex-col justify-between group hover:border-indigo-500/30 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300 relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-indigo-500/10 to-transparent blur-xl" />

                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <span className="badge badge-purple uppercase text-[10px] tracking-wider font-extrabold">Batch Bundle</span>
                      {discountActive && (
                        <span className="badge badge-emerald text-[10px] tracking-wider font-extrabold animate-pulse">Discount Offer Active</span>
                      )}
                      <span className="badge badge-amber uppercase text-[10px] tracking-wider font-extrabold">{batch.language}</span>
                    </div>

                    <div>
                      <h3 className="text-xl font-black text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
                        {batch.title}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                        {batch.description || 'Access all subjects and live doubt sessions with dedicated support.'}
                      </p>
                    </div>

                    <div className="space-y-2 border-t border-b border-white/5 py-4 my-2">
                      <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">Included Subjects ({batch.courses?.length ?? 0})</p>
                      <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1 scrollbar-hide">
                        {batch.courses?.map((c: any, i: number) => (
                          <div key={i} className="flex items-center justify-between p-2 bg-white/5 rounded-xl border border-white/5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-5 h-5 rounded bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-[10px] text-indigo-400 font-bold">
                                {i + 1}
                              </div>
                              <span className="text-xs font-semibold text-gray-200">{c.courseId?.title}</span>
                            </div>
                            {c.courseId?.teacherId && (
                              <span className="text-[10px] px-2 py-0.5 bg-gray-800 text-gray-400 rounded-full border border-white/5">
                                👨‍🏫 {c.courseId.teacherId.name}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-4">
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Total Fees</p>
                      <div className="flex items-baseline gap-2">
                        {discountActive ? (
                          <>
                            <span className="text-2xl font-black text-emerald-400">
                              ₹{(batch.discountPrice / 100).toLocaleString('en-IN')}
                            </span>
                            <span className="text-sm text-gray-500 line-through">
                              ₹{(batch.price / 100).toLocaleString('en-IN')}
                            </span>
                          </>
                        ) : (
                          <span className="text-2xl font-black text-white">
                            {batch.price === 0 ? 'Free' : `₹${(batch.price / 100).toLocaleString('en-IN')}`}
                          </span>
                        )}
                      </div>
                    </div>

                    <Link href={`/checkout/${batch._id}?type=batch`} className="btn btn-primary btn-sm flex items-center gap-1.5 shadow-lg shadow-indigo-500/20">
                      Enroll Batch <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Courses Section */}
      <section id="featured-courses" className="page-container py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="section-title">Featured Courses</h2>
            <p className="section-subtitle">Start learning today</p>
          </div>
        </div>

        {courses.length === 0 ? (
          <div className="card p-12 text-center">
            <BookOpen size={48} className="text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No courses published yet. Check back soon!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {courses.map((course: {
              _id: string;
              title: string;
              description: string;
              thumbnailUrl?: string;
              price: number;
              currency: string;
              enrollmentCount: number;
              level: string;
            }) => (
              <Link
                key={course._id}
                href={`/courses/${course._id}`}
                className="card group hover:border-indigo-500/30 hover:shadow-2xl
                           hover:shadow-indigo-500/10 transition-all duration-300 hover:-translate-y-1"
              >
                {/* Thumbnail */}
                <div className="relative aspect-video bg-gray-800 overflow-hidden">
                  {course.thumbnailUrl ? (
                    <Image
                      src={course.thumbnailUrl}
                      alt={course.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-purple-900 flex items-center justify-center">
                      <PlayCircle size={48} className="text-indigo-400 opacity-60" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <span className="badge badge-indigo capitalize">{course.level}</span>
                  </div>
                </div>

                {/* Info */}
                <div className="p-4">
                  <h3 className="font-semibold text-white mb-2 line-clamp-2 group-hover:text-indigo-300 transition-colors">
                    {course.title}
                  </h3>
                  <p className="text-gray-400 text-xs mb-3 line-clamp-2">{course.description}</p>

                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-white">
                      {course.price === 0 ? (
                        <span className="text-emerald-400">Free</span>
                      ) : (
                        <>₹{(course.price / 100).toLocaleString('en-IN')}</>
                      )}
                    </span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Users size={12} /> {course.enrollmentCount}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
