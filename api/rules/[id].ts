import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../src/lib/prisma';
import { authenticate, setCORS } from '../../src/lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCORS(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  const userId = await authenticate(req, res);
  if (!userId) return;

  if (req.method !== 'DELETE') return res.status(405).json({ error: 'DELETE only' });

  try {
    // Ensure the rule belongs to this user
    const rule = await prisma.rule.findFirst({ where: { id: req.query.id as string, userId } });
    if (!rule) return res.status(404).json({ error: 'Rule not found' });
    await prisma.rule.delete({ where: { id: rule.id } });
    res.json({ deleted: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}
