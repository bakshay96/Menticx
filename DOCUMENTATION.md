# Menticx — System Documentation & Setup Guide

Menticx is a multi-tenant "Shopify-for-Education" SaaS platform. Every teacher can launch a white-labeled online academy at a dedicated subdomain (e.g. `{slug}.localhost:3000`), complete with branding, course builders, HLS video streams, automated MCQ testing, doubts forums, and Razorpay payment integration.

---

## 📂 Project Structure (Where is Frontend & Backend?)

The project is structured as a **Turborepo monorepo** with workspaces to optimize shared types and dependencies:

```
menticx/
├── apps/
│   └── web/                # 🌐 FRONTEND: Next.js 14 Web Application
│       ├── app/            # Next.js App Router (All Portal Interfaces)
│       │   ├── (student)/  # Student Portal routes (My Courses, Profile)
│       │   ├── dashboard/  # Teacher Dashboard routes (Course Builder, Tests, Queries)
│       │   ├── platform-admin/ # Master Platform Admin routes
│       │   └── login/      # Auth Login interface
│       ├── components/     # Reusable UI (HLS Video Player, MCQ Engine)
│       └── store/          # Redux Toolkit (RTK Query API Slices)
│
├── packages/               # ⚙️ BACKEND PACKAGES
│   ├── api/                # Express.js API Gateway (Server entry, Routes, Webhooks)
│   │   ├── src/config/     # Environment validations
│   │   ├── src/middleware/ # tenantGuard, authentication, CORS, rate limits
│   │   ├── src/routes/     # Domain API endpoints (orders, tests, progress, queries)
│   │   └── src/services/   # PDF Generator, S3 uploads, Razorpay, Redis
│   │
│   ├── db/                 # Database Package
│   │   ├── src/connection.ts # MongoDB connection settings
│   │   └── src/schemas/    # Mongoose schemas (Tenant, User, Course, Query, etc.)
│   │
│   └── shared/             # Shared Package
│       └── src/index.ts    # TypeScript definitions, Zod validation schemas
│
├── infra/                  # Infrastructure scripts (Docker Compose, Mongo Init)
└── README.md               # Quick-start manual
```

---

## 🚀 How to Run the Application

### 1. Prerequisite Installations
- **Node.js**: Version >= 18 (Tested on v18.20.8)
- **pnpm**: Version >= 9
- **MongoDB & Redis**: Running locally or via cloud clusters (e.g., MongoDB Atlas, Upstash Redis).

### 2. Startup Commands
From the project root directory, run:

```bash
# 1. Enable Corepack & Install all workspace dependencies
corepack enable
pnpm install

# 2. Build the shared packages (compiles TypeScript typings)
pnpm --filter @menticx/shared build
pnpm --filter @menticx/db build
pnpm --filter @menticx/api build

# 3. Launch Development Servers (API Gateway + Next.js App)
# This will launch Next.js on port 3000 and Express API on port 4000
pnpm dev
```

### 3. Local Subdomain Simulation
To simulate custom academy portals locally, map custom hosts in your system.
1. Open **Notepad** as Administrator.
2. Open `C:\Windows\System32\drivers\etc\hosts`.
3. Add the following lines:
   ```hosts
   127.0.0.1 john.localhost
   127.0.0.1 science.localhost
   127.0.0.1 academyos.com
   ```
4. Now, visit `http://john.localhost:3000` in your browser. Next.js middleware will automatically intercept `john` as the academy tenant slug.

---

## 💳 Razorpay Payments Integration

Menticx uses **Razorpay Standard Checkout** instead of Stripe. The payment flow is structured as follows:

```
[Student clicks Enroll] 
    → Backend (/api/orders/checkout) creates a Razorpay Order ID via API
    → Backend returns rzp_order_id & razorpayKeyId to frontend
    → Frontend loads Razorpay Checkout Modal (window.Razorpay)
    → Payment completed by student 
    → Frontend posts signatures to Backend (/api/orders/verify)
    → Signature verified via HMAC-SHA256 
    → Order marked completed & course access unlocked!
```

### Required `.env` Setup
Ensure your root `.env` (and `apps/web/.env`) contains your Razorpay keys:
```env
# Razorpay Credentials (Get from Razorpay Dashboard > Settings > API Keys)
RAZORPAY_KEY_ID=rzp_test_YourKeyIdHere
RAZORPAY_KEY_SECRET=YourKeySecretHere
```

---

## 🔑 Portals & Roles Credentials Workflow

The system enforces strict multi-tenant boundary checks. Here are the three portals and how they function:

### 1. Master Platform Admin (Global Oversight)
*   **Purpose:** The global SaaS owner dashboard. Used to monitor stats, allocate subscription limits, change tiers, and suspend malicious academies.
*   **Interface Location:** `http://localhost:3000/platform-admin`
*   **Database Seeding Script:** Run this command to seed the default credentials into MongoDB:
    ```bash
    pnpm --filter @menticx/api exec tsx src/scripts/seed-admin.ts
    ```
*   **Default Credentials:**
    - **Email:** `admin@academyos.com`
    - **Password:** `admin_secret_password_123`
*   **Safety Notice:** These routes use the `x-admin-key` header to authenticate platform-level operations.

### 2. Teachers (Academy Owners)
*   **Purpose:** Teachers manage their white-labeled academy: create courses, upload lessons, build MCQ tests, and answer student queries in the inbox.
*   **Interface Location:** `http://{subdomain}.localhost:3000/dashboard` (e.g. `http://john.localhost:3000/dashboard`)
*   **Access Workflow:**
    1. Visit the landing page of the subdomain (or register a new academy).
    2. Register/Login as an `academy_owner`.
    3. Click on **Instructor Dashboard** to configure courses.

### 3. Students
*   **Purpose:** Students purchase courses, watch HLS videos, take time-limited graded MCQ tests, download PDF reports, and post queries for doubts.
*   **Interface Location:** `http://{subdomain}.localhost:3000` (Main portal home)
*   **Access Workflow:**
    1. Visit `http://{subdomain}.localhost:3000/login` to sign in.
    2. Enrolled courses will display in the **My Portal** (`/my-courses`) panel.
    3. Clicking a course opens the unified player with curriculum sidebar, video streams, MCQ test modules, and query submit buttons.

---

## 🏛 Multi-Tenancy Architecture (How it Works)

1. **Subdomain Resolution:** Next.js `middleware.ts` intercepts the request header `host` (e.g. `john.localhost:3000`), extracts the slug (`john`), calls the backend to resolve the `tenant_id`, and attaches it to downstream requests as `x-tenant-id`.
2. **Database Isolation:** All collection schemas in MongoDB contain a `tenant_id` field with indexes. Every backend controller forces queries to filter by `{ tenant_id: req.tenantId }`.
3. **Session Scoping:** JWT authorization tokens are scoped per tenant. An authentication token issued by `john.academyos.com` will be rejected if sent to `sarah.academyos.com` because tenant IDs will mismatch during validation.
