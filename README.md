# Menticx — Multi-Tenant SaaS Education Platform

> A "Shopify for Education" platform where every teacher runs their own white-labeled online academy at `{slug}.academyos.com`

## 🏗 Architecture

```
menticx/
├── apps/
│   ├── web/          # Next.js 14 — Student + Teacher frontend
│   └── admin/        # Platform Admin dashboard (planned)
├── packages/
│   ├── api/          # Express.js API Gateway
│   ├── db/           # Mongoose schemas
│   └── shared/       # TypeScript types, Zod schemas
└── infra/            # Docker, MongoDB init scripts
```

## 🚀 Quick Start

### Prerequisites
- Node.js >= 20
- pnpm >= 9
- Docker Desktop

### 1. Clone & Install
```bash
git clone https://github.com/your-org/menticx.git
cd menticx
pnpm install
```

### 2. Environment Setup
```bash
cp .env.example packages/api/.env
# Fill in your real values (MongoDB URI, JWT secrets, Stripe keys, AWS keys)
```

### 3. Start Infrastructure (MongoDB + Redis)
```bash
docker compose up -d
```

### 4. Start Dev Servers
```bash
pnpm dev
# API:  http://localhost:4000
# Web:  http://localhost:3000
# DB UI: http://localhost:8081
```

### 5. Local Subdomain Setup
Add to your `C:\Windows\System32\drivers\etc\hosts`:
```
127.0.0.1 john.localhost
127.0.0.1 sarah.localhost
127.0.0.1 physics-world.localhost
```

Then visit: `http://john.localhost:3000`

## 🔑 Environment Variables

Copy `.env.example` and fill in:

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `REDIS_URL` | Redis URL (default: `redis://localhost:6379`) |
| `JWT_SECRET` | Min 32-char secret for access tokens |
| `JWT_REFRESH_SECRET` | Min 32-char secret for refresh tokens |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `AWS_ACCESS_KEY_ID` | AWS access key for S3/MediaConvert |
| `AWS_S3_BUCKET` | S3 bucket name for media storage |
| `AWS_CLOUDFRONT_DOMAIN` | CloudFront distribution domain |

## 🏛 Core Concepts

### Multi-Tenancy
Every request goes through:
1. **Next.js Middleware** — extracts subdomain, fetches tenant from DB/Redis cache
2. **`x-tenant-id` header** — injected into every downstream API request
3. **`tenantGuard` middleware** — validates and attaches tenant to `req.tenant`
4. **All DB queries** — always include `{ tenant_id: req.tenantId }` filter

### User Roles
| Role | Access |
|---|---|
| `platform_admin` | Global platform management via `/api/admin/*` |
| `academy_owner` | Their own academy's data only |
| `student` | Enrolled courses within one specific academy |

### Payment Flow (Stripe Connect)
```
Student pays ₹999
  → Stripe splits: ₹899 → Teacher, ₹99 → Platform (10%)
  → payment_intent.succeeded webhook → course access granted
```

## 📁 Key Files

| File | Purpose |
|---|---|
| `apps/web/middleware.ts` | Subdomain → tenant resolution |
| `packages/api/src/middleware/tenantGuard.ts` | Validates tenant on every API call |
| `packages/api/src/middleware/auth.ts` | JWT verification + RBAC |
| `packages/api/src/services/s3.ts` | S3 upload + MediaConvert HLS pipeline |
| `packages/api/src/services/stripe.ts` | Stripe Connect payments |
| `packages/api/src/services/pdfGenerator.ts` | Test result PDF generation |
| `packages/db/src/schemas/` | All 9 Mongoose schemas with tenant_id |
| `apps/web/components/VideoPlayer.tsx` | HLS.js player with quality selector |
| `apps/web/components/MCQTest.tsx` | MCQ test-taking UI |

## 🔒 Security Features
- JWT tokens contain `tenant_id` — cross-tenant token use is blocked
- Email uniqueness scoped per tenant (same email can exist in different academies)
- CloudFront signed URLs for HLS video (4hr expiry, prevents sharing)
- Rate limiting: 200 req/15min global, 20 req/15min on auth routes
- CORS: only `*.academyos.com` + localhost allowed
- Helmet.js security headers on all responses

## 🚢 Production Checklist
- [ ] Set all env vars (especially JWT secrets — min 64 chars in production)
- [ ] Configure AWS S3 bucket with private ACL
- [ ] Set up CloudFront with signed URL policy
- [ ] Configure MediaConvert IAM role with S3 read/write permissions
- [ ] Enable Stripe Connect for your platform account
- [ ] Point `*.academyos.com` wildcard DNS to your server
- [ ] Set `NEXT_PUBLIC_BASE_DOMAIN=academyos.com`
- [ ] Enable SSL/HTTPS (required for Stripe)

## 🧪 Testing
```bash
pnpm test --filter=@menticx/api
pnpm test --filter=@menticx/db
```
