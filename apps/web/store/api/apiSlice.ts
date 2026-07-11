import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../store';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api',
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.auth.accessToken;
      if (token) headers.set('authorization', `Bearer ${token}`);

      const tenantId = state.tenant.tenantId;
      if (tenantId) headers.set('x-tenant-id', tenantId);

      const tenantSlug = state.tenant.slug;
      if (tenantSlug) headers.set('x-tenant-slug', tenantSlug);

      return headers;
    },
  }),
  tagTypes: ['Course', 'Subject', 'Test', 'TestAttempt', 'Query', 'Order', 'LiveLecture', 'Progress', 'User'],
  endpoints: () => ({}),
});
