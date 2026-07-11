import { api } from './apiSlice';

export interface LiveLecture {
  _id: string;
  courseId: { _id: string; title: string } | string;
  title: string;
  description?: string;
  scheduledAt: string;
  durationMinutes: number;
  meetUrl: string;
  recordingHlsUrl?: string;
  isPublished: boolean;
  createdAt: string;
}

export const liveLecturesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getLiveLectures: builder.query<{ data: LiveLecture[] }, { courseId?: string; upcoming?: boolean }>({
      query: ({ courseId, upcoming } = {}) => {
        const params = new URLSearchParams();
        if (courseId) params.set('courseId', courseId);
        if (upcoming) params.set('upcoming', 'true');
        return `/live-lectures?${params.toString()}`;
      },
      providesTags: ['LiveLecture'],
    }),
    createLiveLecture: builder.mutation<{ data: LiveLecture }, Partial<LiveLecture>>({
      query: (body) => ({ url: '/live-lectures', method: 'POST', body }),
      invalidatesTags: ['LiveLecture'],
    }),
    updateLiveLecture: builder.mutation<{ data: LiveLecture }, { id: string; body: Partial<LiveLecture> }>({
      query: ({ id, body }) => ({ url: `/live-lectures/${id}`, method: 'PUT', body }),
      invalidatesTags: ['LiveLecture'],
    }),
  }),
});

export const {
  useGetLiveLecturesQuery,
  useCreateLiveLectureMutation,
  useUpdateLiveLectureMutation,
} = liveLecturesApi;
