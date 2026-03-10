import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../src/lib/prisma';
import { authenticate, setCORS } from '../../src/lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCORS(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  const userId = await authenticate(req, res);
  if (!userId) return;

  const { id } = req.query;
  if (!id || typeof id !== 'string') return res.status(400).json({ error: 'Missing id' });

  try {
    if (req.method === 'GET') {
      const tx = await prisma.transaction.findFirst({ where: { id, userId }, include: { category: true, account: true } });
      if (!tx) return res.status(404).json({ error: 'Not found' });
      return res.json(tx);
    }

    if (req.method === 'PUT') {
      const { categoryId, subcategory, createRule, action } = req.body;

      if (action === 'approve') {
        const updated = await prisma.transaction.updateMany({ where: { id, userId }, data: { needsReview: false, reviewedAt: new Date() } });
        return res.json({ approved: updated.count > 0 });
      }

      if (categoryId) {
        const existing = await prisma.transaction.findFirst({ where: { id, userId } });
        if (!existing) return res.status(404).json({ error: 'Not found' });

        const updated = await prisma.transaction.update({
          where: { id },
          data: { categoryId, subcategory: subcategory || null, confidenceScore: 1.0, categorizationSource: 'user', categorizationReason: 'Manually categorized', needsReview: false, reviewedAt: new Date() },
        });

        // Correction history for Layer 2
        await prisma.correctionHistory.upsert({
          where: { userId_normalizedMerchant: { userId, normalizedMerchant: existing.normalizedMerchant } },
          create: { userId, normalizedMerchant: existing.normalizedMerchant, categoryId, subcategory: subcategory || null },
          update: { categoryId, subcategory: subcategory || null, correctionCount: { increment: 1 }, lastCorrectedAt: new Date() },
        });

        if (createRule) {
          await prisma.rule.create({ data: { userId, merchantMatch: existing.normalizedMerchant.toLowerCase(), assignedCategoryId: categoryId, assignedSubcategory: subcategory || null, priority: 10 } });
          await prisma.transaction.updateMany({
            where: { userId, normalizedMerchant: { contains: existing.normalizedMerchant, mode: 'insensitive' }, categorizationSource: { not: 'user' }, confidenceScore: { lt: 0.92 } },
            data: { categoryId, subcategory: subcategory || null, confidenceScore: 0.95, categorizationSource: 'rule', categorizationReason: `Rule: "${existing.normalizedMerchant}"`, needsReview: false },
          });
        }

        return res.json(updated);
      }

      return res.status(400).json({ error: 'Provide categoryId or action' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}
