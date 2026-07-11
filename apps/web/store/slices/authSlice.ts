import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

const getInitialState = (): AuthState => {
  if (typeof window === 'undefined') {
    return { user: null, accessToken: null, refreshToken: null, isAuthenticated: false };
  }
  try {
    const user = JSON.parse(localStorage.getItem('menticx_user') || 'null');
    const accessToken = localStorage.getItem('menticx_access_token');
    const refreshToken = localStorage.getItem('menticx_refresh_token');
    return { user, accessToken, refreshToken, isAuthenticated: !!accessToken };
  } catch {
    return { user: null, accessToken: null, refreshToken: null, isAuthenticated: false };
  }
};

const authSlice = createSlice({
  name: 'auth',
  initialState: getInitialState(),
  reducers: {
    setCredentials: (state, action: PayloadAction<{
      user: User;
      accessToken: string;
      refreshToken: string;
    }>) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.isAuthenticated = true;

      if (typeof window !== 'undefined') {
        localStorage.setItem('menticx_user', JSON.stringify(action.payload.user));
        localStorage.setItem('menticx_access_token', action.payload.accessToken);
        localStorage.setItem('menticx_refresh_token', action.payload.refreshToken);
      }
    },
    updateToken: (state, action: PayloadAction<string>) => {
      state.accessToken = action.payload;
      if (typeof window !== 'undefined') {
        localStorage.setItem('menticx_access_token', action.payload);
      }
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;

      if (typeof window !== 'undefined') {
        localStorage.removeItem('menticx_user');
        localStorage.removeItem('menticx_access_token');
        localStorage.removeItem('menticx_refresh_token');
      }
    },
  },
});

export const { setCredentials, updateToken, logout } = authSlice.actions;
export default authSlice.reducer;
