import { api } from './apiSlice';

export interface TeacherCourse {
  _id: string;
  title: string;
  thumbnailUrl?: string;
  isPublished: boolean;
  enrollmentCount: number;
  price: number;
  level: string;
}

export interface Teacher {
  _id: string;
  name: string;
  email: string;
  role: 'teacher';
  avatarUrl?: string;
  bio?: string;
  phone?: string;
  designation?: string;
  isActive: boolean;
  assignedCourseIds: TeacherCourse[];
  createdAt: string;
  lastLoginAt?: string;
}

export interface InviteTeacherPayload {
  name: string;
  email: string;
  password: string;
  designation?: string;
  bio?: string;
  phone?: string;
  assignedCourseIds?: string[];
}

export const teachersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getTeachers: builder.query<{
      data: { teachers: Teacher[]; total: number; page: number; limit: number };
    }, { page?: number }>({
      query: ({ page = 1 } = {}) => `/teachers?page=${page}&limit=20`,
      providesTags: ['User'],
    }),

    getTeacher: builder.query<{ data: Teacher }, string>({
      query: (id) => `/teachers/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'User', id }],
    }),

    inviteTeacher: builder.mutation<{ data: Teacher }, InviteTeacherPayload>({
      query: (body) => ({ url: '/teachers/invite', method: 'POST', body }),
      invalidatesTags: ['User'],
    }),

    updateTeacher: builder.mutation<{ data: Teacher }, { id: string; body: Partial<InviteTeacherPayload & { isActive: boolean }> }>({
      query: ({ id, body }) => ({ url: `/teachers/${id}`, method: 'PUT', body }),
      invalidatesTags: ['User'],
    }),

    assignCourseToTeacher: builder.mutation<{ data: Teacher }, { teacherId: string; courseId: string; action: 'add' | 'remove' }>({
      query: ({ teacherId, courseId, action }) => ({
        url: `/teachers/${teacherId}/courses`,
        method: 'PATCH',
        body: { courseId, action },
      }),
      invalidatesTags: ['User'],
    }),

    toggleTeacherActive: builder.mutation<{ data: { isActive: boolean } }, string>({
      query: (id) => ({ url: `/teachers/${id}/toggle-active`, method: 'PATCH' }),
      invalidatesTags: ['User'],
    }),

    deleteTeacher: builder.mutation<void, string>({
      query: (id) => ({ url: `/teachers/${id}`, method: 'DELETE' }),
      invalidatesTags: ['User'],
    }),
  }),
});

export const {
  useGetTeachersQuery,
  useGetTeacherQuery,
  useInviteTeacherMutation,
  useUpdateTeacherMutation,
  useAssignCourseToTeacherMutation,
  useToggleTeacherActiveMutation,
  useDeleteTeacherMutation,
} = teachersApi;
