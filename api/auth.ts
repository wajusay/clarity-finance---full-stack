import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';
import { signToken, setCORS } from '../src/lib/auth';

// POST /api/auth  { action: "register"|"login", email, password, name? }
export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCORS(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const { action, email, password, name } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  if (!email.includes('@') || email.length < 5) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  try {
    // ── REGISTER ──
    if (action === 'register') {
      const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash,
          name: name || null,
        },
      });

      // Seed default categories for the new user
      await seedDefaultCategories(user.id);

      const token = signToken(user.id, user.email);
      return res.status(201).json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    }

    // ── LOGIN ──
    if (action === 'login') {
      const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = signToken(user.id, user.email);
      return res.json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    }

    return res.status(400).json({ error: 'action must be "register" or "login"' });
  } catch (err: any) {
    console.error('Auth error:', err);
    return res.status(500).json({ error: 'Authentication failed' });
  }
}

// ── Seed default categories for a new user ──
async function seedDefaultCategories(userId: string) {
  const CATS = [
    { name:"Housing",          icon:"Home",         color:"#38BDF8", subs:["Rent","Mortgage","Repairs","HOA"] },
    { name:"Utilities",        icon:"Zap",          color:"#34D399", subs:["Electric","Gas","Water","Internet","Phone"] },
    { name:"Food",             icon:"Utensils",     color:"#FBBF24", subs:["Groceries","Restaurants","Fast Food","Coffee Shops","Delivery"] },
    { name:"Transportation",   icon:"Car",          color:"#F87171", subs:["Gas","Parking","Public Transit","Rideshare","Maintenance"] },
    { name:"Shopping",         icon:"ShoppingCart",  color:"#A78BFA", subs:["Clothing","Electronics","Home Goods","Online Shopping"] },
    { name:"Subscriptions",    icon:"Tv",           color:"#F472B6", subs:["Streaming","Software","Memberships","News"] },
    { name:"Travel",           icon:"Plane",        color:"#2DD4BF", subs:["Flights","Hotels","Car Rental","Activities"] },
    { name:"Health",           icon:"Heart",        color:"#FB923C", subs:["Doctor","Pharmacy","Dental","Vision","Fitness"] },
    { name:"Entertainment",    icon:"Film",         color:"#818CF8", subs:["Movies","Concerts","Games","Sports"] },
    { name:"Income",           icon:"DollarSign",   color:"#4ADE80", subs:["Salary","Freelance","Interest","Refunds","Other"] },
    { name:"Transfers",        icon:"RefreshCw",    color:"#67E8F9", subs:["Bank Transfer","Investment","Savings"] },
    { name:"Fees",             icon:"AlertTriangle",color:"#FCA5A5", subs:["Bank Fees","ATM Fees","Late Fees"] },
    { name:"Insurance",        icon:"Shield",       color:"#C084FC", subs:["Health","Auto","Home","Life"] },
    { name:"Personal Care",    icon:"Scissors",     color:"#F9A8D4", subs:["Haircut","Spa","Cosmetics"] },
    { name:"Education",        icon:"GraduationCap",color:"#22D3EE", subs:["Tuition","Books","Courses"] },
    { name:"Gifts & Donations",icon:"Gift",         color:"#FDE047", subs:["Gifts","Charity","Donations"] },
    { name:"Business",         icon:"Briefcase",    color:"#86EFAC", subs:["Office Supplies","Software","Travel","Meals"] },
    { name:"Uncategorized",    icon:"Hash",         color:"#64748B", subs:[] },
  ];

  for (let i = 0; i < CATS.length; i++) {
    const c = CATS[i];
    const parent = await prisma.category.create({
      data: { userId, name: c.name, icon: c.icon, color: c.color, sortOrder: i, isSystem: true },
    });
    for (let j = 0; j < c.subs.length; j++) {
      await prisma.category.create({
        data: { userId, name: c.subs[j], parentId: parent.id, sortOrder: j, isSystem: true },
      });
    }
  }

  // Seed default rules
  const RULES = [
    { m:"amazon", cat:"Shopping", sub:"Online Shopping" },
    { m:"netflix", cat:"Subscriptions", sub:"Streaming" },
    { m:"spotify", cat:"Subscriptions", sub:"Streaming" },
    { m:"uber eats", cat:"Food", sub:"Delivery" },
    { m:"starbucks", cat:"Food", sub:"Coffee Shops" },
    { m:"shell", cat:"Transportation", sub:"Gas" },
    { m:"costco", cat:"Food", sub:"Groceries" },
    { m:"trader joe", cat:"Food", sub:"Groceries" },
    { m:"whole foods", cat:"Food", sub:"Groceries" },
    { m:"walmart", cat:"Shopping", sub:"Home Goods" },
    { m:"target", cat:"Shopping", sub:"Home Goods" },
    { m:"lyft", cat:"Transportation", sub:"Rideshare" },
    { m:"doordash", cat:"Food", sub:"Delivery" },
    { m:"comcast", cat:"Utilities", sub:"Internet" },
    { m:"t-mobile", cat:"Utilities", sub:"Phone" },
    { m:"planet fitness", cat:"Health", sub:"Fitness" },
    { m:"geico", cat:"Insurance", sub:"Auto" },
    { m:"cvs", cat:"Health", sub:"Pharmacy" },
  ];

  // Build category name→id map
  const cats = await prisma.category.findMany({ where: { userId, parentId: null } });
  const catMap = new Map(cats.map(c => [c.name, c.id]));

  for (const r of RULES) {
    const catId = catMap.get(r.cat);
    if (catId) {
      await prisma.rule.create({
        data: { userId, merchantMatch: r.m, assignedCategoryId: catId, assignedSubcategory: r.sub, priority: 10 },
      });
    }
  }
}
