'use client';

import { useState } from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { setCredentials } from '@/store/slices/authSlice';
import { User, Mail, Camera, Save, BookOpen, FileText, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();

  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'tests' | 'queries'>('profile');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/me/update`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
        body: JSON.stringify({ name: form.name }),
      });
      const data = await res.json();
      if (!data.success) { toast.error(data.error); return; }
      dispatch(setCredentials({
        user: { ...user!, name: form.name },
        accessToken: localStorage.getItem('menticx_access_token') || '',
        refreshToken: localStorage.getItem('menticx_refresh_token') || '',
      }));
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container max-w-3xl animate-fade-in">
      <h1 className="section-title mb-6">My Profile</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-white/5">
        {([
          { key: 'profile', label: 'Profile', icon: User },
          { key: 'tests', label: 'Test History', icon: FileText },
          { key: 'queries', label: 'My Queries', icon: MessageSquare },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all -mb-px
                       ${activeTab === key
                         ? 'border-indigo-500 text-indigo-300'
                         : 'border-transparent text-gray-400 hover:text-white'}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div className="card p-8">
          {/* Avatar */}
          <div className="flex items-center gap-5 mb-8">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-3xl font-bold text-white shadow-lg shadow-indigo-500/30">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <button className="absolute -bottom-2 -right-2 p-1.5 bg-gray-800 border border-white/10 rounded-lg text-gray-400 hover:text-indigo-400 transition-colors">
                <Camera size={12} />
              </button>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{user?.name}</h2>
              <p className="text-gray-400 text-sm">{user?.email}</p>
              <span className="badge badge-indigo mt-2 capitalize">{user?.role?.replace('_', ' ')}</span>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label className="label">Full Name</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input className="input pl-10" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
            </div>

            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input className="input pl-10 opacity-60 cursor-not-allowed" value={form.email} disabled
                  title="Email cannot be changed" />
              </div>
              <p className="text-xs text-gray-500 mt-1">Email address cannot be changed</p>
            </div>

            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={16} />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'tests' && (
        <div className="card p-6">
          <p className="text-gray-400 text-center py-8">Your test attempt history will appear here.</p>
        </div>
      )}

      {activeTab === 'queries' && (
        <div className="card p-6">
          <p className="text-gray-400 text-center py-8">Your submitted queries will appear here.</p>
        </div>
      )}
    </div>
  );
}
