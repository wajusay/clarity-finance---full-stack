import { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

const CATEGORIES = [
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

const RULES = [
  { m:"amazon",     cat:"Shopping",      sub:"Online Shopping" },
  { m:"netflix",    cat:"Subscriptions", sub:"Streaming" },
  { m:"spotify",    cat:"Subscriptions", sub:"Streaming" },
  { m:"uber eats",  cat:"Food",          sub:"Delivery" },
  { m:"starbucks",  cat:"Food",          sub:"Coffee Shops" },
  { m:"shell",      cat:"Transportation",sub:"Gas" },
  { m:"costco",     cat:"Food",          sub:"Groceries" },
  { m:"trader joe", cat:"Food",          sub:"Groceries" },
  { m:"whole foods",cat:"Food",          sub:"Groceries" },
  { m:"walmart",    cat:"Shopping",      sub:"Home Goods" },
  { m:"target",     cat:"Shopping",      sub:"Home Goods" },
  { m:"lyft",       cat:"Transportation",sub:"Rideshare" },
  { m:"comcast",    cat:"Utilities",     sub:"Internet" },
  { m:"t-mobile",   cat:"Utilities",     sub:"Phone" },
  { m:"planet fitness",cat:"Health",     sub:"Fitness" },
  { m:"geico",      cat:"Insurance",     sub:"Auto" },
  { m:"doordash",   cat:"Food",          sub:"Delivery" },
  { m:"cvs",        cat:"Health",        sub:"Pharmacy" },
];

const TXS = [
  { d:"AMZN Mktp US*XX42K3",       m:"Amazon",         c:"Shopping",      s:"Online Shopping", a:[-29.99,-54.99,-89.99,-12.49], r:false },
  { d:"NETFLIX.COM",                 m:"Netflix",        c:"Subscriptions", s:"Streaming",      a:[-15.99], r:true },
  { d:"SPOTIFY USA",                 m:"Spotify",        c:"Subscriptions", s:"Streaming",      a:[-10.99], r:true },
  { d:"STARBUCKS STORE #4221",       m:"Starbucks",      c:"Food",          s:"Coffee Shops",   a:[-5.75,-6.42,-4.95], r:false },
  { d:"POS DEBIT SHELL OIL 5744",    m:"Shell",          c:"Transportation",s:"Gas",            a:[-45,-52.37,-61.15], r:false },
  { d:"COSTCO WHSE #1142",           m:"Costco",         c:"Food",          s:"Groceries",      a:[-142.87,-98.34,-215.61], r:false },
  { d:"TRADER JOE'S #218",           m:"Trader Joe's",   c:"Food",          s:"Groceries",      a:[-42.18,-58.92,-71.23], r:false },
  { d:"COMCAST CABLE COMM",           m:"Comcast/Xfinity",c:"Utilities",    s:"Internet",       a:[-89.99], r:true },
  { d:"T-MOBILE PAYMENT",            m:"T-Mobile",       c:"Utilities",     s:"Phone",          a:[-75], r:true },
  { d:"PLANET FITNESS",              m:"Planet Fitness",  c:"Health",        s:"Fitness",        a:[-24.99], r:true },
  { d:"ACH DIRECT DEPOSIT ACME CORP",m:"ACME Corp",      c:"Income",        s:"Salary",         a:[3250], r:true },
  { d:"APT RENT PAYMENT",            m:"Apartment Rent",  c:"Housing",       s:"Rent",           a:[-1850], r:true },
  { d:"EDISON ELECTRIC",             m:"Edison Electric", c:"Utilities",     s:"Electric",       a:[-95.42,-110.87], r:true },
  { d:"INSURANCE PREMIUM GEICO",     m:"GEICO",          c:"Insurance",     s:"Auto",           a:[-145], r:true },
  { d:"UBER EATS *ORDER",            m:"Uber Eats",      c:"Food",          s:"Delivery",       a:[-18.42,-24.67,-31.22], r:false },
  { d:"LYFT *RIDE",                  m:"Lyft",           c:"Transportation",s:"Rideshare",      a:[-14.50,-22.30], r:false },
  { d:"TARGET 0292",                  m:"Target",         c:"Shopping",      s:"Home Goods",     a:[-34.99,-67.42], r:false },
  { d:"DELTA AIR LINES",             m:"Delta Airlines",  c:"Travel",        s:"Flights",        a:[-342,-489], r:false },
  { d:"ACH TRANSFER SAVINGS",        m:"Savings Transfer",c:"Transfers",    s:"Savings",        a:[-500], r:true },
];

async function seed() {
  console.log('🌱 Seeding...');

  // User
  const user = await prisma.user.upsert({
    where: { email: 'demo@clarity.finance' },
    update: {},
    create: { email: 'demo@clarity.finance', passwordHash: '$2b$10$demo', name: 'Demo User' },
  });

  // Accounts
  const accts = await Promise.all([
    prisma.account.create({ data: { userId: user.id, name: 'Chase Checking', type: 'checking', institution: 'Chase' } }),
    prisma.account.create({ data: { userId: user.id, name: 'Amex Gold', type: 'credit', institution: 'Amex' } }),
  ]);

  // Categories
  const catMap: Record<string, string> = {};
  for (let i = 0; i < CATEGORIES.length; i++) {
    const c = CATEGORIES[i];
    const parent = await prisma.category.create({
      data: { name: c.name, icon: c.icon, color: c.color, sortOrder: i, isSystem: true },
    });
    catMap[c.name] = parent.id;
    for (const sub of c.subs) {
      await prisma.category.create({
        data: { name: sub, parentId: parent.id, sortOrder: c.subs.indexOf(sub), isSystem: true },
      });
    }
  }

  // Rules
  for (const r of RULES) {
    if (catMap[r.cat]) {
      await prisma.rule.create({
        data: { userId: user.id, merchantMatch: r.m, assignedCategoryId: catMap[r.cat], assignedSubcategory: r.sub, priority: 10 },
      });
    }
  }

  // Transactions
  let count = 0;
  const sources = ['rule','rule','rule','history','ai'];
  for (let mo = 0; mo < 12; mo++) {
    for (const t of TXS) {
      const n = t.r ? 1 : (Math.random() < 0.3 ? 0 : Math.random() < 0.6 ? 1 : 2);
      for (let i = 0; i < n; i++) {
        const day = t.r ? Math.floor(Math.random()*5)+1 : Math.floor(Math.random()*28)+1;
        const date = new Date(2025, mo, day);
        if (date > new Date()) continue;
        const amt = t.a[Math.floor(Math.random()*t.a.length)];
        const src = t.r ? 'rule' : sources[Math.floor(Math.random()*sources.length)];
        const conf = src==='rule'?0.92+Math.random()*0.08:src==='history'?0.75+Math.random()*0.15:0.25+Math.random()*0.45;
        const hash = createHash('sha256').update(`${date.toISOString().split('T')[0]}|${t.d}|${amt}`).digest('hex');

        await prisma.transaction.create({
          data: {
            userId: user.id, accountId: accts[Math.floor(Math.random()*accts.length)].id,
            date, originalDescription: t.d, normalizedMerchant: t.m,
            amount: amt, transactionType: amt > 0 ? 'credit' : 'debit',
            categoryId: catMap[t.c] || null, subcategory: t.s,
            confidenceScore: parseFloat(conf.toFixed(2)), categorizationSource: src,
            categorizationReason: src==='rule'?`Rule: "${t.m}"`:src==='history'?'History':'AI suggestion',
            needsReview: conf < 0.6, reviewedAt: conf >= 0.7 ? new Date() : null,
            isRecurring: t.r, recurringGroupId: t.r ? t.m : null, dedupeHash: hash,
          },
        });
        count++;
      }
    }
  }
  console.log(`✅ Seeded: 1 user, ${Object.keys(catMap).length} categories, ${RULES.length} rules, ${count} transactions`);
}

seed().catch(console.error).finally(() => prisma.$disconnect());
