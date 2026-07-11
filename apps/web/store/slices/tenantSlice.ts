import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface TenantBranding {
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bannerUrl?: string;
  tagline?: string;
  footerText?: string;
}

interface TenantState {
  tenantId: string | null;
  slug: string | null;
  name: string | null;
  branding: TenantBranding | null;
  isLoaded: boolean;
}

const tenantSlice = createSlice({
  name: 'tenant',
  initialState: {
    tenantId: null,
    slug: null,
    name: null,
    branding: null,
    isLoaded: false,
  } as TenantState,
  reducers: {
    setTenant: (state, action: PayloadAction<{
      _id: string;
      slug: string;
      name: string;
      branding: TenantBranding;
    }>) => {
      state.tenantId = action.payload._id;
      state.slug = action.payload.slug;
      state.name = action.payload.name;
      state.branding = action.payload.branding;
      state.isLoaded = true;
    },
    clearTenant: (state) => {
      state.tenantId = null;
      state.slug = null;
      state.name = null;
      state.branding = null;
      state.isLoaded = false;
    },
  },
});

export const { setTenant, clearTenant } = tenantSlice.actions;
export default tenantSlice.reducer;
