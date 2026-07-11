'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, ArrowRight, GraduationCap } from 'lucide-react';
import { useAppDispatch } from '@/store/hooks';
import { setCredentials } from '@/store/slices/authSlice';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const autofill = (email: string) => {
    setForm({ email, password: 'password123' });
    toast.success(`Autofilled: ${email}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const hostname = window.location.hostname;
      const parts = hostname.split('.');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (hostname.includes('localhost') && parts.length >= 2 && parts[0] !== 'localhost') {
        headers['x-tenant-slug'] = parts[0];
      } else if (!hostname.includes('localhost') && parts.length > 2) {
        headers['x-tenant-slug'] = parts[0];
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
        method: 'POST',
        headers,
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.error || 'Login failed');
        return;
      }

      dispatch(setCredentials(data.data));
      toast.success('Welcome back!');

      // Route based on role
      if (data.data.user.role === 'platform_admin') {
        router.push('/platform-admin');
      } else if (data.data.user.role === 'academy_owner') {
        router.push('/dashboard');
      } else {
        router.push('/my-courses');
      }
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 mb-4 shadow-lg shadow-indigo-500/30">
            <GraduationCap size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">Welcome back</h1>
          <p className="text-gray-400 mt-2 text-sm">Sign in to your student account</p>
        </div>

        {/* Form Card */}
        <div className="card-glass p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="label">Email address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  id="login-email"
                  type="email"
                  className="input pl-10"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label mb-0">Password</label>
                <Link href="/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  className="input pl-10 pr-10"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full btn-lg mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>Sign in <ArrowRight size={18} /></>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              New student?{' '}
              <Link href="/register" className="text-indigo-400 hover:text-indigo-300 font-medium">
                Create an account
              </Link>
            </p>
          </div>
        </div>

        {/* Helper Test Credentials */}
        <div className="card-glass p-5 mt-4 border border-indigo-500/10">
          <h2 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 text-center">Quick Autoselect Test Credentials</h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { label: 'Platform Admin', email: 'admin@menticx.com' },
              { label: 'Academy Owner', email: 'owner@demo.com' },
              { label: 'Teacher', email: 'hcverma@demo.com' },
              { label: 'Student', email: 'student@demo.com' },
            ].map((cred) => (
              <button
                key={cred.email}
                type="button"
                onClick={() => autofill(cred.email)}
                className="p-2 bg-white/5 hover:bg-indigo-600/20 rounded-xl text-left border border-white/5 hover:border-indigo-500/30 transition-all text-gray-300 hover:text-white"
              >
                <p className="font-bold text-[9px] text-indigo-400">{cred.label}</p>
                <p className="font-mono text-[9px] mt-0.5 truncate">{cred.email}</p>
              </button>
            ))}
          </div>
          <p className="text-[9px] text-gray-500 mt-2 text-center">Password: <span className="font-mono text-gray-400">password123</span></p>
        </div>
      </div>
    </div>
  );
}
