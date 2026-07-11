import { api } from './apiSlice';

export const testsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getTests: builder.query<{ data: unknown[] }, { courseId?: string; subjectId?: string }>({
      query: ({ courseId, subjectId } = {}) => ({
        url: `/tests?${courseId ? `courseId=${courseId}` : ''}${subjectId ? `&subjectId=${subjectId}` : ''}`,
      }),
      providesTags: ['Test'],
    }),
    getTest: builder.query<{ data: unknown }, string>({
      query: (id) => `/tests/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Test', id }],
    }),
    createTest: builder.mutation<{ data: unknown }, unknown>({
      query: (body) => ({ url: '/tests', method: 'POST', body }),
      invalidatesTags: ['Test'],
    }),
    updateTest: builder.mutation<{ data: unknown }, { id: string; body: unknown }>({
      query: ({ id, body }) => ({ url: `/tests/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Test'],
    }),
    submitTest: builder.mutation<{ data: unknown }, { testId: string; answers: unknown[]; timeTakenSeconds: number }>({
      query: ({ testId, ...body }) => ({ url: `/tests/${testId}/submit`, method: 'POST', body }),
      invalidatesTags: ['TestAttempt'],
    }),
    getAttempts: builder.query<{ data: unknown[] }, string>({
      query: (testId) => `/tests/${testId}/attempts`,
      providesTags: ['TestAttempt'],
    }),
    sendResult: builder.mutation<{ data: unknown }, string>({
      query: (attemptId) => ({ url: `/tests/attempts/${attemptId}/send-result`, method: 'POST' }),
      invalidatesTags: ['TestAttempt'],
    }),
  }),
});

export const {
  useGetTestsQuery,
  useGetTestQuery,
  useCreateTestMutation,
  useUpdateTestMutation,
  useSubmitTestMutation,
  useGetAttemptsQuery,
  useSendResultMutation,
} = testsApi;
