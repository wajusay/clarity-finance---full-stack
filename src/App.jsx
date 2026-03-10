import { useState, useEffect, useCallback, useMemo, useRef, createContext, useContext } from "react";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Area, AreaChart, Legend
} from "recharts";
import {
  Upload, Search, ChevronDown, ChevronRight, ChevronLeft, Check, X,
  Edit3, Plus, Trash2, Download, AlertTriangle, CheckCircle, ArrowUpRight,
  ArrowDownRight, LayoutDashboard, FileText, List, ClipboardCheck, BookOpen,
  FileDown, CreditCard, DollarSign, ChevronUp, RefreshCw, Sparkles,
  Link2, Wallet, Building, ExternalLink, Info, Eye, XCircle,
  Lock, LogOut, Mail, KeyRound, User as UserIcon, Loader2
} from "lucide-react";

/*
╔══════════════════════════════════════════════════════════════════════╗
║  CLARITY — AI-Powered Personal Finance Insights                     ║
║                                                                      ║
║  Architecture:                                                       ║
║  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐          ║
║  │  UI Layer   │→ │ Service Layer│→ │  Data / Storage    │          ║
║  │ (React)     │  │ (abstract)   │  │  (in-memory→DB)    │          ║
║  └─────────────┘  └──────────────┘  └───────────────────┘          ║
║                          ↓                                           ║
║              ┌───────────────────────┐                              ║
║              │ Integration Points    │                              ║
║              │ • AI Categorization   │                              ║
║              │ • Plaid / MX / Finicity│                             ║
║              │ • Export Formats       │                              ║
║              └───────────────────────┘                              ║
╚══════════════════════════════════════════════════════════════════════╝
*/

// ═══════════════════════════════════════════════════════════
// §1 — DESIGN SYSTEM
// ═══════════════════════════════════════════════════════════
const T = {
  bg: "#0A0E19", surface: "#111827", surfaceAlt: "#1A2035",
  border: "#1F2937", borderLight: "#2D3B52",
  text: "#F1F5F9", textMuted: "#94A3B8", textDim: "#64748B",
  accent: "#38BDF8", accentSoft: "#38BDF815",
  green: "#34D399", greenSoft: "#34D39915",
  red: "#F87171", redSoft: "#F8717115",
  amber: "#FBBF24", amberSoft: "#FBBF2415",
  purple: "#A78BFA", purpleSoft: "#A78BFA15",
  pink: "#F472B6", teal: "#2DD4BF",
};

const CAT_COLORS = [
  "#38BDF8","#34D399","#FBBF24","#F87171","#A78BFA","#F472B6","#2DD4BF",
  "#FB923C","#818CF8","#E879F9","#4ADE80","#F9A8D4","#67E8F9","#FCA5A5",
  "#C084FC","#22D3EE","#FDE047","#86EFAC"
];

// ═══════════════════════════════════════════════════════════
// §2 — DATA MODELS & DEFAULTS
// ═══════════════════════════════════════════════════════════
const CATEGORIES = [
  { id:1,  name:"Housing",          subs:["Rent","Mortgage","Repairs","HOA"] },
  { id:2,  name:"Utilities",        subs:["Electric","Gas","Water","Internet","Phone"] },
  { id:3,  name:"Food",             subs:["Groceries","Restaurants","Fast Food","Coffee Shops","Delivery"] },
  { id:4,  name:"Transportation",   subs:["Gas","Parking","Public Transit","Rideshare","Maintenance"] },
  { id:5,  name:"Shopping",         subs:["Clothing","Electronics","Home Goods","Online Shopping"] },
  { id:6,  name:"Subscriptions",    subs:["Streaming","Software","Memberships","News"] },
  { id:7,  name:"Travel",           subs:["Flights","Hotels","Car Rental","Activities"] },
  { id:8,  name:"Health",           subs:["Doctor","Pharmacy","Dental","Vision","Fitness"] },
  { id:9,  name:"Entertainment",    subs:["Movies","Concerts","Games","Sports"] },
  { id:10, name:"Income",           subs:["Salary","Freelance","Interest","Refunds","Other"] },
  { id:11, name:"Transfers",        subs:["Bank Transfer","Investment","Savings"] },
  { id:12, name:"Fees",             subs:["Bank Fees","ATM Fees","Late Fees","Service Charges"] },
  { id:13, name:"Insurance",        subs:["Health","Auto","Home","Life"] },
  { id:14, name:"Personal Care",    subs:["Haircut","Spa","Cosmetics"] },
  { id:15, name:"Education",        subs:["Tuition","Books","Courses","Supplies"] },
  { id:16, name:"Gifts & Donations",subs:["Gifts","Charity","Donations"] },
  { id:17, name:"Business",         subs:["Office Supplies","Software","Travel","Meals"] },
  { id:18, name:"Uncategorized",    subs:[] },
];

const catName = id => CATEGORIES.find(c => c.id === id)?.name || "Unknown";
const catObj  = id => CATEGORIES.find(c => c.id === id);
const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

// ═══════════════════════════════════════════════════════════
// §3 — SERVICE LAYER (abstracted for future backend swap)
// ═══════════════════════════════════════════════════════════

// ── 3a. Merchant Normalization Service ──
const MERCHANT_MAP = {
  "amzn mktp":"Amazon","amazon.com":"Amazon","amzn":"Amazon",
  "netflix":"Netflix","spotify":"Spotify","hulu":"Hulu","disney+":"Disney+",
  "uber eats":"Uber Eats","uber":"Uber","lyft":"Lyft",
  "starbucks":"Starbucks","sbux":"Starbucks",
  "shell oil":"Shell","shell":"Shell","chevron":"Chevron","exxon":"Exxon",
  "walmart":"Walmart","wal-mart":"Walmart","target":"Target",
  "costco":"Costco","trader joe":"Trader Joe's","whole foods":"Whole Foods",
  "doordash":"DoorDash","grubhub":"Grubhub",
  "comcast":"Comcast/Xfinity","t-mobile":"T-Mobile","att":"AT&T","verizon":"Verizon",
  "cvs":"CVS Pharmacy","walgreens":"Walgreens",
  "planet fitness":"Planet Fitness",
  "chipotle":"Chipotle","mcdonalds":"McDonald's","mcdonald":"McDonald's",
  "geico":"GEICO","state farm":"State Farm",
  "delta air":"Delta Airlines","united air":"United Airlines","southwest":"Southwest",
  "marriott":"Marriott","hilton":"Hilton",
};

function normalizeMerchant(desc) {
  if (!desc) return "Unknown";
  const lower = desc.toLowerCase().replace(/[^a-z0-9\s]/g," ").replace(/\s+/g," ").trim();
  for (const [pattern, name] of Object.entries(MERCHANT_MAP)) {
    if (lower.includes(pattern) && name) return name;
  }
  let cleaned = lower
    .replace(/^(pos debit|ach |check card |debit card |sq \*|tst\*|sp\s)/i,"")
    .replace(/\s*(xxxx|####|\d{4,})\s*/g," ")
    .replace(/\s+/g," ").trim();
  if (!cleaned) return "Unknown";
  return cleaned.split(" ").map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(" ").substring(0,40);
}

// ── 3b. Categorization Service ──
// FUTURE: Replace with API call to AI service
const CategorizationService = {
  /**
   * Categorize a transaction through the layered pipeline.
   * @param {Object} tx - Transaction object
   * @param {Array} rules - User + system rules
   * @param {Array} correctionHistory - Past user corrections for history-based matching
   * @returns {Object} { catId, subcat, confidence, source, reason }
   */
  categorize(tx, rules, correctionHistory = []) {
    // Layer 1: Rule-based
    const ruleResult = this._matchRule(tx, rules);
    if (ruleResult) return ruleResult;

    // Layer 2: History/correction-based
    const histResult = this._matchHistory(tx, correctionHistory);
    if (histResult) return histResult;

    // Layer 3: AI fallback (simulated — replace with real API)
    return this._aiCategorize(tx);
  },

  _matchRule(tx, rules) {
    const merchant = (tx.normalizedMerchant||"").toLowerCase();
    const desc = (tx.originalDescription||"").toLowerCase();
    let best = null;
    for (const r of rules) {
      const mMatch = r.merchant && merchant.includes(r.merchant.toLowerCase());
      const dMatch = r.desc && desc.includes(r.desc.toLowerCase());
      if (mMatch || dMatch) {
        if (!best || r.priority > best.priority) best = r;
      }
    }
    if (!best) return null;
    return {
      catId: best.catId, subcat: best.subcat,
      confidence: 0.92 + Math.random()*0.08,
      source:"rule", reason:`Matched rule: "${best.merchant||best.desc}"`,
    };
  },

  _matchHistory(tx, history) {
    const merchant = (tx.normalizedMerchant||"").toLowerCase();
    const match = history.find(h => h.merchant.toLowerCase() === merchant);
    if (!match) return null;
    return {
      catId: match.catId, subcat: match.subcat,
      confidence: 0.78 + Math.random()*0.12,
      source:"history", reason:`Previously categorized as ${catName(match.catId)} › ${match.subcat}`,
    };
  },

  /** Simulated AI categorization — swap with real Claude API call */
  _aiCategorize(tx) {
    const amt = Math.abs(tx.amount||0);
    const desc = (tx.originalDescription||"").toLowerCase();
    if (amt > 1000 && amt < 3500) return { catId:1, subcat:"Rent", confidence:0.55+Math.random()*0.15, source:"ai", reason:"Large recurring payment suggests housing" };
    if (desc.match(/restaurant|grill|bistro|cafe|diner/)) return { catId:3, subcat:"Restaurants", confidence:0.6+Math.random()*0.2, source:"ai", reason:"Description suggests dining" };
    if (amt < 12 && amt > 2) return { catId:3, subcat:"Coffee Shops", confidence:0.35+Math.random()*0.15, source:"ai", reason:"Small transaction amount pattern" };
    if (desc.match(/gas|fuel|petro/)) return { catId:4, subcat:"Gas", confidence:0.65+Math.random()*0.15, source:"ai", reason:"Description suggests fuel" };
    return { catId:18, subcat:"", confidence:0.15+Math.random()*0.15, source:"ai", reason:"Unable to determine category" };
  },

  /**
   * FUTURE: Real AI categorization via Claude API
   * async categorizeWithAI(tx) {
   *   const resp = await fetch('/api/categorize', {
   *     method: 'POST',
   *     body: JSON.stringify({
   *       merchant: tx.normalizedMerchant,
   *       description: tx.originalDescription,
   *       amount: tx.amount,
   *       memo: tx.memo,
   *     })
   *   });
   *   return resp.json(); // { catId, subcat, confidence, reason }
   * }
   */
};

// ── 3c. Account Integration Service ──
// FUTURE: Replace with Plaid/MX/Finicity SDK
const AccountService = {
  accounts: [
    { id:"acc_1", name:"Chase Checking", type:"checking", institution:"Chase", lastSync:null, connected:false },
    { id:"acc_2", name:"Amex Gold", type:"credit", institution:"American Express", lastSync:null, connected:false },
    { id:"acc_3", name:"Capital One Visa", type:"credit", institution:"Capital One", lastSync:null, connected:false },
  ],
  /** FUTURE: Connect account via Plaid Link
   * async connectAccount(publicToken) {
   *   const resp = await fetch('/api/plaid/exchange', { method:'POST', body: JSON.stringify({publicToken}) });
   *   return resp.json();
   * }
   * async syncTransactions(accountId) {
   *   const resp = await fetch(`/api/plaid/sync/${accountId}`);
   *   return resp.json();
   * }
   */
};

// ── 3d. CSV Import Service ──
function parseCSV(text) {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return { headers:[], rows:[] };
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g,""));
  const rows = lines.slice(1).map(line => {
    const vals = []; let cur=""; let q=false;
    for (const ch of line) {
      if (ch==='"') q=!q;
      else if (ch===',' && !q) { vals.push(cur.trim()); cur=""; }
      else cur+=ch;
    }
    vals.push(cur.trim());
    return vals;
  }).filter(r => r.some(v => v));
  return { headers, rows };
}

function detectColumns(headers) {
  const map = {};
  const lower = headers.map(h => h.toLowerCase());
  const patterns = {
    date:["date","transaction date","trans date","posting date","posted"],
    description:["description","merchant","payee","name","memo","details","transaction"],
    amount:["amount","total","sum"],
    debit:["debit","withdrawal","charge"],
    credit:["credit","deposit","payment"],
  };
  for (const [field, kws] of Object.entries(patterns)) {
    const idx = lower.findIndex(h => kws.some(k => h.includes(k)));
    if (idx >= 0) map[field] = idx;
  }
  return map;
}

// ═══════════════════════════════════════════════════════════
// §4 — SEED DATA GENERATOR
// ═══════════════════════════════════════════════════════════
function generateSeedData() {
  const templates = [
    { desc:"AMZN Mktp US*XX42K3", m:"Amazon", c:5, s:"Online Shopping", amts:[-29.99,-54.99,-12.49,-89.99,-149.99,-34.22], rec:false },
    { desc:"NETFLIX.COM", m:"Netflix", c:6, s:"Streaming", amts:[-15.99], rec:true },
    { desc:"SPOTIFY USA", m:"Spotify", c:6, s:"Streaming", amts:[-10.99], rec:true },
    { desc:"UBER EATS *ORDER", m:"Uber Eats", c:3, s:"Delivery", amts:[-18.42,-24.67,-31.22,-42.15], rec:false },
    { desc:"STARBUCKS STORE #4221", m:"Starbucks", c:3, s:"Coffee Shops", amts:[-5.75,-6.42,-4.95,-7.20,-5.10], rec:false },
    { desc:"POS DEBIT SHELL OIL 5744", m:"Shell", c:4, s:"Gas", amts:[-45.00,-52.37,-38.92,-61.15], rec:false },
    { desc:"COSTCO WHSE #1142", m:"Costco", c:3, s:"Groceries", amts:[-142.87,-98.34,-215.61,-67.44], rec:false },
    { desc:"TRADER JOE'S #218", m:"Trader Joe's", c:3, s:"Groceries", amts:[-42.18,-58.92,-33.41,-71.23], rec:false },
    { desc:"WHOLE FOODS MKT #10442", m:"Whole Foods", c:3, s:"Groceries", amts:[-67.34,-89.12,-45.67], rec:false },
    { desc:"TARGET 0292", m:"Target", c:5, s:"Home Goods", amts:[-34.99,-67.42,-22.15,-88.31], rec:false },
    { desc:"CHIPOTLE ONLINE", m:"Chipotle", c:3, s:"Fast Food", amts:[-12.45,-14.92,-11.80,-16.32], rec:false },
    { desc:"COMCAST CABLE COMM", m:"Comcast/Xfinity", c:2, s:"Internet", amts:[-89.99], rec:true },
    { desc:"T-MOBILE PAYMENT", m:"T-Mobile", c:2, s:"Phone", amts:[-75.00], rec:true },
    { desc:"PLANET FITNESS", m:"Planet Fitness", c:8, s:"Fitness", amts:[-24.99], rec:true },
    { desc:"LYFT *RIDE", m:"Lyft", c:4, s:"Rideshare", amts:[-14.50,-22.30,-18.75,-31.20], rec:false },
    { desc:"CVS/PHARMACY #4412", m:"CVS Pharmacy", c:8, s:"Pharmacy", amts:[-12.99,-24.50,-8.75], rec:false },
    { desc:"ACH DIRECT DEPOSIT ACME CORP", m:"ACME Corp Payroll", c:10, s:"Salary", amts:[3250.00], rec:true },
    { desc:"HULU LLC", m:"Hulu", c:6, s:"Streaming", amts:[-17.99], rec:true },
    { desc:"SQ *TACOS EL GORDO", m:"Tacos El Gordo", c:3, s:"Restaurants", amts:[-16.42,-22.87,-14.50], rec:false },
    { desc:"DOORDASH*MCDONALD", m:"DoorDash", c:3, s:"Delivery", amts:[-15.62,-19.87,-28.44], rec:false },
    { desc:"CHECK CARD WALGREENS #5512", m:"Walgreens", c:8, s:"Pharmacy", amts:[-7.99,-15.42,-22.10], rec:false },
    { desc:"VENMO PAYMENT", m:"Venmo", c:11, s:"Bank Transfer", amts:[-50,-100,-25,-75], rec:false },
    { desc:"ACH TRANSFER SAVINGS", m:"Savings Transfer", c:11, s:"Savings", amts:[-500], rec:true },
    { desc:"INSURANCE PREMIUM GEICO", m:"GEICO", c:13, s:"Auto", amts:[-145.00], rec:true },
    { desc:"APT RENT PAYMENT", m:"Apartment Rent", c:1, s:"Rent", amts:[-1850.00], rec:true },
    { desc:"EDISON ELECTRIC", m:"Edison Electric", c:2, s:"Electric", amts:[-95.42,-110.87,-78.23], rec:true },
    { desc:"DELTA AIR LINES", m:"Delta Airlines", c:7, s:"Flights", amts:[-342.00,-489.00], rec:false },
    { desc:"MARRIOTT HOTEL", m:"Marriott", c:7, s:"Hotels", amts:[-189.00,-245.00], rec:false },
    { desc:"DISNEY+ SUBSCRIPTION", m:"Disney+", c:6, s:"Streaming", amts:[-13.99], rec:true },
    { desc:"KROGER FUEL #2241", m:"Kroger", c:3, s:"Groceries", amts:[-52.14,-78.33,-41.92], rec:false },
  ];

  const txs = [];
  let id = 1;
  const accts = ["Chase Checking","Amex Gold","Capital One Visa"];
  const srcWeights = ["rule","rule","rule","rule","history","history","ai"];
  const now = new Date();

  for (let month = 0; month < 12; month++) {
    for (const tpl of templates) {
      const count = tpl.rec ? 1 : (Math.random() < 0.35 ? 0 : Math.random() < 0.6 ? 1 : 2);
      for (let t = 0; t < count; t++) {
        const day = tpl.rec ? (Math.floor(Math.random()*5)+1) : (Math.floor(Math.random()*28)+1);
        const date = new Date(2025, month, day);
        if (date > now) continue;
        const amt = tpl.amts[Math.floor(Math.random()*tpl.amts.length)];
        const src = tpl.rec ? "rule" : srcWeights[Math.floor(Math.random()*srcWeights.length)];
        const conf = src==="rule" ? 0.92+Math.random()*0.08 : src==="history" ? 0.75+Math.random()*0.15 : 0.25+Math.random()*0.45;
        txs.push({
          id: id++, accountName: accts[Math.floor(Math.random()*accts.length)],
          importId:1, date:date.toISOString().split("T")[0],
          originalDescription:tpl.desc, normalizedMerchant:tpl.m, memo:"",
          amount:amt, type:amt>0?"credit":"debit",
          catId:tpl.c, subcat:tpl.s,
          confidence:parseFloat(conf.toFixed(2)), source:src,
          reason: src==="rule"?`Matched rule for "${tpl.m}"`:src==="history"?"Based on previous categorization":"AI suggestion",
          needsReview: conf<0.6, reviewed: conf>=0.7 && Math.random()>0.25,
          recurringGroup: tpl.rec ? tpl.m : null,
        });
      }
    }
  }
  return txs.sort((a,b) => b.date.localeCompare(a.date));
}

const DEFAULT_RULES = [
  { id:1,  merchant:"amazon",       desc:"", catId:5,  subcat:"Online Shopping", priority:10 },
  { id:2,  merchant:"netflix",       desc:"", catId:6,  subcat:"Streaming",      priority:10 },
  { id:3,  merchant:"spotify",       desc:"", catId:6,  subcat:"Streaming",      priority:10 },
  { id:4,  merchant:"uber eats",     desc:"", catId:3,  subcat:"Delivery",       priority:10 },
  { id:5,  merchant:"starbucks",     desc:"", catId:3,  subcat:"Coffee Shops",   priority:10 },
  { id:6,  merchant:"shell",         desc:"", catId:4,  subcat:"Gas",            priority:10 },
  { id:7,  merchant:"chevron",       desc:"", catId:4,  subcat:"Gas",            priority:10 },
  { id:8,  merchant:"walmart",       desc:"", catId:5,  subcat:"Home Goods",     priority:8 },
  { id:9,  merchant:"target",        desc:"", catId:5,  subcat:"Home Goods",     priority:8 },
  { id:10, merchant:"costco",        desc:"", catId:3,  subcat:"Groceries",      priority:9 },
  { id:11, merchant:"trader joe",    desc:"", catId:3,  subcat:"Groceries",      priority:10 },
  { id:12, merchant:"whole foods",   desc:"", catId:3,  subcat:"Groceries",      priority:10 },
  { id:13, merchant:"lyft",          desc:"", catId:4,  subcat:"Rideshare",      priority:10 },
  { id:14, merchant:"uber",          desc:"", catId:4,  subcat:"Rideshare",      priority:8 },
  { id:15, merchant:"doordash",      desc:"", catId:3,  subcat:"Delivery",       priority:10 },
  { id:16, merchant:"hulu",          desc:"", catId:6,  subcat:"Streaming",      priority:10 },
  { id:17, merchant:"planet fitness",desc:"", catId:8,  subcat:"Fitness",        priority:10 },
  { id:18, merchant:"comcast",       desc:"", catId:2,  subcat:"Internet",       priority:10 },
  { id:19, merchant:"t-mobile",      desc:"", catId:2,  subcat:"Phone",          priority:10 },
  { id:20, merchant:"cvs",           desc:"", catId:8,  subcat:"Pharmacy",       priority:9 },
  { id:21, merchant:"walgreens",     desc:"", catId:8,  subcat:"Pharmacy",       priority:9 },
  { id:22, merchant:"geico",         desc:"", catId:13, subcat:"Auto",           priority:10 },
  { id:23, merchant:"disney+",       desc:"", catId:6,  subcat:"Streaming",      priority:10 },
];

// ═══════════════════════════════════════════════════════════
// §5 — TOAST / NOTIFICATION CONTEXT
// ═══════════════════════════════════════════════════════════
const ToastCtx = createContext();
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((msg, type="info") => {
    const id = Date.now()+Math.random();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id!==id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div style={{ position:"fixed", bottom:20, right:20, zIndex:9999, display:"flex", flexDirection:"column", gap:8 }}>
        {toasts.map(t => (
          <div key={t.id} style={{
            padding:"10px 16px", borderRadius:8,
            background: t.type==="success"?T.green : t.type==="error"?T.red : T.accent,
            color:"#0A0E19", fontSize:13, fontWeight:600,
            boxShadow:"0 8px 24px rgba(0,0,0,0.4)",
            animation:"slideIn 0.2s ease-out",
          }}>{t.msg}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
const useToast = () => useContext(ToastCtx);

// ═══════════════════════════════════════════════════════════
// §6 — REUSABLE UI COMPONENTS
// ═══════════════════════════════════════════════════════════
const fmt = n => {
  const abs = Math.abs(n);
  return (n<0?"-":"")+"$"+abs.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
};

const Badge = ({children,color=T.accent,bg}) => (
  <span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"2px 8px",borderRadius:4,fontSize:11,fontWeight:600,color,background:bg||`${color}15`,letterSpacing:"0.02em"}}>{children}</span>
);

const ConfBadge = ({score}) => {
  const s = parseFloat(score);
  if (s>=0.8) return <Badge color={T.green}>{(s*100).toFixed(0)}%</Badge>;
  if (s>=0.5) return <Badge color={T.amber}>{(s*100).toFixed(0)}%</Badge>;
  return <Badge color={T.red}>{(s*100).toFixed(0)}%</Badge>;
};

const SourceBadge = ({source}) => {
  const m = {rule:{icon:"⚙",color:T.accent},history:{icon:"📋",color:T.purple},ai:{icon:"✨",color:T.pink},user:{icon:"👤",color:T.green}};
  const s = m[source]||m.ai;
  return <Badge color={s.color}>{s.icon} {source}</Badge>;
};

const IconBtn = ({icon:Icon,onClick,label,active,size=16,danger}) => (
  <button onClick={onClick} title={label} style={{
    display:"inline-flex",alignItems:"center",justifyContent:"center",
    width:32,height:32,borderRadius:6,border:"none",
    background:active?`${T.accent}22`:"transparent",
    color:danger?T.red:active?T.accent:T.textMuted,
    cursor:"pointer",transition:"all 0.15s",
  }}
    onMouseEnter={e=>{e.currentTarget.style.background=danger?T.redSoft:T.accentSoft;}}
    onMouseLeave={e=>{e.currentTarget.style.background=active?`${T.accent}22`:"transparent";}}
  ><Icon size={size}/></button>
);

const Sel = ({value,onChange,options,placeholder,style}) => (
  <select value={value} onChange={e=>onChange(e.target.value)} style={{
    padding:"6px 10px",borderRadius:6,border:`1px solid ${T.border}`,
    background:T.surface,color:T.text,fontSize:13,outline:"none",cursor:"pointer",...style,
  }}>
    {placeholder && <option value="">{placeholder}</option>}
    {options.map(o => <option key={typeof o==="string"?o:o.value} value={typeof o==="string"?o:o.value}>{typeof o==="string"?o:o.label}</option>)}
  </select>
);

const Inp = ({value,onChange,placeholder,icon:Icon,style,type="text"}) => (
  <div style={{position:"relative",display:"inline-flex",alignItems:"center",...style}}>
    {Icon && <Icon size={14} style={{position:"absolute",left:10,color:T.textDim,pointerEvents:"none"}}/>}
    <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} style={{
      padding:"7px 10px",paddingLeft:Icon?32:10,borderRadius:6,
      border:`1px solid ${T.border}`,background:T.surface,color:T.text,
      fontSize:13,outline:"none",width:"100%",
    }}/>
  </div>
);

const Btn = ({children,onClick,variant="default",size="md",style,disabled}) => {
  const vs = {
    default:{bg:T.surfaceAlt,color:T.text,border:T.border},
    primary:{bg:T.accent,color:"#0A0E19",border:T.accent},
    danger:{bg:T.redSoft,color:T.red,border:`${T.red}44`},
    ghost:{bg:"transparent",color:T.textMuted,border:"transparent"},
    success:{bg:T.greenSoft,color:T.green,border:`${T.green}44`},
  };
  const v = vs[variant];
  const sz = {sm:{p:"4px 10px",fs:12},md:{p:"7px 14px",fs:13},lg:{p:"10px 20px",fs:14}};
  const s = sz[size];
  return (
    <button onClick={onClick} disabled={disabled} style={{
      display:"inline-flex",alignItems:"center",gap:6,
      padding:s.p,borderRadius:6,border:`1px solid ${v.border}`,
      background:v.bg,color:v.color,fontSize:s.fs,fontWeight:500,
      cursor:disabled?"not-allowed":"pointer",opacity:disabled?0.5:1,
      transition:"all 0.15s",whiteSpace:"nowrap",...style,
    }}>{children}</button>
  );
};

const Card = ({children,style,onClick}) => (
  <div onClick={onClick} style={{
    background:T.surface,borderRadius:10,border:`1px solid ${T.border}`,
    padding:20,cursor:onClick?"pointer":"default",transition:"all 0.2s",...style,
  }}
    onMouseEnter={e=>{if(onClick){e.currentTarget.style.borderColor=T.borderLight;e.currentTarget.style.transform="translateY(-1px)";}}}
    onMouseLeave={e=>{if(onClick){e.currentTarget.style.borderColor=T.border;e.currentTarget.style.transform="none";}}}
  >{children}</div>
);

const Modal = ({open,onClose,title,children,width=560}) => {
  if (!open) return null;
  return (
    <div style={{position:"fixed",inset:0,zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={onClose}>
      <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.7)",backdropFilter:"blur(4px)"}}/>
      <div onClick={e=>e.stopPropagation()} style={{
        position:"relative",background:T.surface,borderRadius:12,
        border:`1px solid ${T.border}`,width,maxWidth:"92vw",maxHeight:"88vh",
        overflow:"auto",padding:24,boxShadow:"0 24px 48px rgba(0,0,0,0.5)",
      }}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <h3 style={{margin:0,fontSize:16,fontWeight:600,color:T.text}}>{title}</h3>
          <IconBtn icon={X} onClick={onClose} label="Close"/>
        </div>
        {children}
      </div>
    </div>
  );
};

const Tabs = ({tabs,active,onChange}) => (
  <div style={{display:"flex",gap:2,background:T.surfaceAlt,borderRadius:8,padding:3}}>
    {tabs.map(t => (
      <button key={t.id} onClick={()=>onChange(t.id)} style={{
        padding:"6px 14px",borderRadius:6,border:"none",
        background:active===t.id?T.surface:"transparent",
        color:active===t.id?T.text:T.textMuted,
        fontSize:13,fontWeight:500,cursor:"pointer",transition:"all 0.15s",
        boxShadow:active===t.id?"0 1px 3px rgba(0,0,0,0.2)":"none",
      }}>{t.label}{t.count!=null&&<span style={{marginLeft:6,fontSize:11,opacity:0.6}}>({t.count})</span>}</button>
    ))}
  </div>
);

const Empty = ({icon:Icon,title,sub}) => (
  <div style={{textAlign:"center",padding:"60px 20px",color:T.textMuted}}>
    <Icon size={40} style={{opacity:0.3,marginBottom:12}}/>
    <div style={{fontSize:15,fontWeight:500,marginBottom:4,color:T.text}}>{title}</div>
    <div style={{fontSize:13}}>{sub}</div>
  </div>
);

// ═══════════════════════════════════════════════════════════
// §7 — EDIT TRANSACTION FORM (shared)
// ═══════════════════════════════════════════════════════════
function EditTxForm({tx,onSave,addRule}) {
  const [catId,setCatId] = useState(String(tx.catId));
  const [subcat,setSubcat] = useState(tx.subcat||"");
  const [makeRule,setMakeRule] = useState(false);
  const cat = catObj(parseInt(catId));
  const toast = useToast();
  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{padding:12,borderRadius:8,background:T.surfaceAlt}}>
        <div style={{fontSize:11,color:T.textDim,marginBottom:2}}>Original Description</div>
        <div style={{fontSize:13,fontFamily:"'JetBrains Mono',monospace"}}>{tx.originalDescription}</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <div><div style={{fontSize:11,color:T.textDim,marginBottom:2}}>Merchant</div><div style={{fontSize:13,fontWeight:500}}>{tx.normalizedMerchant}</div></div>
        <div><div style={{fontSize:11,color:T.textDim,marginBottom:2}}>Amount</div><div style={{fontSize:13,fontWeight:600,fontFamily:"'JetBrains Mono',monospace",color:tx.amount>0?T.green:T.text}}>{fmt(tx.amount)}</div></div>
      </div>
      <div style={{display:"flex",gap:6,fontSize:12,alignItems:"center",flexWrap:"wrap"}}>
        <span style={{color:T.textDim}}>Current:</span>
        <ConfBadge score={tx.confidence}/>
        <SourceBadge source={tx.source}/>
        {tx.reason && <span style={{color:T.textDim,fontSize:11}}>— {tx.reason}</span>}
      </div>
      <hr style={{border:"none",borderTop:`1px solid ${T.border}`}}/>
      <div>
        <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block"}}>Category</label>
        <Sel value={catId} onChange={v=>{setCatId(v);setSubcat("");}} options={CATEGORIES.map(c=>({value:String(c.id),label:c.name}))} style={{width:"100%"}}/>
      </div>
      {cat && cat.subs.length>0 && (
        <div>
          <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block"}}>Subcategory</label>
          <Sel value={subcat} onChange={setSubcat} options={cat.subs} placeholder="Select subcategory" style={{width:"100%"}}/>
        </div>
      )}
      <label style={{display:"flex",alignItems:"center",gap:8,fontSize:13,cursor:"pointer"}}>
        <input type="checkbox" checked={makeRule} onChange={e=>setMakeRule(e.target.checked)}/>
        Create rule: "{tx.normalizedMerchant}" → {cat?.name}{subcat&&` › ${subcat}`}
      </label>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
        <Btn variant="primary" onClick={()=>{
          const updates = {catId:parseInt(catId),subcat,confidence:1,source:"user",reason:"Manually categorized",needsReview:false};
          onSave(updates);
          if (makeRule && cat) addRule({merchant:tx.normalizedMerchant.toLowerCase(),desc:"",catId:parseInt(catId),subcat,priority:10});
          toast("Transaction updated","success");
        }}>Save Changes</Btn>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// §8 — DRILLDOWN VIEW (shared)
// ═══════════════════════════════════════════════════════════
function DrilldownView({transactions,filter,updateTransaction,addRule}) {
  const filtered = useMemo(() => {
    if (filter.type==="category") return transactions.filter(t=>t.catId===filter.catId);
    if (filter.type==="subcategory") return transactions.filter(t=>t.catId===filter.catId&&t.subcat===filter.subcat);
    if (filter.type==="merchant") return transactions.filter(t=>t.normalizedMerchant===filter.merchant);
    return [];
  },[transactions,filter]);

  const total = filtered.reduce((s,t)=>s+t.amount,0);
  const [editId,setEditId] = useState(null);
  const editTx = filtered.find(t=>t.id===editId);

  return (
    <div>
      <div style={{display:"flex",gap:12,marginBottom:16}}>
        {[{label:"Total",val:fmt(total),color:total>0?T.green:T.text},{label:"Count",val:filtered.length},{label:"Avg",val:fmt(total/(filtered.length||1))}].map(k=>(
          <div key={k.label} style={{padding:12,borderRadius:8,background:T.surfaceAlt,flex:1}}>
            <div style={{fontSize:11,color:T.textMuted}}>{k.label}</div>
            <div style={{fontSize:17,fontWeight:700,fontFamily:"'JetBrains Mono',monospace",color:k.color||T.text}}>{k.val}</div>
          </div>
        ))}
      </div>
      <div style={{maxHeight:380,overflow:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead><tr style={{position:"sticky",top:0,background:T.surface}}>
            {["Date","Merchant","Amount","Category","Conf.",""].map(h=>(
              <th key={h} style={{padding:"8px",textAlign:"left",color:T.textMuted,borderBottom:`1px solid ${T.border}`,fontSize:11,fontWeight:600}}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {filtered.map(t=>(
              <tr key={t.id} style={{borderBottom:`1px solid ${T.border}`}}
                onMouseEnter={e=>e.currentTarget.style.background=T.accentSoft}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <td style={{padding:"8px",fontFamily:"'JetBrains Mono',monospace",color:T.textMuted}}>{t.date}</td>
                <td style={{padding:"8px",fontWeight:500}}>{t.normalizedMerchant}</td>
                <td style={{padding:"8px",fontWeight:600,fontFamily:"'JetBrains Mono',monospace",color:t.amount>0?T.green:T.text}}>{fmt(t.amount)}</td>
                <td style={{padding:"8px"}}>{catName(t.catId)}{t.subcat&&` › ${t.subcat}`}</td>
                <td style={{padding:"8px"}}><ConfBadge score={t.confidence}/></td>
                <td style={{padding:"8px"}}><IconBtn icon={Edit3} size={13} label="Edit" onClick={()=>setEditId(t.id)}/></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editTx && (
        <div style={{marginTop:16,padding:16,borderRadius:8,border:`1px solid ${T.border}`,background:T.surfaceAlt}}>
          <EditTxForm tx={editTx} onSave={u=>{updateTransaction(editId,u);setEditId(null);}} addRule={addRule}/>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// §9 — AUTH + MAIN APP
// ═══════════════════════════════════════════════════════════

const API_BASE = ""; // same origin on Vercel — change to full URL if running separately

async function apiCall(path, options = {}) {
  const token = localStorage.getItem("clarity_token");
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 401) { localStorage.removeItem("clarity_token"); localStorage.removeItem("clarity_user"); window.location.reload(); }
  if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || `API error ${res.status}`); }
  return res.json();
}

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiCall("/api/auth", {
        method: "POST",
        body: JSON.stringify({ action: mode, email, password, name: name || undefined }),
      });
      localStorage.setItem("clarity_token", data.token);
      localStorage.setItem("clarity_user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans','SF Pro Display',-apple-system,sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        input::placeholder{color:${T.textDim};}
        @keyframes fadeIn{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:translateY(0);}}
      `}</style>

      <div style={{ width: 400, maxWidth: "90vw", animation: "fadeIn 0.4s ease-out" }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "center", marginBottom: 32 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: `linear-gradient(135deg,${T.accent},${T.teal})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <DollarSign size={22} color="#0A0E19" strokeWidth={2.5} />
          </div>
          <span style={{ fontSize: 22, fontWeight: 700, color: T.text, letterSpacing: "-0.03em" }}>Clarity</span>
        </div>

        {/* Card */}
        <div style={{ background: T.surface, borderRadius: 12, border: `1px solid ${T.border}`, padding: 28 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, color: T.text, marginBottom: 4 }}>
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h2>
          <p style={{ fontSize: 13, color: T.textMuted, marginBottom: 20 }}>
            {mode === "login" ? "Sign in to your Clarity account" : "Start tracking your finances"}
          </p>

          {error && (
            <div style={{ padding: "10px 14px", borderRadius: 8, background: T.redSoft, border: `1px solid ${T.red}44`, color: T.red, fontSize: 13, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <XCircle size={14} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {mode === "register" && (
              <div>
                <label style={{ fontSize: 12, color: T.textMuted, marginBottom: 4, display: "block" }}>Name</label>
                <div style={{ position: "relative" }}>
                  <UserIcon size={15} style={{ position: "absolute", left: 12, top: 11, color: T.textDim }} />
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name"
                    style={{ width: "100%", padding: "10px 12px 10px 38px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.surfaceAlt, color: T.text, fontSize: 14, outline: "none" }}
                    onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
                </div>
              </div>
            )}

            <div>
              <label style={{ fontSize: 12, color: T.textMuted, marginBottom: 4, display: "block" }}>Email</label>
              <div style={{ position: "relative" }}>
                <Mail size={15} style={{ position: "absolute", left: 12, top: 11, color: T.textDim }} />
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required
                  style={{ width: "100%", padding: "10px 12px 10px 38px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.surfaceAlt, color: T.text, fontSize: 14, outline: "none" }}
                  onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, color: T.textMuted, marginBottom: 4, display: "block" }}>Password</label>
              <div style={{ position: "relative" }}>
                <KeyRound size={15} style={{ position: "absolute", left: 12, top: 11, color: T.textDim }} />
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === "register" ? "At least 8 characters" : "Your password"} required minLength={8}
                  style={{ width: "100%", padding: "10px 12px 10px 38px", borderRadius: 8, border: `1px solid ${T.border}`, background: T.surfaceAlt, color: T.text, fontSize: 14, outline: "none" }}
                  onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
              </div>
            </div>

            <button type="submit" disabled={loading}
              style={{
                width: "100%", padding: "11px 16px", borderRadius: 8, border: "none",
                background: loading ? T.surfaceAlt : T.accent, color: loading ? T.textMuted : "#0A0E19",
                fontSize: 14, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                transition: "all 0.2s", marginTop: 4,
              }}>
              {loading ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> {mode === "login" ? "Signing in..." : "Creating account..."}</>
                : mode === "login" ? <><Lock size={15} /> Sign In</> : <><CheckCircle size={15} /> Create Account</>}
            </button>
          </form>

          <div style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: T.textMuted }}>
            {mode === "login" ? (
              <>Don't have an account?{" "}<button onClick={() => { setMode("register"); setError(""); }} style={{ background: "none", border: "none", color: T.accent, cursor: "pointer", fontWeight: 500, fontSize: 13 }}>Sign up</button></>
            ) : (
              <>Already have an account?{" "}<button onClick={() => { setMode("login"); setError(""); }} style={{ background: "none", border: "none", color: T.accent, cursor: "pointer", fontWeight: 500, fontSize: 13 }}>Sign in</button></>
            )}
          </div>
        </div>

        <p style={{ textAlign: "center", fontSize: 11, color: T.textDim, marginTop: 16 }}>
          Your data is encrypted and stored securely.
        </p>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("clarity_user") || "null"); }
    catch { return null; }
  });

  const handleLogout = useCallback(() => {
    localStorage.removeItem("clarity_token");
    localStorage.removeItem("clarity_user");
    setUser(null);
  }, []);

  if (!user) return <AuthPage onLogin={setUser} />;

  return <ToastProvider><FinanceApp user={user} onLogout={handleLogout} /></ToastProvider>;
}

function FinanceApp({ user, onLogout }) {
  const [page, setPage] = useState("dashboard");
  const [transactions, setTransactions] = useState(()=>generateSeedData());
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [correctionHistory, setCorrectionHistory] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [drilldown, setDrilldown] = useState(null);
  const [editTx, setEditTx] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const toast = useToast();

  const expenses = useMemo(()=>transactions.filter(t=>t.amount<0),[transactions]);
  const income = useMemo(()=>transactions.filter(t=>t.amount>0),[transactions]);
  const needsReview = useMemo(()=>transactions.filter(t=>t.needsReview||(!t.reviewed&&t.confidence<0.6)),[transactions]);

  // ── Core actions ──
  const updateTransaction = useCallback((id, updates) => {
    setTransactions(prev => {
      const old = prev.find(t=>t.id===id);
      if (old && updates.catId && updates.catId !== old.catId) {
        // Record correction in audit log
        setAuditLog(al => [...al, {
          id:Date.now(), txId:id, prevCatId:old.catId, newCatId:updates.catId,
          prevSubcat:old.subcat, newSubcat:updates.subcat||"", source:"user", at:new Date().toISOString(),
        }]);
        // Record in correction history for Layer 2 categorization
        setCorrectionHistory(ch => {
          const existing = ch.findIndex(h => h.merchant.toLowerCase() === old.normalizedMerchant.toLowerCase());
          const entry = { merchant:old.normalizedMerchant, catId:updates.catId, subcat:updates.subcat||"" };
          if (existing >= 0) { const next=[...ch]; next[existing]=entry; return next; }
          return [...ch, entry];
        });
      }
      return prev.map(t => t.id===id ? {...t,...updates,reviewed:true} : t);
    });
  },[]);

  const bulkUpdate = useCallback((ids, updates) => {
    setTransactions(prev => prev.map(t => ids.includes(t.id) ? {...t,...updates,reviewed:true} : t));
    toast(`Updated ${ids.length} transactions`,"success");
  },[toast]);

  const addRule = useCallback((rule) => {
    setRules(prev => {
      const newRules = [...prev, {...rule, id:Date.now()}];
      // Re-categorize uncategorized/low-confidence transactions with new rule
      setTransactions(txs => txs.map(tx => {
        if (tx.source==="user" || tx.confidence >= 0.92) return tx; // Don't override user edits or high-conf
        const result = CategorizationService._matchRule(tx, [rule]);
        if (result) return {...tx, catId:result.catId, subcat:result.subcat, confidence:result.confidence, source:"rule", reason:result.reason, needsReview:false};
        return tx;
      }));
      return newRules;
    });
    toast("Rule created — matching transactions updated","success");
  },[toast]);

  const importTransactions = useCallback((newTxs) => {
    setTransactions(prev => {
      const keys = new Set(prev.map(t=>`${t.date}-${t.originalDescription}-${t.amount}`));
      const unique = newTxs.filter(t=>!keys.has(`${t.date}-${t.originalDescription}-${t.amount}`));
      const withIds = unique.map((t,i)=>({...t,id:Date.now()+i}));
      return [...withIds,...prev];
    });
  },[]);

  const navItems = [
    { id:"dashboard", label:"Dashboard", icon:LayoutDashboard },
    { id:"import", label:"Import", icon:Upload },
    { id:"transactions", label:"Transactions", icon:List },
    { id:"review", label:"Review", icon:ClipboardCheck, badge:needsReview.length },
    { id:"rules", label:"Rules", icon:BookOpen },
    { id:"accounts", label:"Accounts", icon:CreditCard },
    { id:"exports", label:"Exports", icon:FileDown },
  ];

  return (
    <div style={{display:"flex",height:"100vh",background:T.bg,color:T.text,fontFamily:"'DM Sans','SF Pro Display',-apple-system,sans-serif",overflow:"hidden"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:6px;} ::-webkit-scrollbar-track{background:transparent;} ::-webkit-scrollbar-thumb{background:${T.border};border-radius:3px;}
        input::placeholder{color:${T.textDim};} select option{background:${T.surface};color:${T.text};}
        @keyframes slideIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
      `}</style>

      {/* ── SIDEBAR ── */}
      <nav style={{width:sidebarOpen?220:60,minWidth:sidebarOpen?220:60,background:T.surface,borderRight:`1px solid ${T.border}`,display:"flex",flexDirection:"column",transition:"width 0.2s",overflow:"hidden"}}>
        <div style={{padding:sidebarOpen?"20px 16px":"20px 12px",borderBottom:`1px solid ${T.border}`,display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:32,height:32,borderRadius:8,background:`linear-gradient(135deg,${T.accent},${T.teal})`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
            <DollarSign size={18} color="#0A0E19" strokeWidth={2.5}/>
          </div>
          {sidebarOpen && <span style={{fontSize:15,fontWeight:700,letterSpacing:"-0.02em"}}>Clarity</span>}
        </div>
        <div style={{flex:1,padding:"8px",display:"flex",flexDirection:"column",gap:2}}>
          {navItems.map(item => (
            <button key={item.id} onClick={()=>setPage(item.id)} style={{
              display:"flex",alignItems:"center",gap:10,
              padding:sidebarOpen?"9px 12px":"9px 0",justifyContent:sidebarOpen?"flex-start":"center",
              borderRadius:7,border:"none",
              background:page===item.id?T.accentSoft:"transparent",
              color:page===item.id?T.accent:T.textMuted,
              fontSize:13,fontWeight:page===item.id?600:400,
              cursor:"pointer",transition:"all 0.15s",position:"relative",width:"100%",
            }}>
              <item.icon size={17}/>
              {sidebarOpen && <span>{item.label}</span>}
              {item.badge>0 && (
                <span style={{position:sidebarOpen?"relative":"absolute",top:sidebarOpen?0:2,right:sidebarOpen?0:2,marginLeft:sidebarOpen?"auto":0,background:T.red,color:"#fff",fontSize:10,fontWeight:700,padding:"1px 6px",borderRadius:10,minWidth:18,textAlign:"center"}}>{item.badge}</span>
              )}
            </button>
          ))}
        </div>
        {/* User + Logout */}
        <div style={{padding:sidebarOpen?"10px 12px":"10px 8px",borderTop:`1px solid ${T.border}`,display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:28,height:28,borderRadius:6,background:T.accentSoft,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
            <UserIcon size={14} style={{color:T.accent}} />
          </div>
          {sidebarOpen && (
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12,fontWeight:500,color:T.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user?.name||user?.email}</div>
            </div>
          )}
          <button onClick={onLogout} title="Sign out" style={{background:"none",border:"none",color:T.textDim,cursor:"pointer",padding:4,borderRadius:4,display:"flex",alignItems:"center"}}
            onMouseEnter={e=>e.currentTarget.style.color=T.red} onMouseLeave={e=>e.currentTarget.style.color=T.textDim}>
            <LogOut size={14}/>
          </button>
        </div>
        <button onClick={()=>setSidebarOpen(!sidebarOpen)} style={{padding:8,border:"none",borderTop:`1px solid ${T.border}`,background:"transparent",color:T.textDim,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
          {sidebarOpen?<ChevronLeft size={16}/>:<ChevronRight size={16}/>}
        </button>
      </nav>

      {/* ── MAIN ── */}
      <main style={{flex:1,overflow:"auto",padding:28}}>
        {page==="dashboard" && <DashboardPage transactions={transactions} expenses={expenses} income={income} setDrilldown={setDrilldown} setPage={setPage} needsReview={needsReview}/>}
        {page==="import" && <ImportPage importTransactions={importTransactions} rules={rules} correctionHistory={correctionHistory} setPage={setPage}/>}
        {page==="transactions" && <TransactionsPage transactions={transactions} updateTransaction={updateTransaction} bulkUpdate={bulkUpdate} addRule={addRule} setEditTx={setEditTx} setDrilldown={setDrilldown}/>}
        {page==="review" && <ReviewPage transactions={transactions} needsReview={needsReview} updateTransaction={updateTransaction} bulkUpdate={bulkUpdate} addRule={addRule}/>}
        {page==="rules" && <RulesPage rules={rules} setRules={setRules} addRule={addRule}/>}
        {page==="accounts" && <AccountsPage/>}
        {page==="exports" && <ExportsPage transactions={transactions} expenses={expenses}/>}
      </main>

      <Modal open={!!drilldown} onClose={()=>setDrilldown(null)} title={drilldown?`${drilldown.label} Transactions`:""} width={920}>
        {drilldown && <DrilldownView transactions={transactions} filter={drilldown} updateTransaction={updateTransaction} addRule={addRule}/>}
      </Modal>

      <Modal open={!!editTx} onClose={()=>setEditTx(null)} title="Edit Transaction" width={500}>
        {editTx && <EditTxForm tx={editTx} onSave={u=>{updateTransaction(editTx.id,u);setEditTx(null);}} addRule={addRule}/>}
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// §10 — DASHBOARD PAGE
// ═══════════════════════════════════════════════════════════
function DashboardPage({transactions,expenses,income,setDrilldown,setPage,needsReview}) {
  const [period,setPeriod] = useState("month");

  // ── Period-aware filtering ──
  const now = new Date();
  const filterByPeriod = useCallback((txs, offsetCurrent=0) => {
    if (period==="month") {
      const m = now.getMonth()+offsetCurrent;
      const y = now.getFullYear() + (m < 0 ? -1 : 0);
      const adjM = m < 0 ? m + 12 : m;
      return txs.filter(t=>{const d=new Date(t.date);return d.getMonth()===adjM&&d.getFullYear()===y;});
    }
    if (period==="quarter") {
      const curQ = Math.floor(now.getMonth()/3);
      const q = curQ + offsetCurrent;
      const y = now.getFullYear() + (q < 0 ? -1 : 0);
      const adjQ = q < 0 ? q + 4 : q;
      return txs.filter(t=>{const d=new Date(t.date);return Math.floor(d.getMonth()/3)===adjQ&&d.getFullYear()===y;});
    }
    // year
    const y = now.getFullYear()+offsetCurrent;
    return txs.filter(t=>new Date(t.date).getFullYear()===y);
  },[period, now]);

  const periodExpenses = useMemo(()=>filterByPeriod(expenses,0),[expenses,filterByPeriod]);
  const prevPeriodExpenses = useMemo(()=>filterByPeriod(expenses,-1),[expenses,filterByPeriod]);
  const periodIncome = useMemo(()=>filterByPeriod(income,0),[income,filterByPeriod]);

  const totalSpent = periodExpenses.reduce((s,t)=>s+t.amount,0);
  const prevSpent = prevPeriodExpenses.reduce((s,t)=>s+t.amount,0);
  const totalInc = periodIncome.reduce((s,t)=>s+t.amount,0);
  const netSavings = totalInc + totalSpent; // totalSpent is negative
  const changePct = prevSpent ? ((totalSpent-prevSpent)/Math.abs(prevSpent)*100) : 0;

  const periodLabel = period==="month"?monthNames[now.getMonth()]:period==="quarter"?`Q${Math.floor(now.getMonth()/3)+1}`:"2025";
  const prevLabel = period==="month"?(now.getMonth()>0?monthNames[now.getMonth()-1]:"Dec"):period==="quarter"?`Q${Math.floor(now.getMonth()/3)||4}`:String(now.getFullYear()-1);

  // ── Category breakdown ──
  const catBreakdown = useMemo(()=>{
    const map={};
    periodExpenses.forEach(t=>{
      const nm=catName(t.catId);
      map[nm]=(map[nm]||0)+Math.abs(t.amount);
    });
    return Object.entries(map).sort((a,b)=>b[1]-a[1]).map(([name,total],i)=>({
      name,total,color:CAT_COLORS[i%CAT_COLORS.length],catId:CATEGORIES.find(c=>c.name===name)?.id,
    }));
  },[periodExpenses]);

  // ── Subcategory breakdown (for expanded category) ──
  const [expandedCat,setExpandedCat] = useState(null);
  const subcatBreakdown = useMemo(()=>{
    if(!expandedCat) return [];
    const map={};
    periodExpenses.filter(t=>t.catId===expandedCat).forEach(t=>{
      const s=t.subcat||"Other";
      map[s]=(map[s]||0)+Math.abs(t.amount);
    });
    return Object.entries(map).sort((a,b)=>b[1]-a[1]).map(([name,total])=>({name,total}));
  },[periodExpenses,expandedCat]);

  // ── Monthly trend ──
  const monthlyData = useMemo(()=>{
    const map={};
    expenses.forEach(t=>{
      const d=new Date(t.date);
      const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
      map[k]=(map[k]||0)+Math.abs(t.amount);
    });
    return Object.entries(map).sort().map(([k,v])=>({
      month:monthNames[parseInt(k.split("-")[1])-1]+" '"+k.split("-")[0].slice(2),
      total:Math.round(v),
    }));
  },[expenses]);

  // ── Top merchants ──
  const topMerchants = useMemo(()=>{
    const map={};
    periodExpenses.forEach(t=>{map[t.normalizedMerchant]=(map[t.normalizedMerchant]||0)+Math.abs(t.amount);});
    return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,total])=>({name,total}));
  },[periodExpenses]);

  // ── Recurring ──
  const recurring = useMemo(()=>{
    const map={};
    transactions.filter(t=>t.recurringGroup&&t.amount<0).forEach(t=>{
      if(!map[t.recurringGroup]) map[t.recurringGroup]={merchant:t.recurringGroup,catId:t.catId,sub:t.subcat,amounts:[]};
      map[t.recurringGroup].amounts.push(Math.abs(t.amount));
    });
    return Object.values(map).map(g=>({...g,avgAmount:g.amounts.reduce((s,a)=>s+a,0)/g.amounts.length,count:g.amounts.length})).sort((a,b)=>b.avgAmount-a.avgAmount);
  },[transactions]);
  const recTotal = recurring.reduce((s,r)=>s+r.avgAmount,0);

  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,letterSpacing:"-0.03em",marginBottom:4}}>Dashboard</h1>
          <p style={{fontSize:13,color:T.textMuted}}>Financial overview — {periodLabel} {period!=="year"?"2025":""}</p>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {needsReview.length>0 && <Btn variant="default" size="sm" onClick={()=>setPage("review")}><AlertTriangle size={13}/> {needsReview.length} need review</Btn>}
          <Tabs tabs={[{id:"month",label:"Monthly"},{id:"quarter",label:"Quarterly"},{id:"year",label:"Yearly"}]} active={period} onChange={setPeriod}/>
        </div>
      </div>

      {/* KPI ROW */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16,marginBottom:24}}>
        <Card>
          <div style={{fontSize:12,color:T.textMuted,marginBottom:8,fontWeight:500}}>Spending ({periodLabel})</div>
          <div style={{fontSize:24,fontWeight:700,color:T.red,letterSpacing:"-0.02em"}}>{fmt(totalSpent)}</div>
          {prevSpent!==0 && <div style={{fontSize:12,color:changePct>0?T.red:T.green,marginTop:6,display:"flex",alignItems:"center",gap:4}}>
            {changePct>0?<ArrowUpRight size={13}/>:<ArrowDownRight size={13}/>}
            {Math.abs(changePct).toFixed(1)}% vs {prevLabel}
          </div>}
        </Card>
        <Card>
          <div style={{fontSize:12,color:T.textMuted,marginBottom:8,fontWeight:500}}>Income ({periodLabel})</div>
          <div style={{fontSize:24,fontWeight:700,color:T.green,letterSpacing:"-0.02em"}}>{fmt(totalInc)}</div>
        </Card>
        <Card>
          <div style={{fontSize:12,color:T.textMuted,marginBottom:8,fontWeight:500}}>Net Savings</div>
          <div style={{fontSize:24,fontWeight:700,color:netSavings>=0?T.green:T.red,letterSpacing:"-0.02em"}}>{fmt(netSavings)}</div>
          <div style={{fontSize:12,color:T.textMuted,marginTop:6}}>{netSavings>=0?"You're saving":"Spending exceeds income"}</div>
        </Card>
        <Card>
          <div style={{fontSize:12,color:T.textMuted,marginBottom:8,fontWeight:500}}>Recurring Monthly</div>
          <div style={{fontSize:24,fontWeight:700,letterSpacing:"-0.02em"}}>{fmt(-recTotal)}</div>
          <div style={{fontSize:12,color:T.textMuted,marginTop:6}}>{recurring.length} subscriptions</div>
        </Card>
      </div>

      {/* CHARTS */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:24}}>
        <Card>
          <div style={{fontSize:14,fontWeight:600,marginBottom:16}}>Spending Over Time</div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthlyData}>
              <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={T.accent} stopOpacity={0.3}/><stop offset="100%" stopColor={T.accent} stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke={T.border}/>
              <XAxis dataKey="month" tick={{fontSize:11,fill:T.textMuted}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:11,fill:T.textMuted}} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`}/>
              <Tooltip contentStyle={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,fontSize:12,color:T.text}} formatter={v=>[fmt(v),"Spent"]}/>
              <Area type="monotone" dataKey="total" stroke={T.accent} fill="url(#sg)" strokeWidth={2}/>
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <div style={{fontSize:14,fontWeight:600,marginBottom:12}}>By Category</div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={catBreakdown.slice(0,7)} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="total"
                onClick={d=>setDrilldown({type:"category",catId:d.catId,label:d.name})} style={{cursor:"pointer"}}>
                {catBreakdown.slice(0,7).map((e,i)=><Cell key={i} fill={e.color}/>)}
              </Pie>
              <Tooltip contentStyle={{background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,fontSize:12,color:T.text}} formatter={v=>[fmt(v)]}/>
            </PieChart>
          </ResponsiveContainer>
          {/* Legend */}
          <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:4}}>
            {catBreakdown.slice(0,7).map(c=>(
              <span key={c.name} style={{display:"inline-flex",alignItems:"center",gap:4,fontSize:10,color:T.textMuted,cursor:"pointer"}}
                onClick={()=>setDrilldown({type:"category",catId:c.catId,label:c.name})}>
                <span style={{width:6,height:6,borderRadius:1,background:c.color,flexShrink:0}}/>{c.name}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* CATEGORY + MERCHANTS */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:24}}>
        <Card>
          <div style={{fontSize:14,fontWeight:600,marginBottom:16}}>Category Breakdown</div>
          <div style={{display:"flex",flexDirection:"column",gap:2}}>
            {catBreakdown.slice(0,10).map(cat=>(
              <div key={cat.name}>
                <div onClick={()=>setExpandedCat(expandedCat===cat.catId?null:cat.catId)}
                  style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer",padding:"7px 8px",borderRadius:6,transition:"background 0.15s"}}
                  onMouseEnter={e=>e.currentTarget.style.background=T.surfaceAlt} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <div style={{width:8,height:8,borderRadius:2,background:cat.color,flexShrink:0}}/>
                  <span style={{flex:1,fontSize:13}}>{cat.name}</span>
                  <span style={{fontSize:13,fontWeight:600,fontFamily:"'JetBrains Mono',monospace"}}>{fmt(-cat.total)}</span>
                  {expandedCat===cat.catId?<ChevronDown size={14} style={{color:T.textDim}}/>:<ChevronRight size={14} style={{color:T.textDim}}/>}
                </div>
                {expandedCat===cat.catId && (
                  <div style={{paddingLeft:28,paddingBottom:4}}>
                    {subcatBreakdown.map(sc=>(
                      <div key={sc.name}
                        onClick={()=>setDrilldown({type:"subcategory",catId:cat.catId,subcat:sc.name,label:`${cat.name} › ${sc.name}`})}
                        style={{display:"flex",justifyContent:"space-between",padding:"5px 8px",borderRadius:4,cursor:"pointer",fontSize:12,transition:"background 0.15s"}}
                        onMouseEnter={e=>e.currentTarget.style.background=T.surfaceAlt} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                        <span style={{color:T.textMuted}}>{sc.name}</span>
                        <span style={{fontFamily:"'JetBrains Mono',monospace",fontWeight:500}}>{fmt(-sc.total)}</span>
                      </div>
                    ))}
                    <div onClick={()=>setDrilldown({type:"category",catId:cat.catId,label:cat.name})}
                      style={{padding:"5px 8px",fontSize:11,color:T.accent,cursor:"pointer",marginTop:2}}>
                      View all {cat.name} transactions →
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div style={{fontSize:14,fontWeight:600,marginBottom:16}}>Top Merchants</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {topMerchants.map((m,i)=>{
              const pct = topMerchants[0]?.total ? (m.total/topMerchants[0].total)*100 : 0;
              return (
                <div key={m.name} onClick={()=>setDrilldown({type:"merchant",merchant:m.name,label:m.name})}
                  style={{cursor:"pointer",padding:"6px 8px",borderRadius:6,transition:"background 0.15s"}}
                  onMouseEnter={e=>e.currentTarget.style.background=T.surfaceAlt} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                    <span style={{fontSize:13}}>{m.name}</span>
                    <span style={{fontSize:13,fontWeight:600,fontFamily:"'JetBrains Mono',monospace"}}>{fmt(-m.total)}</span>
                  </div>
                  <div style={{height:3,background:T.surfaceAlt,borderRadius:2}}>
                    <div style={{height:"100%",width:`${pct}%`,background:CAT_COLORS[i%CAT_COLORS.length],borderRadius:2,transition:"width 0.5s"}}/>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* RECURRING */}
      <Card>
        <div style={{fontSize:14,fontWeight:600,marginBottom:16}}>Recurring Expenses</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:12}}>
          {recurring.map(r=>(
            <div key={r.merchant} style={{padding:14,borderRadius:8,border:`1px solid ${T.border}`,background:T.surfaceAlt,cursor:"pointer",transition:"border-color 0.15s"}}
              onClick={()=>setDrilldown({type:"merchant",merchant:r.merchant,label:r.merchant})}
              onMouseEnter={e=>e.currentTarget.style.borderColor=T.borderLight} onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
              <div style={{fontSize:13,fontWeight:500,marginBottom:4}}>{r.merchant}</div>
              <div style={{fontSize:18,fontWeight:700,fontFamily:"'JetBrains Mono',monospace"}}>{fmt(-r.avgAmount)}<span style={{fontSize:11,color:T.textMuted,fontWeight:400}}>/mo</span></div>
              <div style={{fontSize:11,color:T.textMuted,marginTop:4}}>{catName(r.catId)} › {r.sub}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// §11 — IMPORT PAGE
// ═══════════════════════════════════════════════════════════
function ImportPage({importTransactions,rules,correctionHistory,setPage}) {
  const [step,setStep] = useState("upload");
  const [rawData,setRawData] = useState(null);
  const [mapping,setMapping] = useState({});
  const [parsed,setParsed] = useState([]);
  const [dragOver,setDragOver] = useState(false);
  const fileRef = useRef();
  const toast = useToast();

  const handleFile = file => {
    if(!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const {headers,rows} = parseCSV(e.target.result);
      if(rows.length===0){toast("CSV appears empty","error");return;}
      setRawData({headers,rows,filename:file.name});
      setMapping(detectColumns(headers));
      setStep("map");
    };
    reader.readAsText(file);
  };

  const processImport = () => {
    if(!rawData) return;
    const txs = rawData.rows.map(row => {
      const date = mapping.date!=null ? row[mapping.date] : "";
      const desc = mapping.description!=null ? row[mapping.description] : "";
      let amount = 0;
      if(mapping.amount!=null) amount=parseFloat(row[mapping.amount]?.replace(/[$,]/g,""))||0;
      else {
        const dr=mapping.debit!=null?parseFloat(row[mapping.debit]?.replace(/[$,]/g,""))||0:0;
        const cr=mapping.credit!=null?parseFloat(row[mapping.credit]?.replace(/[$,]/g,""))||0:0;
        amount=cr-dr;
      }
      const merchant = normalizeMerchant(desc);
      const cat = CategorizationService.categorize({normalizedMerchant:merchant,originalDescription:desc,amount},rules,correctionHistory);
      return {
        id:0,accountName:"Imported",importId:Date.now(),
        date,originalDescription:desc,normalizedMerchant:merchant,memo:"",
        amount,type:amount>0?"credit":"debit",
        catId:cat.catId,subcat:cat.subcat,confidence:parseFloat(cat.confidence.toFixed(2)),
        source:cat.source,reason:cat.reason,
        needsReview:cat.confidence<0.6,reviewed:false,recurringGroup:null,
      };
    }).filter(t=>t.date&&t.originalDescription);
    setParsed(txs);
    setStep("preview");
  };

  const confirmImport = () => {
    importTransactions(parsed);
    toast(`${parsed.length} transactions imported`,"success");
    setStep("done");
  };

  return (
    <div style={{maxWidth:800}}>
      <h1 style={{fontSize:22,fontWeight:700,letterSpacing:"-0.03em",marginBottom:4}}>Import Transactions</h1>
      <p style={{fontSize:13,color:T.textMuted,marginBottom:24}}>Upload CSV files from your bank or credit card</p>

      {step==="upload" && (
        <div onDrop={e=>{e.preventDefault();setDragOver(false);handleFile(e.dataTransfer.files[0]);}}
          onDragOver={e=>{e.preventDefault();setDragOver(true);}} onDragLeave={()=>setDragOver(false)}
          onClick={()=>fileRef.current?.click()}
          style={{border:`2px dashed ${dragOver?T.accent:T.border}`,borderRadius:12,padding:"60px 40px",textAlign:"center",cursor:"pointer",background:dragOver?T.accentSoft:T.surface,transition:"all 0.2s"}}>
          <Upload size={36} style={{color:T.accent,marginBottom:12}}/>
          <div style={{fontSize:15,fontWeight:500,marginBottom:4}}>Drop your CSV file here</div>
          <div style={{fontSize:13,color:T.textMuted}}>or click to browse</div>
          <input ref={fileRef} type="file" accept=".csv" style={{display:"none"}} onChange={e=>handleFile(e.target.files[0])}/>
        </div>
      )}

      {step==="map" && rawData && (
        <Card>
          <div style={{fontSize:14,fontWeight:600,marginBottom:16}}>Map Columns — {rawData.filename}</div>
          <p style={{fontSize:13,color:T.textMuted,marginBottom:16}}>Detected {rawData.headers.length} columns and {rawData.rows.length} rows. Verify mapping:</p>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
            {["date","description","amount","debit","credit"].map(field=>(
              <div key={field}>
                <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block",textTransform:"capitalize"}}>{field}</label>
                <Sel value={mapping[field]??""} onChange={v=>setMapping(p=>({...p,[field]:v?parseInt(v):undefined}))}
                  options={rawData.headers.map((h,i)=>({value:String(i),label:h}))} placeholder={`Select ${field}`} style={{width:"100%"}}/>
              </div>
            ))}
          </div>
          <div style={{fontSize:12,color:T.textMuted,marginBottom:8}}>Preview (first 3 rows):</div>
          <div style={{overflowX:"auto",marginBottom:16}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr>{rawData.headers.map((h,i)=><th key={i} style={{padding:"6px 8px",textAlign:"left",color:T.textMuted,borderBottom:`1px solid ${T.border}`}}>{h}</th>)}</tr></thead>
              <tbody>{rawData.rows.slice(0,3).map((row,ri)=><tr key={ri}>{row.map((cell,ci)=><td key={ci} style={{padding:"6px 8px",borderBottom:`1px solid ${T.border}`}}>{cell}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <div style={{display:"flex",gap:8}}>
            <Btn variant="ghost" onClick={()=>setStep("upload")}>Back</Btn>
            <Btn variant="primary" onClick={processImport} disabled={mapping.date==null||mapping.description==null}>Process & Preview</Btn>
          </div>
        </Card>
      )}

      {step==="preview" && (
        <Card>
          <div style={{fontSize:14,fontWeight:600,marginBottom:4}}>Preview Import</div>
          <p style={{fontSize:13,color:T.textMuted,marginBottom:12}}>{parsed.length} transactions parsed and categorized</p>
          <div style={{display:"flex",gap:12,marginBottom:16}}>
            <Badge color={T.green}>{parsed.filter(t=>t.confidence>=0.8).length} high confidence</Badge>
            <Badge color={T.amber}>{parsed.filter(t=>t.confidence>=0.5&&t.confidence<0.8).length} medium</Badge>
            <Badge color={T.red}>{parsed.filter(t=>t.confidence<0.5).length} low / needs review</Badge>
          </div>
          <div style={{maxHeight:320,overflow:"auto",marginBottom:16}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr style={{position:"sticky",top:0,background:T.surface}}>
                {["Date","Merchant","Amount","Category","Conf.","Source"].map(h=>(
                  <th key={h} style={{padding:"8px",textAlign:"left",color:T.textMuted,borderBottom:`1px solid ${T.border}`,fontWeight:500}}>{h}</th>
                ))}
              </tr></thead>
              <tbody>{parsed.slice(0,50).map((t,i)=>(
                <tr key={i} style={{borderBottom:`1px solid ${T.border}`}}>
                  <td style={{padding:"8px"}}>{t.date}</td>
                  <td style={{padding:"8px"}}>{t.normalizedMerchant}</td>
                  <td style={{padding:"8px",fontFamily:"'JetBrains Mono',monospace",color:t.amount>0?T.green:T.text}}>{fmt(t.amount)}</td>
                  <td style={{padding:"8px"}}>{catName(t.catId)}{t.subcat&&` › ${t.subcat}`}</td>
                  <td style={{padding:"8px"}}><ConfBadge score={t.confidence}/></td>
                  <td style={{padding:"8px"}}><SourceBadge source={t.source}/></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div style={{display:"flex",gap:8}}>
            <Btn variant="ghost" onClick={()=>setStep("map")}>Back</Btn>
            <Btn variant="primary" onClick={confirmImport}>Import {parsed.length} Transactions</Btn>
          </div>
        </Card>
      )}

      {step==="done" && (
        <Card style={{textAlign:"center",padding:40}}>
          <CheckCircle size={40} style={{color:T.green,marginBottom:12}}/>
          <div style={{fontSize:16,fontWeight:600,marginBottom:4}}>Import Complete!</div>
          <p style={{fontSize:13,color:T.textMuted,marginBottom:16}}>{parsed.length} transactions imported</p>
          <div style={{display:"flex",gap:8,justifyContent:"center"}}>
            <Btn variant="default" onClick={()=>{setStep("upload");setRawData(null);setParsed([]);}}>Import More</Btn>
            <Btn variant="primary" onClick={()=>setPage("transactions")}>View Transactions</Btn>
          </div>
        </Card>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// §12 — TRANSACTIONS PAGE
// ═══════════════════════════════════════════════════════════
function TransactionsPage({transactions,updateTransaction,bulkUpdate,addRule,setEditTx,setDrilldown}) {
  const [search,setSearch]=useState("");
  const [catFilter,setCatFilter]=useState("");
  const [confFilter,setConfFilter]=useState("");
  const [accountFilter,setAccountFilter]=useState("");
  const [reviewFilter,setReviewFilter]=useState("");
  const [dateFrom,setDateFrom]=useState("");
  const [dateTo,setDateTo]=useState("");
  const [sortField,setSortField]=useState("date");
  const [sortDir,setSortDir]=useState("desc");
  const [selected,setSelected]=useState(new Set());
  const [pg,setPg]=useState(0);
  const perPage=50;

  const filtered = useMemo(()=>{
    let txs=[...transactions];
    if(search){const s=search.toLowerCase();txs=txs.filter(t=>t.normalizedMerchant.toLowerCase().includes(s)||t.originalDescription.toLowerCase().includes(s));}
    if(catFilter) txs=txs.filter(t=>t.catId===parseInt(catFilter));
    if(confFilter==="high") txs=txs.filter(t=>t.confidence>=0.8);
    if(confFilter==="medium") txs=txs.filter(t=>t.confidence>=0.5&&t.confidence<0.8);
    if(confFilter==="low") txs=txs.filter(t=>t.confidence<0.5);
    if(accountFilter) txs=txs.filter(t=>t.accountName===accountFilter);
    if(reviewFilter==="reviewed") txs=txs.filter(t=>t.reviewed);
    if(reviewFilter==="unreviewed") txs=txs.filter(t=>!t.reviewed);
    if(reviewFilter==="needs") txs=txs.filter(t=>t.needsReview);
    if(dateFrom) txs=txs.filter(t=>t.date>=dateFrom);
    if(dateTo) txs=txs.filter(t=>t.date<=dateTo);
    txs.sort((a,b)=>{
      let va=a[sortField],vb=b[sortField];
      if(typeof va==="string") return sortDir==="asc"?va.localeCompare(vb):vb.localeCompare(va);
      return sortDir==="asc"?va-vb:vb-va;
    });
    return txs;
  },[transactions,search,catFilter,confFilter,accountFilter,reviewFilter,dateFrom,dateTo,sortField,sortDir]);

  const paged = filtered.slice(pg*perPage,(pg+1)*perPage);
  const totalPages = Math.ceil(filtered.length/perPage);
  const accounts = useMemo(()=>[...new Set(transactions.map(t=>t.accountName))],[transactions]);
  const allSel = paged.length>0 && paged.every(t=>selected.has(t.id));
  const hasFilters = catFilter||confFilter||accountFilter||reviewFilter||dateFrom||dateTo||search;

  const handleSort = f => { if(sortField===f) setSortDir(d=>d==="asc"?"desc":"asc"); else{setSortField(f);setSortDir("desc");} };

  const SH = ({field,children}) => (
    <th onClick={()=>handleSort(field)} style={{padding:"8px 10px",textAlign:"left",color:T.textMuted,fontSize:11,fontWeight:600,borderBottom:`1px solid ${T.border}`,cursor:"pointer",userSelect:"none",whiteSpace:"nowrap",textTransform:"uppercase",letterSpacing:"0.05em"}}>
      <span style={{display:"inline-flex",alignItems:"center",gap:4}}>{children}{sortField===field&&(sortDir==="asc"?<ChevronUp size={12}/>:<ChevronDown size={12}/>)}</span>
    </th>
  );

  const TH = ({children}) => <th style={{padding:"8px 10px",textAlign:"left",color:T.textMuted,fontSize:11,fontWeight:600,borderBottom:`1px solid ${T.border}`,textTransform:"uppercase",letterSpacing:"0.05em"}}>{children}</th>;

  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,letterSpacing:"-0.03em",marginBottom:4}}>Transactions</h1>
          <p style={{fontSize:13,color:T.textMuted}}>{filtered.length} of {transactions.length} transactions</p>
        </div>
        {selected.size>0 && (
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <span style={{fontSize:12,color:T.textMuted}}>{selected.size} selected</span>
            <BulkEditBtn ids={[...selected]} bulkUpdate={bulkUpdate} onDone={()=>setSelected(new Set())}/>
          </div>
        )}
      </div>

      {/* FILTERS */}
      <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap",alignItems:"center"}}>
        <Inp value={search} onChange={setSearch} placeholder="Search..." icon={Search} style={{width:220}}/>
        <Sel value={catFilter} onChange={setCatFilter} options={CATEGORIES.map(c=>({value:String(c.id),label:c.name}))} placeholder="Category"/>
        <Sel value={confFilter} onChange={setConfFilter} options={[{value:"high",label:"High Conf."},{value:"medium",label:"Medium"},{value:"low",label:"Low"}]} placeholder="Confidence"/>
        <Sel value={accountFilter} onChange={setAccountFilter} options={accounts} placeholder="Account"/>
        <Sel value={reviewFilter} onChange={setReviewFilter} options={[{value:"reviewed",label:"Reviewed"},{value:"unreviewed",label:"Unreviewed"},{value:"needs",label:"Needs Review"}]} placeholder="Status"/>
        <Inp type="date" value={dateFrom} onChange={setDateFrom} placeholder="From" style={{width:140}}/>
        <Inp type="date" value={dateTo} onChange={setDateTo} placeholder="To" style={{width:140}}/>
        {hasFilters && <Btn variant="ghost" size="sm" onClick={()=>{setCatFilter("");setConfFilter("");setAccountFilter("");setReviewFilter("");setDateFrom("");setDateTo("");setSearch("");}}><X size={13}/> Clear</Btn>}
      </div>

      <Card style={{padding:0,overflow:"hidden"}}>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr style={{background:T.surfaceAlt}}>
              <th style={{padding:"8px 10px",width:36,borderBottom:`1px solid ${T.border}`}}>
                <input type="checkbox" checked={allSel} onChange={()=>{if(allSel)setSelected(new Set());else setSelected(new Set(paged.map(t=>t.id)));}} style={{cursor:"pointer"}}/>
              </th>
              <SH field="date">Date</SH>
              <TH>Description</TH>
              <SH field="normalizedMerchant">Merchant</SH>
              <SH field="amount">Amount</SH>
              <TH>Category</TH>
              <SH field="confidence">Conf.</SH>
              <TH>Source</TH>
              <TH>Account</TH>
              <th style={{padding:"8px 10px",width:40,borderBottom:`1px solid ${T.border}`}}></th>
            </tr></thead>
            <tbody>
              {paged.map(t=>(
                <tr key={t.id} style={{borderBottom:`1px solid ${T.border}`,background:selected.has(t.id)?T.accentSoft:t.needsReview?T.amberSoft:"transparent",transition:"background 0.1s"}}
                  onMouseEnter={e=>{if(!selected.has(t.id))e.currentTarget.style.background=T.accentSoft;}}
                  onMouseLeave={e=>{if(!selected.has(t.id))e.currentTarget.style.background=t.needsReview?T.amberSoft:"transparent";}}>
                  <td style={{padding:"8px 10px"}}><input type="checkbox" checked={selected.has(t.id)} onChange={()=>{const s=new Set(selected);s.has(t.id)?s.delete(t.id):s.add(t.id);setSelected(s);}} style={{cursor:"pointer"}}/></td>
                  <td style={{padding:"8px 10px",fontSize:12,whiteSpace:"nowrap",fontFamily:"'JetBrains Mono',monospace",color:T.textMuted}}>{t.date}</td>
                  <td style={{padding:"8px 10px",fontSize:12,color:T.textMuted,maxWidth:170,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}} title={t.originalDescription}>{t.originalDescription}</td>
                  <td style={{padding:"8px 10px",fontSize:13,fontWeight:500}}>{t.normalizedMerchant}</td>
                  <td style={{padding:"8px 10px",fontSize:13,fontWeight:600,fontFamily:"'JetBrains Mono',monospace",color:t.amount>0?T.green:T.text,whiteSpace:"nowrap"}}>{fmt(t.amount)}</td>
                  <td style={{padding:"8px 10px",fontSize:12}}><span>{catName(t.catId)}</span>{t.subcat&&<span style={{color:T.textMuted}}> › {t.subcat}</span>}</td>
                  <td style={{padding:"8px 10px"}}><ConfBadge score={t.confidence}/></td>
                  <td style={{padding:"8px 10px"}}><SourceBadge source={t.source}/></td>
                  <td style={{padding:"8px 10px",fontSize:12,color:T.textMuted}}>{t.accountName}</td>
                  <td style={{padding:"8px 10px"}}><IconBtn icon={Edit3} onClick={()=>setEditTx(t)} label="Edit" size={14}/></td>
                </tr>
              ))}
              {paged.length===0 && <tr><td colSpan={10}><Empty icon={Search} title="No transactions found" sub="Try adjusting your filters"/></td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages>1 && (
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 16px",borderTop:`1px solid ${T.border}`}}>
            <span style={{fontSize:12,color:T.textMuted}}>Page {pg+1} of {totalPages} · {filtered.length} results</span>
            <div style={{display:"flex",gap:4}}>
              <Btn size="sm" variant="ghost" onClick={()=>setPg(p=>Math.max(0,p-1))} disabled={pg===0}><ChevronLeft size={14}/></Btn>
              <Btn size="sm" variant="ghost" onClick={()=>setPg(p=>Math.min(totalPages-1,p+1))} disabled={pg===totalPages-1}><ChevronRight size={14}/></Btn>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

// ── Bulk Edit ──
function BulkEditBtn({ids,bulkUpdate,onDone}) {
  const [open,setOpen]=useState(false);
  const [catId,setCatId]=useState("");
  const [subcat,setSubcat]=useState("");
  const cat=catObj(parseInt(catId));
  return (
    <>
      <Btn variant="primary" size="sm" onClick={()=>setOpen(true)}>Bulk Edit ({ids.length})</Btn>
      <Modal open={open} onClose={()=>setOpen(false)} title={`Bulk Edit ${ids.length} Transactions`} width={400}>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div>
            <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block"}}>Category</label>
            <Sel value={catId} onChange={v=>{setCatId(v);setSubcat("");}} options={CATEGORIES.map(c=>({value:String(c.id),label:c.name}))} placeholder="Select category" style={{width:"100%"}}/>
          </div>
          {cat&&cat.subs.length>0&&(<div>
            <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block"}}>Subcategory</label>
            <Sel value={subcat} onChange={setSubcat} options={cat.subs} placeholder="Select subcategory" style={{width:"100%"}}/>
          </div>)}
          <Btn variant="primary" onClick={()=>{if(catId){bulkUpdate(ids,{catId:parseInt(catId),subcat,confidence:1,source:"user",reason:"Bulk edit"});setOpen(false);onDone();}}} disabled={!catId}>Apply to {ids.length} transactions</Btn>
        </div>
      </Modal>
    </>
  );
}

// ═══════════════════════════════════════════════════════════
// §13 — REVIEW PAGE
// ═══════════════════════════════════════════════════════════
function ReviewPage({transactions,needsReview,updateTransaction,bulkUpdate,addRule}) {
  const [tab,setTab]=useState("all");
  const [editTx,setEditTx]=useState(null);
  const [selected,setSelected]=useState(new Set());
  const toast = useToast();

  const uncat=useMemo(()=>transactions.filter(t=>t.catId===18&&!t.reviewed),[transactions]);
  const low=useMemo(()=>transactions.filter(t=>t.confidence<0.5&&!t.reviewed),[transactions]);
  const med=useMemo(()=>transactions.filter(t=>t.confidence>=0.5&&t.confidence<0.8&&!t.reviewed),[transactions]);
  const recent=useMemo(()=>transactions.filter(t=>t.source==="user").slice(0,20),[transactions]);

  const tabs=[
    {id:"all",label:"All Review",count:needsReview.length},
    {id:"uncat",label:"Uncategorized",count:uncat.length},
    {id:"low",label:"Low Conf.",count:low.length},
    {id:"med",label:"Medium Conf.",count:med.length},
    {id:"recent",label:"Recently Changed",count:recent.length},
  ];
  const items = tab==="all"?needsReview:tab==="uncat"?uncat:tab==="low"?low:tab==="med"?med:recent;

  const approveAll=()=>{
    const ids=items.filter(t=>t.confidence>=0.5).map(t=>t.id);
    if(ids.length===0){toast("No medium+ confidence items to approve","error");return;}
    bulkUpdate(ids,{reviewed:true,needsReview:false});
    toast(`Approved ${ids.length} transactions`,"success");
  };

  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,letterSpacing:"-0.03em",marginBottom:4}}>Review Queue</h1>
          <p style={{fontSize:13,color:T.textMuted}}>{needsReview.length} transactions need attention</p>
        </div>
        <div style={{display:"flex",gap:8}}>
          {selected.size>0&&<BulkEditBtn ids={[...selected]} bulkUpdate={bulkUpdate} onDone={()=>setSelected(new Set())}/>}
          <Btn variant="success" size="sm" onClick={approveAll}><Check size={13}/> Approve All Suggested</Btn>
        </div>
      </div>

      <Tabs tabs={tabs} active={tab} onChange={setTab}/>

      <div style={{marginTop:16}}>
        {items.length===0 ? (
          <Empty icon={CheckCircle} title="All caught up!" sub="No transactions need review in this tab."/>
        ) : (
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {items.slice(0,40).map(t=>(
              <Card key={t.id} style={{padding:14,display:"flex",alignItems:"center",gap:14,background:selected.has(t.id)?T.accentSoft:T.surface}}>
                <input type="checkbox" checked={selected.has(t.id)} onChange={()=>{const s=new Set(selected);s.has(t.id)?s.delete(t.id):s.add(t.id);setSelected(s);}} style={{cursor:"pointer",flexShrink:0}}/>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                    <span style={{fontSize:13,fontWeight:600}}>{t.normalizedMerchant}</span>
                    <span style={{fontSize:12,fontFamily:"'JetBrains Mono',monospace",fontWeight:600,color:t.amount>0?T.green:T.text}}>{fmt(t.amount)}</span>
                    <span style={{fontSize:11,color:T.textMuted}}>{t.date}</span>
                  </div>
                  <div style={{fontSize:12,color:T.textMuted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.originalDescription}</div>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:12}}>{catName(t.catId)}{t.subcat&&` › ${t.subcat}`}</div>
                    <div style={{display:"flex",gap:4,marginTop:2,justifyContent:"flex-end"}}><ConfBadge score={t.confidence}/><SourceBadge source={t.source}/></div>
                  </div>
                  <div style={{display:"flex",gap:2}}>
                    <IconBtn icon={Check} onClick={()=>{updateTransaction(t.id,{reviewed:true,needsReview:false});toast("Approved","success");}} label="Approve"/>
                    <IconBtn icon={Edit3} onClick={()=>setEditTx(t)} label="Edit"/>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={!!editTx} onClose={()=>setEditTx(null)} title="Edit Transaction" width={500}>
        {editTx&&<EditTxForm tx={editTx} onSave={u=>{updateTransaction(editTx.id,u);setEditTx(null);}} addRule={addRule}/>}
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// §14 — RULES PAGE
// ═══════════════════════════════════════════════════════════
function RulesPage({rules,setRules,addRule}) {
  const [showAdd,setShowAdd]=useState(false);
  const [nm,setNm]=useState("");
  const [nd,setNd]=useState("");
  const [nc,setNc]=useState("");
  const [ns,setNs]=useState("");
  const cat=catObj(parseInt(nc));
  const toast = useToast();

  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,letterSpacing:"-0.03em",marginBottom:4}}>Categorization Rules</h1>
          <p style={{fontSize:13,color:T.textMuted}}>{rules.length} rules — the more rules, the smarter your categorization</p>
        </div>
        <Btn variant="primary" onClick={()=>setShowAdd(true)}><Plus size={14}/> Add Rule</Btn>
      </div>

      <div style={{padding:14,borderRadius:8,background:T.surfaceAlt,marginBottom:16,display:"flex",alignItems:"center",gap:10}}>
        <Info size={16} style={{color:T.accent,flexShrink:0}}/>
        <div style={{fontSize:13,color:T.textMuted}}>
          Rules are checked first during categorization. When you correct a transaction and check "Create rule," it gets added here. AI is only used as a fallback for unmatched transactions.
        </div>
      </div>

      <Modal open={showAdd} onClose={()=>setShowAdd(false)} title="Create New Rule" width={460}>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div>
            <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block"}}>Merchant Match</label>
            <Inp value={nm} onChange={setNm} placeholder="e.g. starbucks" style={{width:"100%"}}/>
          </div>
          <div>
            <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block"}}>Description Match</label>
            <Inp value={nd} onChange={setNd} placeholder="e.g. monthly fee" style={{width:"100%"}}/>
          </div>
          <div>
            <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block"}}>Assign Category</label>
            <Sel value={nc} onChange={v=>{setNc(v);setNs("");}} options={CATEGORIES.map(c=>({value:String(c.id),label:c.name}))} placeholder="Select..." style={{width:"100%"}}/>
          </div>
          {cat&&cat.subs.length>0&&(<div>
            <label style={{fontSize:12,color:T.textMuted,marginBottom:4,display:"block"}}>Assign Subcategory</label>
            <Sel value={ns} onChange={setNs} options={cat.subs} placeholder="Select..." style={{width:"100%"}}/>
          </div>)}
          <Btn variant="primary" onClick={()=>{
            if((nm||nd)&&nc){addRule({merchant:nm,desc:nd,catId:parseInt(nc),subcat:ns,priority:10});setShowAdd(false);setNm("");setNd("");setNc("");setNs("");}
          }} disabled={!(nm||nd)||!nc}>Create Rule</Btn>
        </div>
      </Modal>

      <Card style={{padding:0}}>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{background:T.surfaceAlt}}>
            {["Merchant Match","Description Match","Category","Subcategory","Priority",""].map(h=>(
              <th key={h} style={{padding:"10px 12px",textAlign:"left",color:T.textMuted,fontSize:11,fontWeight:600,borderBottom:`1px solid ${T.border}`,textTransform:"uppercase",letterSpacing:"0.05em"}}>{h}</th>
            ))}
          </tr></thead>
          <tbody>{rules.map(r=>(
            <tr key={r.id} style={{borderBottom:`1px solid ${T.border}`}}>
              <td style={{padding:"10px 12px",fontSize:13}}>{r.merchant?<code style={{padding:"2px 6px",borderRadius:4,background:T.surfaceAlt,fontSize:12,fontFamily:"'JetBrains Mono',monospace"}}>{r.merchant}</code>:<span style={{color:T.textDim}}>—</span>}</td>
              <td style={{padding:"10px 12px",fontSize:13}}>{r.desc?<code style={{padding:"2px 6px",borderRadius:4,background:T.surfaceAlt,fontSize:12,fontFamily:"'JetBrains Mono',monospace"}}>{r.desc}</code>:<span style={{color:T.textDim}}>—</span>}</td>
              <td style={{padding:"10px 12px",fontSize:13}}>{catName(r.catId)}</td>
              <td style={{padding:"10px 12px",fontSize:13,color:r.subcat?T.text:T.textDim}}>{r.subcat||"—"}</td>
              <td style={{padding:"10px 12px",fontSize:13,fontFamily:"'JetBrains Mono',monospace"}}>{r.priority}</td>
              <td style={{padding:"10px 12px"}}><IconBtn icon={Trash2} onClick={()=>{setRules(p=>p.filter(x=>x.id!==r.id));toast("Rule deleted","info");}} label="Delete" danger size={14}/></td>
            </tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// §15 — ACCOUNTS PAGE (Future integration point)
// ═══════════════════════════════════════════════════════════
function AccountsPage() {
  const accounts = AccountService.accounts;
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,letterSpacing:"-0.03em",marginBottom:4}}>Accounts</h1>
          <p style={{fontSize:13,color:T.textMuted}}>Connect financial accounts for automatic transaction sync</p>
        </div>
        <Btn variant="primary" disabled><Link2 size={14}/> Connect Account</Btn>
      </div>

      <div style={{padding:16,borderRadius:10,background:`linear-gradient(135deg,${T.accent}12,${T.teal}12)`,border:`1px solid ${T.accent}30`,marginBottom:24}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
          <Sparkles size={18} style={{color:T.accent}}/>
          <span style={{fontSize:14,fontWeight:600}}>Direct bank connections coming soon</span>
        </div>
        <p style={{fontSize:13,color:T.textMuted,lineHeight:1.5}}>
          We're building secure integrations with Plaid, MX, and Finicity to automatically import transactions from your bank accounts, credit cards, and investment accounts. For now, use CSV import.
        </p>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
        {accounts.map(acc=>(
          <Card key={acc.id}>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
              <div style={{width:40,height:40,borderRadius:8,background:T.surfaceAlt,display:"flex",alignItems:"center",justifyContent:"center"}}>
                {acc.type==="checking"?<Building size={18} style={{color:T.accent}}/>:<CreditCard size={18} style={{color:T.purple}}/>}
              </div>
              <div>
                <div style={{fontSize:14,fontWeight:600}}>{acc.name}</div>
                <div style={{fontSize:12,color:T.textMuted}}>{acc.institution} · {acc.type}</div>
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <Badge color={T.textDim}>CSV Import Only</Badge>
              <Btn variant="ghost" size="sm" disabled><ExternalLink size={12}/> Connect</Btn>
            </div>
          </Card>
        ))}

        {/* Add account card */}
        <Card style={{border:`2px dashed ${T.border}`,background:"transparent",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:140,opacity:0.5,cursor:"not-allowed"}}>
          <Plus size={24} style={{color:T.textDim,marginBottom:8}}/>
          <div style={{fontSize:13,color:T.textDim}}>Add New Account</div>
          <div style={{fontSize:11,color:T.textDim}}>Coming soon</div>
        </Card>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// §16 — EXPORTS PAGE
// ═══════════════════════════════════════════════════════════
function ExportsPage({transactions,expenses}) {
  const toast = useToast();

  const genCSV = (data,headers,filename) => {
    const csv=[headers.join(","),...data.map(row=>headers.map(h=>{const v=row[h]??"";return typeof v==="string"&&v.includes(",")?`"${v}"`:v;}).join(","))].join("\n");
    const blob=new Blob([csv],{type:"text/csv"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;a.download=filename||"export.csv";a.click();
    URL.revokeObjectURL(url);
    toast("Export downloaded","success");
  };

  const exports = [
    {
      title:"All Transactions (Categorized)",
      desc:"Complete export with categories, confidence scores, and source attribution",
      icon:FileText,
      action:()=>genCSV(
        transactions.map(t=>({date:t.date,original_description:t.originalDescription,merchant:t.normalizedMerchant,amount:t.amount,category:catName(t.catId),subcategory:t.subcat||"",confidence:t.confidence,source:t.source,account:t.accountName,reviewed:t.reviewed?"yes":"no"})),
        ["date","original_description","merchant","amount","category","subcategory","confidence","source","account","reviewed"],
        "clarity_transactions.csv"
      ),
    },
    {
      title:"Monthly Summary",
      desc:"Spending totals by month and category",
      icon:BarChart,
      action:()=>{
        const map={};
        expenses.forEach(t=>{const mo=t.date.substring(0,7);const cat=catName(t.catId);const k=`${mo}|${cat}`;map[k]=(map[k]||0)+Math.abs(t.amount);});
        genCSV(Object.entries(map).sort().map(([k,v])=>{const[month,category]=k.split("|");return{month,category,total:v.toFixed(2)};})
        ,["month","category","total"],"clarity_monthly.csv");
      },
    },
    {
      title:"Category Summary",
      desc:"Total spending per category and subcategory",
      icon:List,
      action:()=>{
        const map={};
        expenses.forEach(t=>{const k=`${catName(t.catId)}|${t.subcat||""}`;map[k]=(map[k]||0)+Math.abs(t.amount);});
        genCSV(Object.entries(map).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{const[category,subcategory]=k.split("|");return{category,subcategory,total:v.toFixed(2)};})
        ,["category","subcategory","total"],"clarity_categories.csv");
      },
    },
    {
      title:"Recurring Expenses",
      desc:"Detected recurring transactions and monthly averages",
      icon:RefreshCw,
      action:()=>{
        const map={};
        transactions.filter(t=>t.recurringGroup&&t.amount<0).forEach(t=>{if(!map[t.recurringGroup])map[t.recurringGroup]={amounts:[],cat:catName(t.catId),sub:t.subcat};map[t.recurringGroup].amounts.push(Math.abs(t.amount));});
        genCSV(Object.entries(map).map(([merchant,d])=>({merchant,category:d.cat,subcategory:d.sub||"",monthly_amount:(d.amounts.reduce((s,a)=>s+a,0)/d.amounts.length).toFixed(2),occurrences:d.amounts.length}))
        ,["merchant","category","subcategory","monthly_amount","occurrences"],"clarity_recurring.csv");
      },
    },
  ];

  return (
    <div>
      <h1 style={{fontSize:22,fontWeight:700,letterSpacing:"-0.03em",marginBottom:4}}>Export & Reports</h1>
      <p style={{fontSize:13,color:T.textMuted,marginBottom:24}}>Download your financial data</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
        {exports.map((exp,i)=>(
          <Card key={i} onClick={exp.action} style={{cursor:"pointer"}}>
            <exp.icon size={24} style={{color:T.accent,marginBottom:12}}/>
            <div style={{fontSize:14,fontWeight:600,marginBottom:4}}>{exp.title}</div>
            <div style={{fontSize:12,color:T.textMuted,marginBottom:12}}>{exp.desc}</div>
            <Btn variant="default" size="sm"><Download size={13}/> Export CSV</Btn>
          </Card>
        ))}
      </div>
    </div>
  );
}
