import { api } from './apiSlice';

export interface CourseSubject {
  _id: string;
  title: string;
  order: number;
  duration?: number;
  isFree: boolean;
  isPublished: boolean;
  videoStatus: string;
}

export interface Course {
  _id: string;
  title: string;
  description: string;
  thumbnailUrl?: string;
  price: number;
  currency: string;
  enrollmentCount: number;
  level: string;
  language: string;
  tags: string[];
  requirements: string[];
  whatYouLearn: string[];
  isPublished: boolean;
  subjectIds: CourseSubject[];
  createdAt: string;
  updatedAt: string;
}

export interface TeacherStats {
  totalCourses: number;
  publishedCourses: number;
  openQueries: number;
  totalRevenue: number;
  monthlyRevenue: number;
  totalStudents: number;
}

export const coursesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCourses: builder.query<{ data: { items: Course[]; total: number } }, { page?: number; tag?: string }>({
      query: ({ page = 1, tag } = {}) => ({
        url: `/courses?page=${page}${tag ? `&tag=${tag}` : ''}`,
      }),
      providesTags: ['Course'],
    }),
    getTeacherCourses: builder.query<{ data: { items: Course[]; total: number } }, { page?: number }>({
      query: ({ page = 1 } = {}) => ({
        url: `/courses?mine=true&page=${page}&limit=50`,
      }),
      providesTags: ['Course'],
    }),
    getTeacherStats: builder.query<{ data: TeacherStats }, void>({
      query: () => '/courses/stats',
      providesTags: ['Course'],
    }),
    getCourse: builder.query<{ data: Course }, string>({
      query: (id) => `/courses/${id}`,
      providesTags: (_result, _err, id) => [{ type: 'Course', id }],
    }),
    getMyCourses: builder.query<{ data: unknown[] }, void>({
      query: () => '/courses/enrolled',
      providesTags: ['Course'],
    }),
    createCourse: builder.mutation<{ data: Course }, Partial<Course>>({
      query: (body) => ({ url: '/courses', method: 'POST', body }),
      invalidatesTags: ['Course'],
    }),
    updateCourse: builder.mutation<{ data: Course }, { id: string; body: Partial<Course> }>({
      query: ({ id, body }) => ({ url: `/courses/${id}`, method: 'PUT', body }),
      invalidatesTags: (_result, _err, { id }) => [{ type: 'Course', id }],
    }),
    publishCourse: builder.mutation<{ data: Course }, { id: string; isPublished: boolean }>({
      query: ({ id, isPublished }) => ({ url: `/courses/${id}/publish`, method: 'PATCH', body: { isPublished } }),
      invalidatesTags: ['Course'],
    }),
    deleteCourse: builder.mutation<void, string>({
      query: (id) => ({ url: `/courses/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Course'],
    }),
    getMyOrders: builder.query<{ data: any[] }, void>({
      query: () => '/orders/my',
    }),
    checkout: builder.mutation<{ data: { clientSecret: string; amount: number } }, { courseId: string }>({
      query: (body) => ({ url: '/orders/checkout', method: 'POST', body }),
    }),
  }),
});

export const {
  useGetCoursesQuery,
  useGetTeacherCoursesQuery,
  useGetTeacherStatsQuery,
  useGetCourseQuery,
  useGetMyCoursesQuery,
  useGetMyOrdersQuery,
  useCreateCourseMutation,
  useUpdateCourseMutation,
  usePublishCourseMutation,
  useDeleteCourseMutation,
  useCheckoutMutation,
} = coursesApi;
