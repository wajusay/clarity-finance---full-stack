# Clarity Finance — Free Deployment Guide
# Vercel (frontend + API) + Neon (PostgreSQL) = $0/month

Everything runs on free tiers. No credit card required for either service.

---

## What You're Setting Up

```
Your Computer
     │
     │  git push
     ▼
┌─ GitHub ──────────────────────────────────┐
│  clarity-finance repo                      │
└────────────┬──────────────────────────────┘
             │ auto-deploy
             ▼
┌─ Vercel (FREE) ──────────────────────────┐
│                                           │
│  React Frontend    →  /api/* serverless   │
│  (static files)       (Node.js functions) │
│                            │              │
│                            ▼              │
│                    ┌──────────────┐       │
│                    │  Neon (FREE) │       │
│                    │  PostgreSQL  │       │
│                    │  0.5 GB      │       │
│                    └──────────────┘       │
└───────────────────────────────────────────┘
```

**Free tier limits (more than enough for your use case):**

| Service | Free Tier |
|---------|-----------|
| Vercel | 100 GB bandwidth, 100 hrs serverless/month |
| Neon | 0.5 GB storage, 190 hrs compute/month, always-on |

---

## Step 1: Create a Neon Database (3 minutes)

### 1a. Sign Up for Neon

1. Go to **https://neon.tech**
2. Click **"Sign Up"**
3. Choose **"Continue with GitHub"** (easiest)
4. Authorize Neon

### 1b. Create a Project

1. You'll land on the Neon dashboard
2. Click **"New Project"** (or one is auto-created)
3. Settings:
   - **Project name:** `clarity-finance`
   - **Postgres version:** 16 (default)
   - **Region:** pick the closest to you (e.g., `US East (Ohio)`)
4. Click **"Create Project"**

### 1c. Copy Your Connection Strings

After creation, Neon shows a **"Connection Details"** panel.

1. In the **"Connection string"** dropdown, select **"Prisma"**
2. You'll see two URLs:

```
# Pooled connection (for serverless — used as DATABASE_URL)
postgresql://username:password@ep-cool-name-123.us-east-2.aws.neon.tech/neondb?sslmode=require&pgbouncer=true

# Direct connection (for migrations — used as DIRECT_DATABASE_URL)
postgresql://username:password@ep-cool-name-123.us-east-2.aws.neon.tech/neondb?sslmode=require
```

3. **Copy both URLs** — save them in a text file for now. You'll need them
   in Steps 3 and 4.

**Important:** The pooled URL has `&pgbouncer=true` at the end. The direct
URL does not. Keep them separate.

---

## Step 2: Prepare the Project (5 minutes)

### 2a. Unzip the Project

Unzip `clarity-fullstack.zip`. You'll get a folder with:

```
clarity-fullstack/
├── api/                  ← Serverless API routes
│   ├── health.ts
│   ├── transactions/
│   ├── categories/
│   ├── rules/
│   └── insights/
├── prisma/
│   ├── schema.prisma     ← Database schema
│   └── seed.ts           ← Sample data
├── src/
│   ├── App.jsx           ← React frontend
│   ├── main.jsx
│   └── lib/prisma.ts     ← Database client
├── index.html
├── package.json
├── vercel.json
└── .env.example
```

### 2b. Install Dependencies

Open a terminal in the `clarity-fullstack` folder:

```bash
cd clarity-fullstack
npm install
```

Takes 30–60 seconds.

### 2c. Set Up Environment Variables Locally

```bash
cp .env.example .env
```

Open `.env` in any text editor and paste your Neon URLs:

```
DATABASE_URL="postgresql://username:password@ep-cool-name-123.us-east-2.aws.neon.tech/neondb?sslmode=require&pgbouncer=true"
DIRECT_DATABASE_URL="postgresql://username:password@ep-cool-name-123.us-east-2.aws.neon.tech/neondb?sslmode=require"
```

Replace the placeholder URLs with the real ones you copied in Step 1c.

### 2d. Create the Database Tables

```bash
npx prisma db push
```

You'll see:
```
🚀  Your database is now in sync with your Prisma schema.
```

This creates all the tables in your Neon database.

### 2e. Seed with Sample Data (Optional)

Seeding loads a demo account with sample transactions for testing.
**You don't need to seed** — when you register through the app, your account
automatically gets default categories and rules.

To seed demo data anyway:

```bash
npm run db:seed
```

You'll see:
```
🌱 Seeding...
✅ Seeded: 1 user, 18 categories, 18 rules, ~250 transactions
```

### 2f. Verify (Optional)

View your data in Neon's SQL editor:
1. Go to Neon dashboard → your project → **"SQL Editor"** tab
2. Run: `SELECT COUNT(*) FROM transactions;`
3. You should see ~250 rows

Or use Prisma Studio:
```bash
npx prisma studio
```
Opens a browser UI at `localhost:5555` where you can browse all your data.

---

## Step 3: Push to GitHub (3 minutes)

### 3a. Create a GitHub Repository

1. Go to **https://github.com/new**
2. **Repository name:** `clarity-finance`
3. **Visibility:** Public or Private (both work)
4. **Do NOT** add README, .gitignore, or license
5. Click **"Create repository"**

### 3b. Push Your Code

```bash
git init
git add .
git commit -m "Clarity Finance — full-stack MVP"
git remote add origin https://github.com/YOUR_USERNAME/clarity-finance.git
git branch -M main
git push -u origin main
```

**Important:** The `.gitignore` file excludes `.env` so your database
passwords never go to GitHub.

---

## Step 4: Deploy to Vercel (5 minutes)

### 4a. Import the Project

1. Go to **https://vercel.com/new**
2. Find and click **"Import"** next to your `clarity-finance` repo

### 4b. Add Environment Variables

Before clicking Deploy, scroll down to **"Environment Variables"** and add:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Your **pooled** Neon URL (the one with `&pgbouncer=true`) |
| `DIRECT_DATABASE_URL` | Your **direct** Neon URL (without pgbouncer) |
| `JWT_SECRET` | A random string — generate one by running `openssl rand -hex 32` in your terminal |

Click **"Add"** after each one.

To paste them:
1. Click the **Key** field, type `DATABASE_URL`
2. Click the **Value** field, paste the URL
3. Click **"Add"**
4. Repeat for `DIRECT_DATABASE_URL` and `JWT_SECRET`

**Important:** The `JWT_SECRET` secures your login tokens. Use a long
random string (the `openssl` command above generates a good one). If you
don't have `openssl`, just type 32+ random characters.

### 4c. Verify Build Settings

Vercel should auto-detect:
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

You shouldn't need to change anything.

### 4d. Click Deploy

Click the **"Deploy"** button. Wait ~90 seconds.

The build log should end with:
```
✓ built in X.XXs
Serverless Functions:
  api/health.ts
  api/transactions/index.ts
  api/transactions/[id].ts
  api/categories/index.ts
  api/rules/index.ts
  api/rules/[id].ts
  api/insights/index.ts

Build Completed in XXs
```

### 4e. Your App is Live

Vercel gives you a URL like:
```
https://clarity-finance-abc123.vercel.app
```

**Test the API:**
Open in your browser:
```
https://clarity-finance-abc123.vercel.app/api/health
```

You should see:
```json
{"status":"ok","timestamp":"2025-03-10T..."}
```

**Test the insights endpoint:**
```
https://clarity-finance-abc123.vercel.app/api/insights?type=summary&period=year
```

You should see spending totals from your seeded data.

**The frontend** at the root URL shows the React app with the in-memory
demo data (same as Phase 1). Connecting it to the live API is the next
evolution step.

---

## Step 5: Verify Everything Works

### 5a. Test the API Endpoints

Open each of these in your browser (replace the domain):

```
/api/health                              → {"status":"ok",...}
/api/insights?type=summary&period=year   → spending/income totals
/api/insights?type=categories&period=year → category breakdown
/api/insights?type=merchants&period=year  → top merchants
/api/insights?type=trends                 → monthly spending chart data
/api/insights?type=recurring              → recurring expenses
/api/transactions?limit=5                 → first 5 transactions
/api/categories                           → category tree
/api/rules                                → categorization rules
```

### 5b. Test the Frontend

Go to your Vercel URL root. The React app loads with seeded sample data
and all features work: dashboard, import, transactions, review, rules,
exports.

---

## Future: Connect Frontend to Live API

The React app currently uses in-memory data. When you're ready to connect
it to the live API (so data persists across page refreshes), you'll swap
the in-memory state with `fetch()` calls to your `/api/*` endpoints. The
API is already built and running — you just need to wire the React
components to use it instead of local state.

---

## Updating the App

After any code change:

```bash
git add .
git commit -m "describe your change"
git push
```

Vercel automatically rebuilds and redeploys in ~60 seconds. Zero downtime.

---

## Managing Your Database

### View data in Neon
Neon dashboard → SQL Editor → run queries

### View data with Prisma Studio
```bash
npx prisma studio
```

### Reset everything (delete all data and re-seed)
```bash
npx prisma db push --force-reset
npm run db:seed
```

### Add new tables / modify schema
1. Edit `prisma/schema.prisma`
2. Run `npx prisma db push`
3. Commit and push

---

## Cost Summary

| Service | Limit | Cost |
|---------|-------|------|
| **Vercel** | 100 GB bandwidth, 100 hrs serverless | **$0** |
| **Neon** | 0.5 GB storage, 190 compute hours | **$0** |
| **GitHub** | Unlimited public repos | **$0** |
| **Total** | | **$0/month** |

For a few friends and testers, you'll never hit these limits.

---

## Troubleshooting

### "PrismaClientInitializationError: Can't reach database server"
→ Check that `DATABASE_URL` is set correctly in Vercel Environment Variables.
   Make sure it includes `?sslmode=require`.

### "Function timeout" on API routes
→ Neon's free tier has cold starts (~1-2s). First request after idle may be
   slow but subsequent requests are fast. Enable Neon's "Autosuspend delay"
   to 5 minutes to reduce cold starts.

### "prisma: command not found" when seeding
→ Run `npm install` first. Prisma is installed as a dev dependency.

### API returns 500 errors
→ Check Vercel's function logs: Dashboard → Project → **Functions** tab →
   click any function → **View Logs**.

### Data doesn't appear after seeding
→ Make sure you seeded with the same `DATABASE_URL` that Vercel uses.
   The `.env` file is for local use; Vercel uses the environment variables
   you set in the dashboard.
