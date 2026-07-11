import { api } from './apiSlice';

export interface BatchCourse {
  courseId: {
    _id: string;
    title: string;
    thumbnailUrl?: string;
    price: number;
    level: string;
    enrollmentCount: number;
    isPublished: boolean;
    description?: string;
  };
  addedAt: string;
  expiryDays?: number | null;
}

export interface Batch {
  _id: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  price: number;
  currency: string;
  courses: BatchCourse[];
  tags: string[];
  isPublished: boolean;
  enrollmentCount: number;
  level: string;
  language: string;
  whatYouLearn: string[];
  discountPrice?: number | null;
  discountStartDate?: string | null;
  discountEndDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const batchesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getBatches: builder.query<{ data: { items: Batch[]; total: number } }, { mine?: boolean; page?: number }>({
      query: ({ mine = false, page = 1 } = {}) => ({
        url: `/batches?${mine ? 'mine=true&' : ''}page=${page}&limit=50`,
      }),
      providesTags: ['Course'],
    }),
    getBatch: builder.query<{ data: Batch }, string>({
      query: (id) => `/batches/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Course', id }],
    }),
    createBatch: builder.mutation<{ data: Batch }, Partial<Batch>>({
      query: (body) => ({ url: '/batches', method: 'POST', body }),
      invalidatesTags: ['Course'],
    }),
    updateBatch: builder.mutation<{ data: Batch }, { id: string; body: Partial<Batch> }>({
      query: ({ id, body }) => ({ url: `/batches/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Course'],
    }),
    publishBatch: builder.mutation<{ data: Batch }, { id: string; isPublished: boolean }>({
      query: ({ id, isPublished }) => ({ url: `/batches/${id}/publish`, method: 'PATCH', body: { isPublished } }),
      invalidatesTags: ['Course'],
    }),
    addCourseToBatch: builder.mutation<{ data: Batch }, { batchId: string; courseId: string; expiryDays?: number | null }>({
      query: ({ batchId, courseId, expiryDays }) => ({
        url: `/batches/${batchId}/courses`,
        method: 'POST',
        body: { courseId, expiryDays: expiryDays ?? null },
      }),
      invalidatesTags: ['Course'],
    }),
    removeCourseFromBatch: builder.mutation<{ data: Batch }, { batchId: string; courseId: string }>({
      query: ({ batchId, courseId }) => ({ url: `/batches/${batchId}/courses/${courseId}`, method: 'DELETE' }),
      invalidatesTags: ['Course'],
    }),
    deleteBatch: builder.mutation<void, string>({
      query: (id) => ({ url: `/batches/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Course'],
    }),
  }),
});

export const {
  useGetBatchesQuery,
  useGetBatchQuery,
  useCreateBatchMutation,
  useUpdateBatchMutation,
  usePublishBatchMutation,
  useAddCourseToBatchMutation,
  useRemoveCourseFromBatchMutation,
  useDeleteBatchMutation,
} = batchesApi;
