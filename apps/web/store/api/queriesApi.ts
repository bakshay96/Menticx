import { api } from './apiSlice';

export const queriesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getQueries: builder.query<{ data: unknown[] }, { courseId?: string; status?: string }>({
      query: ({ courseId, status } = {}) => ({
        url: `/queries?${courseId ? `courseId=${courseId}` : ''}${status ? `&status=${status}` : ''}`,
      }),
      providesTags: ['Query'],
    }),
    submitQuery: builder.mutation<{ data: unknown }, { courseId: string; title: string; message: string; subjectId?: string }>({
      query: (body) => ({ url: '/queries', method: 'POST', body }),
      invalidatesTags: ['Query'],
    }),
    replyQuery: builder.mutation<{ data: unknown }, { id: string; message: string; attachmentUrl?: string }>({
      query: ({ id, ...body }) => ({ url: `/queries/${id}/reply`, method: 'POST', body }),
      invalidatesTags: ['Query'],
    }),
    resolveQuery: builder.mutation<{ data: unknown }, string>({
      query: (id) => ({ url: `/queries/${id}/resolve`, method: 'PATCH' }),
      invalidatesTags: ['Query'],
    }),
    sendResult: builder.mutation<{ data: unknown }, string>({
      query: (attemptId) => ({ url: `/tests/attempts/${attemptId}/send-result`, method: 'POST' }),
      invalidatesTags: ['TestAttempt'],
    }),
  }),
});

export const {
  useGetQueriesQuery,
  useSubmitQueryMutation,
  useReplyQueryMutation,
  useResolveQueryMutation,
  useSendResultMutation,
} = queriesApi;
