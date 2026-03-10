# Clarity Finance

AI-powered personal finance insights. Upload bank CSVs, auto-categorize transactions, visualize spending.

**Stack:** React + Vercel Serverless Functions + Neon PostgreSQL + Prisma

**Cost:** $0/month (all free tiers)

## Deploy

See [DEPLOY.md](./DEPLOY.md) for the complete step-by-step guide.

**Quick version:**

1. Create a free database at [neon.tech](https://neon.tech)
2. `npm install` → `npx prisma db push` → `npm run db:seed`
3. Push to GitHub
4. Import into [Vercel](https://vercel.com/new), add `DATABASE_URL` + `DIRECT_DATABASE_URL`
5. Deploy — done

## Local Development

```bash
cp .env.example .env        # add your Neon URLs
npm install
npx prisma db push
npm run db:seed
npm run dev                  # http://localhost:5173
```

## API Endpoints

```
GET  /api/health
GET  /api/transactions?page=0&limit=50&search=...&category=...
GET  /api/transactions/:id
PUT  /api/transactions/:id   { categoryId, subcategory, createRule }
POST /api/transactions        { ids, categoryId }  (bulk edit)
GET  /api/categories
GET  /api/rules
POST /api/rules              { merchantMatch, assignedCategoryId, ... }
DEL  /api/rules/:id
GET  /api/insights?type=summary|categories|merchants|trends|recurring&period=month|quarter|year
```
