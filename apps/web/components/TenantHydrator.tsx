'use client';

import { useEffect } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { setTenant } from '@/store/slices/tenantSlice';

interface TenantHydratorProps {
  tenant: {
    _id: string;
    slug: string;
    name: string;
    branding: {
      primaryColor: string;
      secondaryColor: string;
      accentColor: string;
      logoUrl?: string;
      faviconUrl?: string;
      bannerUrl?: string;
      tagline?: string;
      footerText?: string;
    };
  } | null;
}

export default function TenantHydrator({ tenant }: TenantHydratorProps) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (tenant) {
      dispatch(setTenant(tenant));
    }
  }, [tenant, dispatch]);

  return null;
}
