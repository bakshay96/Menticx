import { configureStore } from '@reduxjs/toolkit';
import { api } from './api/apiSlice';
import authReducer from './slices/authSlice';
import tenantReducer from './slices/tenantSlice';

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    auth: authReducer,
    tenant: tenantReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
