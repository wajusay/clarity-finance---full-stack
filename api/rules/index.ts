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
      const rules = await prisma.rule.findMany({
        where: { userId },
        include: { assignedCategory: { select: { id: true, name: true } } },
        orderBy: { priority: 'desc' },
      });
      return res.json(rules);
    }

    if (req.method === 'POST') {
      const { merchantMatch, descriptionMatch, assignedCategoryId, assignedSubcategory, priority = 10 } = req.body;
      const rule = await prisma.rule.create({ data: { userId, merchantMatch, descriptionMatch, assignedCategoryId, assignedSubcategory, priority } });

      let retroactive = 0;
      const match = merchantMatch?.toLowerCase() || descriptionMatch?.toLowerCase();
      if (match) {
        const where: any = { userId, categorizationSource: { not: 'user' }, confidenceScore: { lt: 0.92 } };
        if (merchantMatch) where.normalizedMerchant = { contains: merchantMatch, mode: 'insensitive' };
        if (descriptionMatch) where.originalDescription = { contains: descriptionMatch, mode: 'insensitive' };
        const result = await prisma.transaction.updateMany({
          where,
          data: { categoryId: assignedCategoryId, subcategory: assignedSubcategory || null, confidenceScore: 0.95, categorizationSource: 'rule', categorizationReason: `Rule: "${match}"`, needsReview: false },
        });
        retroactive = result.count;
      }

      return res.json({ rule, retroactiveUpdates: retroactive });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}
