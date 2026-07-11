import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import { ReduxProvider } from '@/store/Provider';
import { Toaster } from 'react-hot-toast';
import TenantHydrator from '@/components/TenantHydrator';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: {
    template: '%s | Powered by Menticx',
    default: 'Menticx — Online Academy Platform',
  },
  description: 'World-class online teaching platform for educators and students.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const headersList = headers();
  const tenantId = headersList.get('x-tenant-id');
  const tenantSlug = headersList.get('x-tenant-slug');
  const tenantName = headersList.get('x-tenant-name');
  const primaryColor = headersList.get('x-tenant-primary-color') || '#6366f1';
  const secondaryColor = headersList.get('x-tenant-secondary-color') || '#8b5cf6';
  const accentColor = headersList.get('x-tenant-accent-color') || '#06b6d4';

  const tenant = tenantId && tenantSlug && tenantName ? {
    _id: tenantId,
    slug: tenantSlug,
    name: tenantName,
    branding: { primaryColor, secondaryColor, accentColor }
  } : null;

  return (
    <html
      lang="en"
      style={{ '--tenant-primary': primaryColor } as React.CSSProperties}
    >
      <body>
        <ReduxProvider>
          {tenant && <TenantHydrator tenant={tenant} />}
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#1f2937',
                color: '#f9fafb',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px',
              },
              success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
            }}
          />
        </ReduxProvider>
      </body>
    </html>
  );
}
