'use client';

import { useState } from 'react';
import { Settings, Save, Bell, Globe, Shield } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const user = useAppSelector((s) => s.auth.user);
  const [notifications, setNotifications] = useState({
    newEnrollment: true,
    newQuery: true,
    paymentReceived: true,
    weeklySummary: false,
  });

  const handleSaveNotifications = () => {
    toast.success('Notification preferences saved');
  };

  return (
    <div className="page-container animate-fade-in max-w-3xl">
      <div className="mb-8">
        <h1 className="section-title flex items-center gap-3">
          <Settings size={24} className="text-gray-400" /> Settings
        </h1>
        <p className="section-subtitle">Manage your academy and account preferences</p>
      </div>

      {/* Account Info */}
      <div className="card p-6 mb-6">
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2 border-b border-white/5 pb-3">
          <Shield size={16} className="text-indigo-400" /> Account Information
        </h2>
        <div className="space-y-4">
          <div>
            <label className="label">Display Name</label>
            <input className="input" defaultValue={user?.name ?? ''} disabled />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input className="input" defaultValue={user?.email ?? ''} disabled />
          </div>
          <div>
            <label className="label">Role</label>
            <input className="input capitalize" defaultValue={user?.role?.replace('_', ' ') ?? ''} disabled />
          </div>
          <p className="text-xs text-gray-500">To update your name or email, contact platform support.</p>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="card p-6 mb-6">
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2 border-b border-white/5 pb-3">
          <Bell size={16} className="text-amber-400" /> Notification Preferences
        </h2>
        <div className="space-y-4">
          {([
            { key: 'newEnrollment', label: 'New student enrollment', sub: 'Get notified when a student joins your course' },
            { key: 'newQuery', label: 'New student query', sub: 'Get notified when a student submits a doubt' },
            { key: 'paymentReceived', label: 'Payment received', sub: 'Get notified on each successful purchase' },
            { key: 'weeklySummary', label: 'Weekly summary email', sub: 'Receive a weekly digest of your academy stats' },
          ] as const).map(({ key, label, sub }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white">{label}</p>
                <p className="text-xs text-gray-500">{sub}</p>
              </div>
              <button
                onClick={() => setNotifications((n) => ({ ...n, [key]: !n[key] }))}
                className={`relative w-11 h-6 rounded-full transition-all duration-200 shrink-0
                           ${notifications[key] ? 'bg-indigo-600' : 'bg-gray-700'}`}>
                <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-200
                               ${notifications[key] ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-5 pt-4 border-t border-white/5 flex justify-end">
          <button onClick={handleSaveNotifications} className="btn btn-primary btn-sm">
            <Save size={14} /> Save Preferences
          </button>
        </div>
      </div>

      {/* Academy branding note */}
      <div className="card p-6 bg-indigo-500/10 border-indigo-500/20">
        <h2 className="text-base font-bold text-white mb-2 flex items-center gap-2">
          <Globe size={16} className="text-indigo-400" /> Academy Branding
        </h2>
        <p className="text-sm text-gray-400">
          To customize your academy logo, colors, and domain, please use the Academy settings in your onboarding portal or contact our support team.
        </p>
      </div>
    </div>
  );
}
