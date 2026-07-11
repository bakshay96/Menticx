'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { GraduationCap, Mail, Lock, User, Globe, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RegisterAcademyPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    academyName: '',
    slug: '',
    ownerName: '',
    ownerEmail: '',
    ownerPassword: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSlugChange = (val: string) => {
    // Keep it alphanumeric and hyphens only, lowercase
    const formatted = val
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-');
    setForm({ ...form, slug: formatted });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (form.slug.length < 3) {
      toast.error('Subdomain slug must be at least 3 characters');
      return;
    }
    if (form.ownerPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tenants/onboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.academyName,
          slug: form.slug,
          ownerName: form.ownerName,
          ownerEmail: form.ownerEmail,
          ownerPassword: form.ownerPassword,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.error || 'Failed to register academy');
        return;
      }

      toast.success('Academy onboarded successfully! redirecting to login...');
      
      // Redirect the teacher to their newly created school's dashboard login!
      const domain = process.env.NEXT_PUBLIC_BASE_DOMAIN || 'localhost';
      const port = window.location.port ? `:${window.location.port}` : '';
      
      setTimeout(() => {
        if (domain === 'localhost') {
          // Local development redirect
          window.location.href = `http://${form.slug}.localhost${port}/login`;
        } else {
          // Production redirect
          window.location.href = `https://${form.slug}.${domain}/login`;
        }
      }, 2000);

    } catch {
      toast.error('Network error registering academy. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      {/* Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 mb-4 shadow-lg shadow-indigo-500/30">
            <GraduationCap size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight leading-tight">Launch your Academy</h1>
          <p className="text-gray-400 mt-2 text-sm">Create a white-labeled online teaching portal in seconds</p>
        </div>

        <div className="card-glass p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Academy Settings */}
            <div className="space-y-4 border-b border-white/5 pb-4 mb-4">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider">Academy Settings</h2>
              <div>
                <label className="label">Academy Name</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Physics World"
                  value={form.academyName}
                  onChange={(e) => setForm({ ...form, academyName: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="label">Subdomain Slug</label>
                <div className="relative">
                  <Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    className="input pl-10 pr-36"
                    placeholder="physics-world"
                    value={form.slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    required
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">
                    .academyos.com
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Lowercase letters, numbers, and hyphens only</p>
              </div>
            </div>

            {/* Owner Settings */}
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider">Teacher Account</h2>
              <div>
                <label className="label">Teacher Full Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    className="input pl-10"
                    placeholder="Your name"
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label">Teacher Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="email"
                    className="input pl-10"
                    placeholder="teacher@example.com"
                    value={form.ownerEmail}
                    onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="password"
                    className="input pl-10"
                    placeholder="Min. 8 characters"
                    value={form.ownerPassword}
                    onChange={(e) => setForm({ ...form, ownerPassword: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary w-full btn-lg mt-6 flex items-center justify-center gap-2">
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Create my Academy</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              Already have an academy?{' '}
              <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
