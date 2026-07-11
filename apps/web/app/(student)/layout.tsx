'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, MessageSquare, User, Video, LogOut, Menu, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';
import { useState, useEffect } from 'react';

const navItems = [
  { href: '/my-courses', label: 'My Courses', icon: BookOpen },
  { href: '/live-lectures', label: 'Live Lectures', icon: Video },
  { href: '/queries', label: 'My Queries', icon: MessageSquare },
  { href: '/profile', label: 'Profile', icon: User },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const tenantName = useAppSelector((s) => s.tenant.name);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Load sidebar state from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('sidebar_collapsed_student');
    if (saved === 'true') {
      setIsCollapsed(true);
    }
  }, []);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed_student', String(next));
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-gray-950 flex">
      {/* ── Sidebar (desktop) ─────────────────────────── */}
      <aside
        className={`hidden lg:flex flex-col bg-gray-900 border-r border-white/5 fixed h-full z-30 transition-all duration-300
                   ${isCollapsed ? 'w-20' : 'w-64'}`}
      >
        {/* Logo */}
        <div className="p-5 border-b border-white/5 flex items-center justify-between overflow-hidden">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
              <BookOpen size={16} className="text-white" />
            </div>
            {!isCollapsed && (
              <span className="font-extrabold text-white text-sm tracking-tight whitespace-nowrap animate-fade-in">
                Menticx Student
              </span>
            )}
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-hide">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = (pathname ?? '').startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative
                           ${active
                             ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/20'
                             : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
                title={isCollapsed ? label : undefined}
              >
                <Icon size={18} className={active ? 'text-indigo-400 shrink-0' : 'text-gray-500 shrink-0 group-hover:text-gray-300'} />
                {!isCollapsed && <span className="truncate">{label}</span>}
                {active && !isCollapsed && <ChevronRight size={14} className="ml-auto text-indigo-400" />}
              </Link>
            );
          })}
        </nav>

        {/* User + Logout */}
        <div className="p-3 border-t border-white/5 space-y-2">
          {!isCollapsed && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 mb-1 animate-fade-in overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center text-sm font-bold text-indigo-300 shrink-0">
                {user?.name?.[0]?.toUpperCase() || 'S'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
                <p className="text-[10px] text-gray-500 truncate">{user?.email}</p>
              </div>
            </div>
          )}

          {/* Toggle Button */}
          <button
            onClick={toggleSidebar}
            className="w-full hidden lg:flex items-center gap-3 px-3 py-2 text-xs text-gray-500 hover:text-white hover:bg-white/5 rounded-xl transition-all"
          >
            {isCollapsed ? <ChevronRight size={15} className="mx-auto" /> : (
              <>
                <ChevronLeft size={15} />
                <span>Minimize Sidebar</span>
              </>
            )}
          </button>

          <button
            onClick={() => dispatch(logout())}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
            title={isCollapsed ? 'Sign out' : undefined}
          >
            <LogOut size={16} className="shrink-0 mx-auto lg:mx-0" />
            {!isCollapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* ── Mobile Header ──────────────────────────────── */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-gray-900/90 backdrop-blur border-b border-white/5">
        <div className="flex items-center justify-between px-4 h-14">
          <Link href="/" className="font-bold text-white">Menticx Student</Link>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="text-gray-400 hover:text-white p-2">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile nav dropdown */}
        {mobileOpen && (
          <div className="bg-gray-900 border-b border-white/5 p-4 space-y-1">
            {navItems.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                           ${(pathname ?? '').startsWith(href)
                             ? 'bg-indigo-600/20 text-indigo-300'
                             : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                <Icon size={18} /> {label}
              </Link>
            ))}
            <button onClick={() => dispatch(logout())}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 rounded-xl">
              <LogOut size={16} /> Sign out
            </button>
          </div>
        )}
      </div>

      {/* ── Main Content ───────────────────────────────── */}
      <main
        className={`flex-1 pt-14 lg:pt-0 min-h-screen transition-all duration-300
                   ${isCollapsed ? 'lg:ml-20' : 'lg:ml-64'}`}
      >
        {children}
      </main>
    </div>
  );
}
