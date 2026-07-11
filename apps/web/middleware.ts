import { NextRequest, NextResponse } from 'next/server';

/**
 * Menticx — Subdomain Resolution Middleware
 *
 * For every incoming request:
 * 1. Extracts the subdomain from the Host header
 * 2. Fetches the tenant info from the API (or cache)
 * 3. Injects x-tenant-id and x-tenant-slug into forwarded headers
 *
 * Subdomain examples:
 *   john.academyos.com  → subdomain = "john"
 *   sarah.localhost:3000 → subdomain = "sarah" (local dev)
 */

const BASE_DOMAIN = process.env.NEXT_PUBLIC_BASE_DOMAIN || 'academyos.com';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

// Subdomains to SKIP — these are root/platform pages
const RESERVED_SUBDOMAINS = new Set([
  'www',
  'api',
  'admin',
  'app',
  'dashboard',
  'mail',
  'smtp',
  'localhost',
]);

export async function middleware(req: NextRequest) {
  const hostname = req.headers.get('host') || '';
  const url = req.nextUrl.clone();

  // ── Extract subdomain ─────────────────────────────────────
  let subdomain: string | null = null;

  if (hostname.includes('localhost')) {
    // Local dev: "john.localhost:3000" → "john"
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      subdomain = parts[0].toLowerCase();
    }
  } else {
    // Production: "john.academyos.com" → "john"
    const rootDomain = BASE_DOMAIN.replace(/\./g, '\\.');
    const regex = new RegExp(`^(.+)\\.${rootDomain}$`);
    const match = hostname.match(regex);
    if (match) {
      subdomain = match[1].toLowerCase();
    }
  }

  // No subdomain or reserved → pass through (platform homepage)
  if (!subdomain || RESERVED_SUBDOMAINS.has(subdomain)) {
    return NextResponse.next();
  }

  // ── Fetch tenant info ─────────────────────────────────────
  try {
    const tenantRes = await fetch(`${API_URL}/tenants/${subdomain}`, {
      next: { revalidate: 300 }, // Cache for 5 minutes
    });

    if (!tenantRes.ok) {
      // Tenant not found → redirect to 404 or platform homepage
      url.pathname = '/not-found';
      return NextResponse.rewrite(url);
    }

    const { data: tenant } = await tenantRes.json() as {
      data: { _id: string; slug: string; name: string; branding: Record<string, string> };
    };

    // ── Inject tenant context into request headers ────────────
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set('x-tenant-id', tenant._id);
    requestHeaders.set('x-tenant-slug', tenant.slug);
    requestHeaders.set('x-tenant-name', tenant.name);
    requestHeaders.set('x-tenant-primary-color', tenant.branding?.primaryColor ?? '#6366f1');

    // Rewrite URL to the subdomain-aware app routes
    // All tenant pages live under /app/[subdomain]/... logically
    // but we keep the URL clean using rewrite
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  } catch (err) {
    console.error(`[Middleware] Failed to resolve tenant: ${subdomain}`, err);
    return NextResponse.next();
  }
}

export const config = {
  /*
   * Match all request paths EXCEPT:
   * - api routes
   * - _next static files
   * - image optimization
   * - favicon
   */
  matcher: [
    '/((?!api/|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
};
