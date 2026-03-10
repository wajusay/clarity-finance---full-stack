import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../src/lib/prisma';
import { authenticate, setCORS } from '../../src/lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCORS(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  const userId = await authenticate(req, res);
  if (!userId) return;

  try {
    if (req.method === 'GET') {
      const { page = '0', limit = '50', search, category, confidence, account, status, dateFrom, dateTo, sortField = 'date', sortDir = 'desc' } = req.query as Record<string, string>;
      const where: any = { userId };
      if (search) where.OR = [{ normalizedMerchant: { contains: search, mode: 'insensitive' } }, { originalDescription: { contains: search, mode: 'insensitive' } }];
      if (category) where.categoryId = category;
      if (confidence === 'high') where.confidenceScore = { gte: 0.8 };
      if (confidence === 'medium') where.confidenceScore = { gte: 0.5, lt: 0.8 };
      if (confidence === 'low') where.confidenceScore = { lt: 0.5 };
      if (account) where.accountId = account;
      if (status === 'reviewed') where.reviewedAt = { not: null };
      if (status === 'unreviewed') where.reviewedAt = null;
      if (status === 'needs_review') where.needsReview = true;
      if (dateFrom) where.date = { ...(where.date || {}), gte: new Date(dateFrom) };
      if (dateTo) where.date = { ...(where.date || {}), lte: new Date(dateTo) };

      const orderBy: any = {};
      const valid = ['date', 'amount', 'normalizedMerchant', 'confidenceScore'];
      if (valid.includes(sortField)) orderBy[sortField] = sortDir === 'asc' ? 'asc' : 'desc';
      else orderBy.date = 'desc';

      const skip = parseInt(page) * parseInt(limit);
      const take = parseInt(limit);
      const [data, total] = await Promise.all([
        prisma.transaction.findMany({ where, orderBy, skip, take, include: { category: { select: { id: true, name: true, color: true } }, account: { select: { id: true, name: true } } } }),
        prisma.transaction.count({ where }),
      ]);
      return res.json({ data, pagination: { page: parseInt(page), limit: parseInt(limit), total, totalPages: Math.ceil(total / take) } });
    }

    if (req.method === 'POST') {
      const { ids, categoryId, subcategory } = req.body;
      if (!ids?.length || !categoryId) return res.status(400).json({ error: 'ids and categoryId required' });
      const result = await prisma.transaction.updateMany({
        where: { id: { in: ids }, userId },
        data: { categoryId, subcategory: subcategory || null, confidenceScore: 1.0, categorizationSource: 'user', categorizationReason: 'Bulk edit', needsReview: false, reviewedAt: new Date() },
      });
      return res.json({ updated: result.count });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}
