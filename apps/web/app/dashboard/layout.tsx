'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, BookOpen, Users, MessageSquare, Video,
  TrendingUp, Settings, LogOut, Menu, X, ChevronLeft, ChevronRight,
  CreditCard, GraduationCap, Layers, UserCheck
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/courses', label: 'Courses', icon: BookOpen },
  { href: '/dashboard/batches', label: 'Batches', icon: Layers },
  { href: '/dashboard/teachers', label: 'Teachers', icon: UserCheck, ownerOnly: true },
  { href: '/dashboard/students', label: 'Students', icon: Users },
  { href: '/dashboard/queries', label: 'Queries', icon: MessageSquare },
  { href: '/dashboard/live', label: 'Live Lectures', icon: Video },
  { href: '/dashboard/analytics', label: 'Analytics', icon: TrendingUp },
  { href: '/dashboard/payments', label: 'Payments', icon: CreditCard, ownerOnly: true },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings, ownerOnly: true },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
    else if (user?.role !== 'academy_owner' && user?.role !== 'teacher') router.push('/my-courses');
  }, [isAuthenticated, user, router]);

  // Load sidebar state from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('sidebar_collapsed_teacher');
    if (saved === 'true') {
      setIsCollapsed(true);
    }
  }, []);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed_teacher', String(next));
      return next;
    });
  };

  const isActive = (href: string, exact?: boolean) => {
    const p = pathname ?? '';
    return exact ? p === href : p.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-gray-950 flex">
      {/* ── Sidebar ──────────────────────────────────────── */}
      <aside
        className={`hidden lg:flex flex-col bg-gray-900 border-r border-white/5 fixed h-full z-30 transition-all duration-300
                   ${isCollapsed ? 'w-20' : 'w-64'}`}
      >
        {/* Header */}
        <div className="p-5 border-b border-white/5 flex items-center justify-between overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
              <GraduationCap size={18} className="text-white" />
            </div>
            {!isCollapsed && (
              <div className="animate-fade-in whitespace-nowrap">
                <p className="font-extrabold text-white text-sm leading-tight tracking-tight">Menticx Teacher</p>
                <p className="text-[10px] text-gray-500 truncate max-w-[130px]">{user?.email}</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-hide">
          {navItems
            .filter((item) => !item.ownerOnly || user?.role === 'academy_owner')
            .map(({ href, label, icon: Icon, exact }) => {
              const active = isActive(href, exact);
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

        {/* Collapse Toggle & Logout */}
        <div className="p-3 border-t border-white/5 space-y-2">
          {/* Toggle button */}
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
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
            title={isCollapsed ? 'Sign out' : undefined}
          >
            <LogOut size={16} className="shrink-0 mx-auto lg:mx-0" />
            {!isCollapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* ── Mobile header ────────────────────────────────── */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-b border-white/5">
        <div className="flex items-center justify-between px-4 h-14">
          <span className="font-bold text-white text-sm">Menticx Teacher</span>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="text-gray-400 hover:text-white p-1.5">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {mobileOpen && (
          <div className="bg-gray-900 border-b border-white/5 p-3 space-y-1">
            {navItems
              .filter((item) => !item.ownerOnly || user?.role === 'academy_owner')
              .map(({ href, label, icon: Icon, exact }) => (
                <Link key={href} href={href} onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                             ${isActive(href, exact) ? 'bg-indigo-600/20 text-indigo-300' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                  <Icon size={17} /> {label}
                </Link>
              ))}
          </div>
        )}
      </div>

      <main
        className={`flex-1 pt-14 lg:pt-0 min-h-screen transition-all duration-300
                   ${isCollapsed ? 'lg:ml-20' : 'lg:ml-64'}`}
      >
        {children}
      </main>
    </div>
  );
}
