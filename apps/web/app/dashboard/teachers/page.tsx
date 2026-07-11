'use client';

import { useState } from 'react';
import {
  UserCheck, Plus, Search, Mail, Phone, BookOpen,
  Edit, Trash2, Power, Users, CheckCircle, XCircle, GraduationCap
} from 'lucide-react';
import {
  useGetTeachersQuery,
  useToggleTeacherActiveMutation,
  useDeleteTeacherMutation,
  type Teacher,
} from '@/store/api/teachersApi';
import toast from 'react-hot-toast';
import InviteTeacherModal from './_components/InviteTeacherModal';
import EditTeacherDrawer from './_components/EditTeacherDrawer';

export default function TeachersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [editTeacher, setEditTeacher] = useState<Teacher | null>(null);

  const { data, isLoading, refetch } = useGetTeachersQuery({ page });
  const [toggleActive] = useToggleTeacherActiveMutation();
  const [deleteTeacher] = useDeleteTeacherMutation();

  const allTeachers = data?.data?.teachers ?? [];
  const total = data?.data?.total ?? 0;

  const teachers = search.trim()
    ? allTeachers.filter(
        (t) =>
          t.name?.toLowerCase().includes(search.toLowerCase()) ||
          t.email?.toLowerCase().includes(search.toLowerCase()) ||
          t.designation?.toLowerCase().includes(search.toLowerCase())
      )
    : allTeachers;

  const handleToggleActive = async (id: string, name: string, isActive: boolean) => {
    try {
      await toggleActive(id).unwrap();
      toast.success(`${name} ${isActive ? 'deactivated' : 'activated'}`);
      refetch();
    } catch {
      toast.error('Failed to update teacher status');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Permanently remove ${name}? This cannot be undone.`)) return;
    try {
      await deleteTeacher(id).unwrap();
      toast.success(`${name} removed from academy`);
      refetch();
    } catch {
      toast.error('Failed to remove teacher');
    }
  };

  return (
    <div className="page-container animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="section-title flex items-center gap-3">
            <UserCheck size={26} className="text-indigo-400" /> Teachers
          </h1>
          <p className="section-subtitle">Manage your academy faculty — invite, assign courses, activate/deactivate</p>
        </div>
        <button onClick={() => setShowInvite(true)} className="btn btn-primary shrink-0">
          <Plus size={18} /> Invite Teacher
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Teachers', value: total, icon: UserCheck, color: 'indigo' },
          { label: 'Active', value: allTeachers.filter((t) => t.isActive).length, icon: CheckCircle, color: 'emerald' },
          { label: 'Inactive', value: allTeachers.filter((t) => !t.isActive).length, icon: XCircle, color: 'red' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-4 flex items-center gap-4">
            <div className={`p-3 rounded-xl border
              ${color === 'indigo' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/20' :
                color === 'emerald' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20' :
                'bg-red-500/20 text-red-400 border-red-500/20'}`}>
              <Icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{isLoading ? '—' : value}</p>
              <p className="text-xs text-gray-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search bar */}
      <div className="relative mb-6">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-10"
          placeholder="Search by name, email, or designation..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Loading skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="skeleton w-12 h-12 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-32 rounded" />
                  <div className="skeleton h-3 w-48 rounded" />
                </div>
              </div>
              <div className="skeleton h-3 w-full rounded" />
              <div className="skeleton h-8 w-full rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && teachers.length === 0 && (
        <div className="card p-16 text-center">
          <GraduationCap size={64} className="text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">
            {search ? 'No teachers match your search' : 'No teachers yet'}
          </h3>
          <p className="text-gray-400 mb-6">
            {search
              ? 'Try a different search term'
              : 'Invite your first teacher to manage courses and students'}
          </p>
          {!search && (
            <button onClick={() => setShowInvite(true)} className="btn btn-primary mx-auto">
              <Plus size={16} /> Invite Teacher
            </button>
          )}
        </div>
      )}

      {/* Teacher Cards Grid */}
      {!isLoading && teachers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {teachers.map((teacher) => (
            <TeacherCard
              key={teacher._id}
              teacher={teacher}
              onEdit={() => setEditTeacher(teacher)}
              onToggleActive={() => handleToggleActive(teacher._id, teacher.name, teacher.isActive)}
              onDelete={() => handleDelete(teacher._id, teacher.name)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-between mt-6 text-sm text-gray-400">
          <span>Page {page} of {Math.ceil(total / 20)}</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="btn btn-secondary btn-sm disabled:opacity-40">
              Previous
            </button>
            <button disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)} className="btn btn-secondary btn-sm disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      )}

      {/* Modals & Drawers */}
      {showInvite && (
        <InviteTeacherModal
          onClose={() => setShowInvite(false)}
          onSuccess={() => { setShowInvite(false); refetch(); }}
        />
      )}
      {editTeacher && (
        <EditTeacherDrawer
          teacher={editTeacher}
          onClose={() => setEditTeacher(null)}
          onSuccess={() => { setEditTeacher(null); refetch(); }}
        />
      )}
    </div>
  );
}

/* ── Teacher Card ─────────────────────────────────────────────── */
function TeacherCard({
  teacher,
  onEdit,
  onToggleActive,
  onDelete,
}: {
  teacher: Teacher;
  onEdit: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
}) {
  return (
    <div className={`card p-5 flex flex-col gap-4 hover:border-white/10 transition-all
                    ${!teacher.isActive ? 'opacity-60' : ''}`}>
      {/* Avatar + name */}
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white text-lg font-bold shrink-0">
          {teacher.name?.[0]?.toUpperCase() ?? '?'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-white text-sm">{teacher.name}</h3>
            <span className={`badge text-xs shrink-0 ${teacher.isActive ? 'badge-emerald' : 'badge-red'}`}>
              {teacher.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          {teacher.designation && (
            <p className="text-xs text-indigo-400 mt-0.5">{teacher.designation}</p>
          )}
        </div>
      </div>

      {/* Contact info */}
      <div className="space-y-1.5">
        <a href={`mailto:${teacher.email}`}
          className="flex items-center gap-2 text-xs text-gray-400 hover:text-indigo-400 transition-colors">
          <Mail size={12} className="shrink-0" /> <span className="truncate">{teacher.email}</span>
        </a>
        {teacher.phone && (
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Phone size={12} className="shrink-0" /> {teacher.phone}
          </div>
        )}
        {teacher.bio && (
          <p className="text-xs text-gray-500 line-clamp-2 mt-1">{teacher.bio}</p>
        )}
      </div>

      {/* Assigned courses */}
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <BookOpen size={12} className="text-gray-500" />
          <span className="text-xs text-gray-500">
            {teacher.assignedCourseIds?.length ?? 0} course{teacher.assignedCourseIds?.length !== 1 ? 's' : ''} assigned
          </span>
        </div>
        {teacher.assignedCourseIds?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {teacher.assignedCourseIds.slice(0, 3).map((c) => (
              <span key={c._id} className="text-xs px-2 py-0.5 bg-white/5 rounded-lg text-gray-400 truncate max-w-[120px]">
                {c.title}
              </span>
            ))}
            {teacher.assignedCourseIds.length > 3 && (
              <span className="text-xs px-2 py-0.5 bg-white/5 rounded-lg text-gray-500">
                +{teacher.assignedCourseIds.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Last login */}
      {teacher.lastLoginAt && (
        <p className="text-xs text-gray-600">
          Last login: {new Date(teacher.lastLoginAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-3 border-t border-white/5">
        <button
          onClick={onEdit}
          className="flex-1 btn btn-secondary btn-sm text-xs"
          title="Edit teacher">
          <Edit size={13} /> Edit
        </button>
        <button
          onClick={onToggleActive}
          className={`p-2 rounded-xl text-xs transition-all border
            ${teacher.isActive
              ? 'text-amber-400 border-amber-500/20 hover:bg-amber-500/10'
              : 'text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/10'}`}
          title={teacher.isActive ? 'Deactivate teacher' : 'Activate teacher'}>
          <Power size={14} />
        </button>
        <button
          onClick={onDelete}
          className="p-2 rounded-xl text-red-400 border border-red-500/20 hover:bg-red-500/10 transition-all"
          title="Remove teacher">
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
