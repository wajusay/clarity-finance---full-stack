import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../src/lib/prisma';
import { authenticate, setCORS } from '../../src/lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCORS(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  const userId = await authenticate(req, res);
  if (!userId) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });

  const { type = 'summary', period = 'month' } = req.query as Record<string, string>;

  try {
    const now = new Date();
    let gte: Date, lte: Date;
    if (period === 'month') { gte = new Date(now.getFullYear(), now.getMonth(), 1); lte = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59); }
    else if (period === 'quarter') { const q = Math.floor(now.getMonth() / 3); gte = new Date(now.getFullYear(), q * 3, 1); lte = new Date(now.getFullYear(), q * 3 + 3, 0, 23, 59, 59); }
    else { gte = new Date(now.getFullYear(), 0, 1); lte = new Date(now.getFullYear(), 11, 31, 23, 59, 59); }

    if (type === 'summary') {
      const [expenses, income, reviewCount] = await Promise.all([
        prisma.transaction.aggregate({ where: { userId, date: { gte, lte }, amount: { lt: 0 } }, _sum: { amount: true }, _count: true }),
        prisma.transaction.aggregate({ where: { userId, date: { gte, lte }, amount: { gt: 0 } }, _sum: { amount: true }, _count: true }),
        prisma.transaction.count({ where: { userId, needsReview: true } }),
      ]);
      return res.json({ period, totalSpent: expenses._sum.amount || 0, totalIncome: income._sum.amount || 0, netSavings: (income._sum.amount || 0) + (expenses._sum.amount || 0), expenseCount: expenses._count, incomeCount: income._count, reviewQueueCount: reviewCount });
    }

    if (type === 'categories') {
      const results = await prisma.transaction.groupBy({ by: ['categoryId'], where: { userId, date: { gte, lte }, amount: { lt: 0 } }, _sum: { amount: true }, _count: true, orderBy: { _sum: { amount: 'asc' } } });
      const catIds = results.map(r => r.categoryId).filter(Boolean) as string[];
      const cats = await prisma.category.findMany({ where: { id: { in: catIds } }, select: { id: true, name: true, color: true } });
      const catMap = new Map(cats.map(c => [c.id, c]));
      return res.json(results.map(r => ({ categoryId: r.categoryId, name: catMap.get(r.categoryId || '')?.name || 'Uncategorized', color: catMap.get(r.categoryId || '')?.color || '#64748B', total: Math.abs(r._sum.amount || 0), count: r._count })));
    }

    if (type === 'merchants') {
      const results = await prisma.transaction.groupBy({ by: ['normalizedMerchant'], where: { userId, date: { gte, lte }, amount: { lt: 0 } }, _sum: { amount: true }, _count: true, orderBy: { _sum: { amount: 'asc' } }, take: 10 });
      return res.json(results.map(r => ({ merchant: r.normalizedMerchant, total: Math.abs(r._sum.amount || 0), count: r._count })));
    }

    if (type === 'trends') {
      const txs = await prisma.transaction.findMany({ where: { userId, amount: { lt: 0 } }, select: { date: true, amount: true }, orderBy: { date: 'asc' } });
      const monthMap: Record<string, number> = {};
      for (const tx of txs) { const d = new Date(tx.date); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; monthMap[k] = (monthMap[k] || 0) + Math.abs(tx.amount); }
      return res.json(Object.entries(monthMap).sort().map(([month, total]) => ({ month, total: Math.round(total) })));
    }

    if (type === 'recurring') {
      const results = await prisma.transaction.groupBy({ by: ['recurringGroupId', 'normalizedMerchant', 'categoryId', 'subcategory'], where: { userId, isRecurring: true, amount: { lt: 0 }, recurringGroupId: { not: null } }, _avg: { amount: true }, _count: true });
      const catIds = results.map(r => r.categoryId).filter(Boolean) as string[];
      const cats = await prisma.category.findMany({ where: { id: { in: catIds } }, select: { id: true, name: true } });
      const catMap = new Map(cats.map(c => [c.id, c.name]));
      return res.json(results.map(r => ({ merchant: r.normalizedMerchant, category: catMap.get(r.categoryId || '') || 'Unknown', subcategory: r.subcategory, avgAmount: Math.abs(r._avg.amount || 0), count: r._count })));
    }

    res.status(400).json({ error: 'Invalid type' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}
