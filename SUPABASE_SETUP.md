# SEPARA — Supabase Auth & PostgreSQL Setup Guide

SEPARA uses **Supabase Auth** (`@supabase/supabase-js` + `@supabase/ssr`) for user sign-up, sign-in, email verification, and password re-authentication, paired with **Supabase PostgreSQL + Prisma** for storing all 11 relational tables.

---

## Step 1: Create Your Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and create a new project (e.g. `separa-prod`).
2. Save your **Database Password** cleanly.

## Step 2: Create All 11 Database Tables in Supabase
1. Open **Supabase Dashboard → SQL Editor → New Query**.
2. Copy the entire contents of [`supabase/migrations/001_separa_schema.sql`](./supabase/migrations/001_separa_schema.sql) and click **Run**.
3. This creates all 11 SEPARA tables (`User`, `Agent`, `AgentWallet`, `WalletPolicy`, `PolicyVersion`, `PaymentProposal`, `HumanApproval`, `Transaction`, `AuditEvent`, `APIKey`, `SecurityEvent`), foreign keys, unique constraints, Row Level Security (`RLS`) policies, and the automatic `auth.users -> public."User"` trigger.

> Alternatively, if running locally with `DATABASE_URL` pointing to Supabase Postgres, you can also run `npx prisma db push`.

## Step 3: Configure Auth Redirect URLs in Supabase
1. In **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL**: `https://your-vercel-domain.vercel.app` (or `http://localhost:3000` locally)
   - **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `https://your-vercel-domain.vercel.app/auth/callback`
2. *(Optional for instant sign-up without email clicks during testing)*:
   - Go to **Authentication → Providers → Email** and toggle **Confirm email** OFF if you want newly registered users to enter `/dashboard` immediately without clicking an email link. If left ON, SEPARA automatically handles the confirmation email flow via `/auth/callback`.

## Step 4: Copy Credentials into `.env` (Local) and Vercel Environment Variables
From **Supabase Dashboard → Project Settings → API** and **Project Settings → Database → Connect**:

```env
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..."
SUPABASE_SERVICE_ROLE_KEY="eyJ..."
DATABASE_URL="postgresql://postgres.YOUR_PROJECT_REF:YOUR_DB_PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres"

SEPARA_SESSION_SECRET="replace-with-32-byte-random-hex"
SEPARA_APPROVAL_HMAC_SECRET="replace-with-32-byte-random-hex"
SEPARA_SIGNER_MASTER_SEED="replace-with-32-byte-random-hex"
```

Add the exact same variables under **Vercel Dashboard → Project → Settings → Environment Variables**, then redeploy.

## Step 5: Sync Prisma Client
```bash
npx prisma generate
pnpm build
```
