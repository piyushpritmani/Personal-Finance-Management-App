import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  LayoutDashboard, ArrowLeftRight, Landmark, CreditCard, TrendingUp,
  PiggyBank, Repeat, HandCoins, BarChart3, Wallet, Target, Settings,
  Plus, Search, Download, Upload, Trash2, Edit3, Copy,
  X, AlertTriangle, Moon, Sun, Sparkles,
  ShieldCheck, Cloud, CloudOff, Database, CheckCircle2,
  Menu, Info, Sliders, LogOut, RotateCcw, Scale, Eye, EyeOff, FolderSync,
  WifiOff, Tag, Users, Check
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid, Legend
} from 'recharts';

/* ============================================================================
1. DESIGN TOKENS, THEMES & CURRENCY UTILITIES (INTEGER PAISE/CENTS MATH)
   ============================================================================ */

const ACCENT_THEMES = {
  indigo: {
    name: 'Indigo',
    primary: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    soft: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
    text: 'text-indigo-600 dark:text-indigo-400',
    hex: '#4f46e5',
  },
  emerald: {
    name: 'Emerald',
    primary: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    soft: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    text: 'text-emerald-600 dark:text-emerald-400',
    hex: '#059669',
  },
  slate: {
    name: 'Slate',
    primary: 'bg-slate-800 hover:bg-slate-900 dark:bg-slate-200 dark:hover:bg-white dark:text-slate-900 text-white',
    soft: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    text: 'text-slate-700 dark:text-slate-300',
    hex: '#334155',
  },
  rose: {
    name: 'Rose',
    primary: 'bg-rose-600 hover:bg-rose-700 text-white',
    soft: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
    text: 'text-rose-600 dark:text-rose-400',
    hex: '#e11d48',
  },
};

const CURRENCIES = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', name: 'Indian Rupee' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', name: 'British Pound' },
};

const CHART_COLORS = [
  '#4f46e5', '#059669', '#f59e0b', '#e11d48', '#0ea5e9',
  '#8b5cf6', '#14b8a6', '#f97316', '#ec4899', '#64748b'
];

const toPaise = (amount) => {
  const num = typeof amount === 'string' ? parseFloat(amount.replace(/[^0-9.-]/g, '')) : Number(amount);
  if (Number.isNaN(num)) return 0;
  return Math.round(num * 100);
};

const fromPaise = (paise) => (Number(paise || 0) / 100);

const formatMoney = (paise, currencyCode = 'INR', compact = false) => {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const val = fromPaise(paise);
  if (compact && Math.abs(val) >= 100000 && currencyCode === 'INR') {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 10000000) return `${sign}${cfg.symbol}${(abs / 10000000).toFixed(2)}Cr`;
    return `${sign}${cfg.symbol}${(abs / 100000).toFixed(2)}L`;
  }
  if (compact && Math.abs(val) >= 1000) {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency', currency: cfg.code, notation: 'compact', maximumFractionDigits: 1
    }).format(val);
  }
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency', currency: cfg.code, minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(val);
};

const formatDate = (isoDate, fmt = 'DD MMM YYYY') => {
  if (!isoDate) return '-';
  const d = new Date(isoDate.length === 10 ? isoDate + 'T00:00:00' : isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const day = String(d.getDate()).padStart(2, '0');
  const mon = d.toLocaleString('en-IN', { month: 'short' });
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  if (fmt === 'YYYY-MM-DD') return `${yyyy}-${mm}-${day}`;
  if (fmt === 'DD/MM/YYYY') return `${day}/${mm}/${yyyy}`;
  return `${day} ${mon} ${yyyy}`;
};

const todayISO = () => new Date().toISOString().slice(0, 10);
const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function getMonthKey(isoDate) {
  return isoDate ? isoDate.slice(0, 7) : '';
}

function prevMonthKey(monthKey) {
  if (!monthKey || monthKey.length < 7) return '';
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function addMonthsToISO(startISO, monthsToAdd) {
  const base = startISO ? new Date(startISO + 'T00:00:00') : new Date();
  const targetMonthIndex = base.getMonth() + Number(monthsToAdd || 0);
  const year = base.getFullYear() + Math.floor(targetMonthIndex / 12);
  const month = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInMonth = new Date(year, month + 1, 0).getDate();
  const clampedDay = Math.min(base.getDate(), maxDayInMonth);
  return new Date(year, month, clampedDay).toISOString().slice(0, 10);
}

const toLocalISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function computeNextDueDate(currentDueISO, frequency, dayOfMonth = null) {
  const base = currentDueISO ? new Date(currentDueISO + 'T00:00:00') : new Date();
  if (Number.isNaN(base.getTime())) return toLocalISO(new Date());

  if (frequency === 'daily') {
    base.setDate(base.getDate() + 1);
    return toLocalISO(base);
  }
  if (frequency === 'weekly') {
    base.setDate(base.getDate() + 7);
    return toLocalISO(base);
  }

  const stepMonths =
    frequency === 'quarterly' ? 3 :
    frequency === 'half_yearly' ? 6 :
    frequency === 'yearly' ? 12 : 1;

  const targetMonthIndex = base.getMonth() + stepMonths;
  const year = base.getFullYear() + Math.floor(targetMonthIndex / 12);
  const month = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = new Date(year, month + 1, 0).getDate();
  const desiredDay = Number(dayOfMonth) || base.getDate();
  const safeDay = Math.max(1, Math.min(desiredDay, maxDay));
  return toLocalISO(new Date(year, month, safeDay));
}

function initialDueDateForSchedule(frequency, startDateISO, dayOfMonth) {
  const today = todayISO();
  if (frequency === 'monthly' && dayOfMonth) {
    const dom = Math.max(1, Math.min(31, Number(dayOfMonth)));
    const ref = new Date((startDateISO || today) + 'T00:00:00');
    const maxDay = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    const candidate = toLocalISO(new Date(ref.getFullYear(), ref.getMonth(), Math.min(dom, maxDay)));
    if (candidate >= (startDateISO || today)) return candidate;
    return computeNextDueDate(candidate, 'monthly', dom);
  }
  return startDateISO || today;
}
/* ============================================================================
2. DEFAULT CATEGORIES, TYPES & DEMO DATA (SCHEMA v1)
   ============================================================================ */

const DEFAULT_CATEGORIES = [
  { id: 'cat_groceries', name: 'Groceries', group: 'Essentials', type: 'expense', color: '#059669' },
  { id: 'cat_rent', name: 'Rent', group: 'Essentials', type: 'expense', color: '#4f46e5' },
  { id: 'cat_utilities', name: 'Electricity & Bills', group: 'Essentials', type: 'expense', color: '#0ea5e9' },
  { id: 'cat_internet', name: 'Internet & Mobile', group: 'Essentials', type: 'expense', color: '#6366f1' },
  { id: 'cat_medical', name: 'Medical & Health', group: 'Essentials', type: 'expense', color: '#e11d48' },
  { id: 'cat_dining', name: 'Restaurants & Dining', group: 'Lifestyle', type: 'expense', color: '#f97316' },
  { id: 'cat_shopping', name: 'Shopping', group: 'Lifestyle', type: 'expense', color: '#ec4899' },
  { id: 'cat_entertainment', name: 'Entertainment', group: 'Lifestyle', type: 'expense', color: '#8b5cf6' },
  { id: 'cat_travel', name: 'Travel & Hotels', group: 'Lifestyle', type: 'expense', color: '#14b8a6' },
  { id: 'cat_transport', name: 'Fuel & Transport', group: 'Transportation', type: 'expense', color: '#f59e0b' },
  { id: 'cat_insurance', name: 'Insurance Premiums', group: 'Financial', type: 'expense', color: '#64748b' },
  { id: 'cat_interest', name: 'Loan Interest', group: 'Financial', type: 'expense', color: '#dc2626' },
  { id: 'cat_charges', name: 'Bank Charges & Taxes', group: 'Financial', type: 'expense', color: '#475569' },
  { id: 'cat_salary', name: 'Salary', group: 'Income', type: 'income', color: '#10b981' },
  { id: 'cat_freelance', name: 'Freelance & Bonus', group: 'Income', type: 'income', color: '#059669' },
  { id: 'cat_dividend', name: 'Interest & Dividends', group: 'Income', type: 'income', color: '#0ea5e9' },
  { id: 'cat_other_inc', name: 'Other Income', group: 'Income', type: 'income', color: '#6366f1' },
  { id: 'cat_transfer', name: 'Account Transfer', group: 'System', type: 'transfer', color: '#64748b' },
  { id: 'cat_cc_payment', name: 'Credit Card Settlement', group: 'System', type: 'cc_payment', color: '#475569' },
  { id: 'cat_investment', name: 'Investment / SIP', group: 'System', type: 'investment', color: '#059669' },
  { id: 'cat_loan_principal', name: 'Loan Principal Repayment', group: 'System', type: 'loan_repayment', color: '#f59e0b' },
  { id: 'cat_adjustment', name: 'Balance Adjustment', group: 'System', type: 'adjustment', color: '#94a3b8' },
];

const PAYMENT_METHODS = ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash', 'Auto-Debit', 'NEFT/IMPS'];

const createEmptyWorkspace = (prefs = {}) => ({
  schemaVersion: 1,
  isDemoMode: false,
  lastModified: new Date().toISOString(),
  preferences: {
    displayName: prefs.displayName || '',
    country: prefs.country || 'India',
    currency: prefs.currency || 'INR',
    financialYear: prefs.financialYear || 'apr-mar',
    dateFormat: prefs.dateFormat || 'DD MMM YYYY',
    theme: prefs.theme || 'light',
    accentColor: prefs.accentColor || 'indigo',
    onboardingComplete: prefs.onboardingComplete ?? false,
    autoSync: prefs.autoSync ?? true,
    defaultAccountId: '',
    defaultPaymentMethod: 'UPI',
  },
  categories: [...DEFAULT_CATEGORIES],
  tags: ['Essential', 'Work', 'Family', 'Tax-Saving', 'Vacation'],
  accounts: [],
  transactions: [],
  investments: [],
  loans: [],
  budgets: [],
  recurring: [],
  receivables: [],
  goals: [],
  backups: [],
});

const createDemoWorkspace = () => {
  const now = new Date();
  const ym = (offsetMonths = 0, day = 1) => {
    const maxDay = new Date(now.getFullYear(), now.getMonth() + offsetMonths + 1, 0).getDate();
    const d = new Date(now.getFullYear(), now.getMonth() + offsetMonths, Math.min(day, maxDay));
    return d.toISOString().slice(0, 10);
  };

  return {
    schemaVersion: 1,
    isDemoMode: true,
    lastModified: new Date().toISOString(),
    preferences: {
      displayName: 'Piyushhii',
      country: 'India',
      currency: 'INR',
      financialYear: 'apr-mar',
      dateFormat: 'DD MMM YYYY',
      theme: 'light',
      accentColor: 'indigo',
      onboardingComplete: true,
      autoSync: true,
      defaultAccountId: 'acc_hdfc',
      defaultPaymentMethod: 'UPI',
    },
    categories: [...DEFAULT_CATEGORIES],
    tags: ['Essential', 'Work', 'Family', 'Tax-Saving', 'SIP', 'Weekend'],
    accounts: [
      { id: 'acc_hdfc', name: 'HDFC Savings', type: 'savings', institution: 'HDFC Bank', openingBalance: toPaise(145000), openingDate: ym(-3, 1), currency: 'INR', notes: 'Primary salary account', archived: false },
      { id: 'acc_sbi', name: 'SBI Savings', type: 'savings', institution: 'State Bank of India', openingBalance: toPaise(85000), openingDate: ym(-3, 1), currency: 'INR', notes: 'Emergency & backup savings', archived: false },
      { id: 'acc_cash', name: 'Cash in Hand', type: 'cash', institution: 'Wallet', openingBalance: toPaise(12000), openingDate: ym(-3, 1), currency: 'INR', notes: 'Daily cash wallet', archived: false },
      {
        id: 'acc_cc_regalia', name: 'HDFC Regalia Credit Card', type: 'credit_card', institution: 'HDFC Bank',
        openingBalance: toPaise(18500), openingDate: ym(-3, 1), currency: 'INR',
        creditLimit: toPaise(300000), cycleStartDay: 21, cycleEndDay: 20, dueDateDay: 10,
        notes: 'Cycle 21st to 20th • Due 10th', archived: false
      },
      { id: 'acc_paytm', name: 'UPI Lite / Wallet', type: 'wallet', institution: 'Paytm', openingBalance: toPaise(3500), openingDate: ym(-3, 1), currency: 'INR', notes: 'Small daily payments', archived: false },
    ],
    transactions: [
      { id: 'tx_1', date: ym(-2, 1), type: 'income', amount: toPaise(115000), categoryId: 'cat_salary', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'NEFT/IMPS', merchant: 'TechCorp India Pvt Ltd', description: 'Monthly Salary', tags: ['Work'], notes: '' },
      { id: 'tx_2', date: ym(-2, 3), type: 'expense', amount: toPaise(26000), categoryId: 'cat_rent', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'UPI', merchant: 'Landlord', description: 'Apartment Rent', tags: ['Essential'], notes: '' },
      { id: 'tx_3', date: ym(-2, 5), type: 'investment', amount: toPaise(20000), categoryId: 'cat_investment', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'Auto-Debit', merchant: 'Zerodha Coin', description: 'Nifty 50 Index Fund SIP', tags: ['SIP', 'Tax-Saving'], notes: '' },
      { id: 'tx_17', date: ym(0, 1), type: 'income', amount: toPaise(115000), categoryId: 'cat_salary', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'NEFT/IMPS', merchant: 'TechCorp India Pvt Ltd', description: 'Monthly Salary', tags: ['Work'], notes: '' },
      { id: 'tx_18', date: ym(0, 2), type: 'expense', amount: toPaise(26000), categoryId: 'cat_rent', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'UPI', merchant: 'Landlord', description: 'Apartment Rent', tags: ['Essential'], notes: '' },
      { id: 'tx_19', date: ym(0, 5), type: 'investment', amount: toPaise(20000), categoryId: 'cat_investment', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'Auto-Debit', merchant: 'Zerodha Coin', description: 'Nifty 50 Index Fund SIP', tags: ['SIP'], notes: '' },
      { id: 'tx_20', date: ym(0, 10), type: 'expense', amount: toPaise(4000), categoryId: 'cat_dining', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'Toit Brewpub', description: 'Group dinner (split with Rohan)', tags: ['Split'], notes: '' },
    ],
    investments: [
      { id: 'inv_1', name: 'Nifty 50 Index Fund (Direct)', type: 'mutual_fund', purchaseDate: '2024-01-05', investedAmount: toPaise(320000), currentValue: toPaise(388500), units: 1620.4, realisedReturns: 0, notes: 'Core wealth creation SIP' },
      { id: 'inv_2', name: 'Parag Parikh Flexi Cap', type: 'mutual_fund', purchaseDate: '2024-03-10', investedAmount: toPaise(180000), currentValue: toPaise(214200), units: 2640.0, realisedReturns: 0, notes: 'Long term equity' },
      { id: 'inv_3', name: 'ICICI Fixed Deposit', type: 'fixed_deposit', purchaseDate: ym(-6, 1), maturityDate: ym(18, 1), tenureMonths: 24, interestRate: 7.1, investedAmount: toPaise(250000), currentValue: toPaise(258875), units: 1, realisedReturns: 0, notes: '7.1% p.a. 24-month FD' },
    ],
    loans: [
      {
        id: 'loan_1', name: 'Car Loan (HDFC Auto)', type: 'car', principal: toPaise(600000),
        outstanding: toPaise(385000), interestRate: 8.75, emi: toPaise(12400),
        startDate: '2024-04-01', nextDueDate: ym(0, 20), notes: '5-year tenure',
        repayments: []
      }
    ],
    budgets: [
      { id: 'bud_1', categoryId: 'cat_groceries', monthlyLimit: toPaise(10000), rollover: true },
      { id: 'bud_2', categoryId: 'cat_dining', monthlyLimit: toPaise(5000), rollover: false },
    ],
    recurring: [
      {
        id: 'rec_1', name: 'Nifty 50 Index Fund SIP', type: 'investment', amount: toPaise(20000),
        categoryId: 'cat_investment', sourceAccountId: 'acc_hdfc', linkedInvestmentId: 'inv_1',
        frequency: 'monthly', dayOfMonth: 15, nextDueDate: ym(0, 15), mode: 'confirm', active: true
      },
      {
        id: 'rec_2', name: 'Car Loan EMI', type: 'loan_repayment', amount: toPaise(12400),
        categoryId: 'cat_loan_principal', sourceAccountId: 'acc_hdfc', linkedLoanId: 'loan_1',
        frequency: 'monthly', dayOfMonth: 20, nextDueDate: ym(0, 20), mode: 'confirm', active: true
      },
    ],
    receivables: [
      {
        id: 'rcv_1',
        personName: 'Rohan Mehta',
        title: 'Group dinner (split with Rohan)',
        categoryId: 'cat_dining',
        sourceAccountId: 'acc_cc_regalia',
        sourceWasCreditCard: true,
        date: ym(0, 10),
        originalAmount: toPaise(2000),
        receivedAmount: 0,
        status: 'pending', // 'pending' | 'partial' | 'settled' | 'friendship_tax'
        receivedAccountId: '',
        settledDate: '',
        notes: 'Paid full ₹4,000 on HDFC Regalia CC',
      },
    ],
    goals: [
      { id: 'goal_1', name: 'Emergency Fund (6 Months)', targetAmount: toPaise(350000), currentSaved: toPaise(215000), targetDate: '2027-06-30', linkedAccountId: 'acc_sbi' },
    ],
    backups: [],
  };
};

/* ============================================================================
3. ACCOUNTING ENGINE & NATURAL LANGUAGE PARSER
   ============================================================================ */

function computeAccountBalances(accounts, transactions, upToDate = null) {
  const balances = {};
  const accMap = {};
  accounts.forEach((a) => {
    accMap[a.id] = a;
    balances[a.id] = a.openingBalance || 0;
  });

  const sorted = [...transactions]
    .filter((t) => !upToDate || t.date <= upToDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const tx of sorted) {
    const src = accMap[tx.sourceAccountId];
    const dst = accMap[tx.destAccountId];
    const amt = tx.amount || 0;
    const isSrcLiability = src?.type === 'credit_card';
    const isDstLiability = dst?.type === 'credit_card';

    switch (tx.type) {
      case 'income':
      case 'interest':
      case 'dividend':
        if (src) balances[src.id] += isSrcLiability ? -amt : amt;
        break;
      case 'expense':
      case 'investment':
      case 'loan_repayment':
        if (src) balances[src.id] += isSrcLiability ? amt : -amt;
        break;
      case 'refund':
        if (src) balances[src.id] += isSrcLiability ? -amt : amt;
        break;
      case 'transfer':
      case 'cc_payment':
        if (src) balances[src.id] += isSrcLiability ? amt : -amt;
        if (dst) balances[dst.id] += isDstLiability ? -amt : amt;
        break;
      case 'adjustment':
        if (src) balances[src.id] += (tx.direction === 'debit' ? -amt : amt);
        break;
      default:
        break;
    }
  }
  return balances;
}

/* Pending/partial receivables reduce net consumption expense for a month (or category) */
function computeNetExpense(transactions, receivables, monthKey = null, categoryId = null) {
  let grossExpense = 0;
  for (const tx of transactions) {
    if (monthKey && getMonthKey(tx.date) !== monthKey) continue;
    if (categoryId && tx.categoryId !== categoryId) continue;
    if (tx.type === 'expense') grossExpense += tx.amount || 0;
    else if (tx.type === 'refund') grossExpense -= tx.amount || 0;
  }

  let receivableOffset = 0;
  for (const r of (receivables || [])) {
    if (monthKey && getMonthKey(r.date) !== monthKey) continue;
    if (categoryId && r.categoryId !== categoryId) continue;
    if (r.status === 'friendship_tax') continue; // Absorbed back into personal expense
    const remaining = Math.max(0, (r.originalAmount || 0) - (r.receivedAmount || 0));
    receivableOffset += remaining;
  }

  return Math.max(0, grossExpense - receivableOffset);
}

function parseNaturalLanguage(input, accounts) {
  const text = input.trim();
  const lower = text.toLowerCase();
  const result = {
    raw: text,
    type: 'expense',
    amount: 0,
    date: todayISO(),
    categoryId: 'cat_dining',
    sourceAccountId: '',
    destAccountId: '',
    paymentMethod: 'UPI',
    description: text,
  };

  const amtMatch = text.match(/(?:₹|rs\.?|inr|\$)?\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (amtMatch) result.amount = toPaise(amtMatch[1]);

  if (lower.includes('yesterday')) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    result.date = d.toISOString().slice(0, 10);
  }

  if (/\b(transfer|transferred|moved|sent)\b/.test(lower) && lower.includes(' to ')) {
    result.type = 'transfer';
    result.categoryId = 'cat_transfer';
  } else if (/\b(invest|invested|sip|mutual fund|etf|stock|bond)\b/.test(lower)) {
    result.type = 'investment';
    result.categoryId = 'cat_investment';
  } else if (/\b(paid.*card|card bill|credit card payment|settled)\b/.test(lower)) {
    result.type = 'cc_payment';
    result.categoryId = 'cat_cc_payment';
  } else if (/\b(received|salary|earned|income|bonus|freelance|dividend)\b/.test(lower)) {
    result.type = 'income';
    result.categoryId = lower.includes('salary') ? 'cat_salary' : 'cat_freelance';
  }

  const matchedAccounts = accounts.filter((a) => {
    const tokens = a.name.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
    return tokens.some((tok) => lower.includes(tok));
  });
  if (matchedAccounts.length === 1) result.sourceAccountId = matchedAccounts[0].id;
  return result;
}

/* ============================================================================
4. GOOGLE DRIVE OAUTH & REST API CLIENT (USER-OWNED STORAGE)
   ============================================================================ */

const DRIVE_FILE_NAME = 'ledgerflow_data_v1.json';
const DRIVE_FOLDER_NAME = 'LedgerFlow';
const CLIENT_ID_STORAGE_KEY = 'ledgerflow_google_client_id_v1';
const DEFAULT_GOOGLE_CLIENT_ID = '543093966761-8rpetducpbhc20019psd3vo465e9tnke.apps.googleusercontent.com';

const googleDriveClient = {
  tokenClient: null,
  accessToken: '',
  tokenExpiresAt: 0,

  hasValidToken() {
    return Boolean(this.accessToken && Date.now() < this.tokenExpiresAt - 10000);
  },

  requestAccessToken({ clientId, storageMode, prompt = '' }) {
    return new Promise((resolve, reject) => {
      const gis = window.google?.accounts?.oauth2;
      if (!gis) {
        reject(new Error('Google Sign-In script did not load. Check your connection or ad-blocker.'));
        return;
      }
      const effectiveClientId = (clientId || DEFAULT_GOOGLE_CLIENT_ID || '').trim();
      const scope =
        storageMode === 'dedicatedFolder'
          ? 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email'
          : 'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email';

      this.tokenClient = gis.initTokenClient({
        client_id: effectiveClientId,
        scope,
        callback: (resp) => {
          if (!resp || resp.error) {
            reject(new Error(resp?.error_description || resp?.error || 'Google sign-in was cancelled.'));
            return;
          }
          this.accessToken = resp.access_token;
          this.tokenExpiresAt = Date.now() + (Number(resp.expires_in) || 3600) * 1000;
          resolve(this.accessToken);
        },
        error_callback: (err) => reject(new Error(err?.message || 'Could not start Google OAuth popup.')),
      });
      this.tokenClient.requestAccessToken({ prompt });
    });
  },

  async fetchUserEmail(accessToken) {
    const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return '';
    const profile = await res.json();
    return profile.email || '';
  },

  async apiFetch(url, options = {}) {
    if (!this.hasValidToken()) {
      const err = new Error('Google session expired. Please reconnect.');
      err.code = 'TOKEN_EXPIRED';
      throw err;
    }
    const res = await fetch(url, {
      ...options,
      headers: { Authorization: `Bearer ${this.accessToken}`, ...(options.headers || {}) },
    });
    if (res.status === 401 || res.status === 403) {
      this.accessToken = '';
      const err = new Error('Google Drive permission expired or was revoked.');
      err.code = 'AUTH_ERROR';
      throw err;
    }
    if (!res.ok) throw new Error(`Google Drive API error (${res.status})`);
    return res;
  },

  async ensureAppFolderId() {
    const q = encodeURIComponent(`name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
    const searchRes = await this.apiFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`);
    const searchJson = await searchRes.json();
    if (searchJson.files?.[0]?.id) return searchJson.files[0].id;
    const createRes = await this.apiFetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: DRIVE_FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' }),
    });
    const created = await createRes.json();
    return created.id;
  },

  async findDataFile(storageMode) {
    if (storageMode === 'appDataFolder') {
      const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and trashed=false`);
      const res = await this.apiFetch(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)`);
      const json = await res.json();
      return json.files?.[0] || null;
    }
    const folderId = await this.ensureAppFolderId();
    const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and '${folderId}' in parents and trashed=false`);
    const res = await this.apiFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)`);
    const json = await res.json();
    return json.files?.[0] || null;
  },

  async loadWorkspace(storageMode) {
    const file = await this.findDataFile(storageMode);
    if (!file) return null;
    const res = await this.apiFetch(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`);
    const text = await res.text();
    return { fileId: file.id, modifiedTime: file.modifiedTime, workspace: JSON.parse(text) };
  },

  async saveWorkspace(workspace, storageMode, existingFileId = null) {
    const cleanPayload = JSON.stringify({ ...workspace, lastModified: new Date().toISOString() }, null, 2);
    let fileId = existingFileId || (await this.findDataFile(storageMode))?.id || null;
    if (!fileId) {
      const metadata = {
        name: DRIVE_FILE_NAME,
        mimeType: 'application/json',
        ...(storageMode === 'appDataFolder' ? { parents: ['appDataFolder'] } : { parents: [await this.ensureAppFolderId()] }),
      };
      const createRes = await this.apiFetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(metadata),
      });
      fileId = (await createRes.json()).id;
    }
    const uploadRes = await this.apiFetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: cleanPayload,
    });
    const updated = await uploadRes.json();
    return { fileId: updated.id || fileId, modifiedTime: updated.modifiedTime || new Date().toISOString() };
  },

  disconnect() {
    const token = this.accessToken;
    this.accessToken = '';
    this.tokenExpiresAt = 0;
    if (token && window.google?.accounts?.oauth2?.revoke) window.google.accounts.oauth2.revoke(token, () => {});
  },
};

/* ============================================================================
5. MAIN APP COMPONENT
   ============================================================================ */
class ViewErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(err) {
    return { hasError: true, message: err?.message || 'Unexpected render error' };
  }
  componentDidCatch(err) {
    console.error('LedgerFlow render error:', err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 space-y-3">
          <div className="font-bold text-base">Something crashed in this view</div>
          <div className="text-xs opacity-80">{this.state.message}</div>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white"
          >
            Recover View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
export default function App() {
  const [data, setData] = useState(() => createDemoWorkspace());
  const [activeNav, setActiveNav] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [toast, setToast] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [privacyHide, setPrivacyHide] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [authBusy, setAuthBusy] = useState(false);

const DRIVE_META_KEY = 'ledgerflow_drive_meta_v1';
  const [driveConfig, setDriveConfig] = useState(() => {
    let saved = null;
    try {
      saved = JSON.parse(window.localStorage?.getItem(DRIVE_META_KEY) || 'null');
    } catch {
      saved = null;
    }
    return {
      clientId: (typeof window !== 'undefined' && window.localStorage?.getItem(CLIENT_ID_STORAGE_KEY)) || DEFAULT_GOOGLE_CLIENT_ID,
      storageMode: saved?.storageMode || 'appDataFolder',
      connected: false,
      userEmail: saved?.userEmail || '',
      fileId: saved?.fileId || null,
      lastSyncedAt: saved?.lastSyncedAt || null,
    };
  });

  useEffect(() => {
    try {
      if (driveConfig.userEmail || driveConfig.fileId || driveConfig.lastSyncedAt) {
        window.localStorage?.setItem(
          DRIVE_META_KEY,
          JSON.stringify({
            storageMode: driveConfig.storageMode,
            userEmail: driveConfig.userEmail,
            fileId: driveConfig.fileId,
            lastSyncedAt: driveConfig.lastSyncedAt,
          })
        );
      } else {
        window.localStorage?.removeItem(DRIVE_META_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [driveConfig.storageMode, driveConfig.userEmail, driveConfig.fileId, driveConfig.lastSyncedAt]);

  const theme = ACCENT_THEMES[data.preferences.accentColor] || ACCENT_THEMES.indigo;
  const isDark = data.preferences.theme === 'dark';
  const cur = data.preferences.currency || 'INR';

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast((prev) => (prev?.message === message ? null : prev)), 3500);
  }, []);

  const fmt = useCallback((paise, compact = false) => (privacyHide ? '••••••' : formatMoney(paise, cur, compact)), [cur, privacyHide]);

  const createBackupSnapshot = useCallback((label = 'Manual Backup') => {
    setData((prev) => {
      const snap = {
        id: uid('bkp'), label, createdAt: new Date().toISOString(),
        txCount: prev.transactions.length, payload: JSON.stringify({ ...prev, backups: [] }),
      };
      return { ...prev, backups: [snap, ...(prev.backups || [])].slice(0, 10) };
    });
  }, []);

  const connectGoogleDrive = useCallback(async (customPrefs = null) => {
    setAuthBusy(true);
    try {
      if (!navigator.onLine) throw new Error('You are offline. Reconnect before signing in.');
      const token = await googleDriveClient.requestAccessToken({
        clientId: driveConfig.clientId || DEFAULT_GOOGLE_CLIENT_ID,
        storageMode: driveConfig.storageMode,
        prompt: 'consent',
      });
      const email = await googleDriveClient.fetchUserEmail(token);
      const remote = await googleDriveClient.loadWorkspace(driveConfig.storageMode);

      if (remote?.workspace?.schemaVersion) {
        const hasSetup = Boolean(remote.workspace.preferences?.onboardingComplete || customPrefs);
        setData({
          ...remote.workspace,
          receivables: remote.workspace.receivables || [],
          isDemoMode: false,
          preferences: { ...remote.workspace.preferences, ...(customPrefs || {}), onboardingComplete: hasSetup, autoSync: true },
        });
        setDriveConfig((p) => ({ ...p, connected: true, userEmail: email, fileId: remote.fileId, lastSyncedAt: remote.modifiedTime || new Date().toISOString() }));
        notify(`Signed in as ${email || 'Google Account'} • Loaded Drive data`);
      } else {
        const freshWorkspace = createEmptyWorkspace({ ...(customPrefs || {}), onboardingComplete: Boolean(customPrefs), autoSync: true });
        const saved = await googleDriveClient.saveWorkspace(freshWorkspace, driveConfig.storageMode, null);
        setData(freshWorkspace);
        setDriveConfig((p) => ({ ...p, connected: true, userEmail: email, fileId: saved.fileId, lastSyncedAt: saved.modifiedTime }));
        notify(customPrefs ? `Signed in as ${email} • Workspace ready` : `Signed in as ${email} • Enter Name, Currency & FY`);
      }
      if (driveConfig.clientId) window.localStorage?.setItem(CLIENT_ID_STORAGE_KEY, driveConfig.clientId.trim());
    } catch (err) {
      notify(err.message || 'Google sign-in failed.', 'error');
    } finally {
      setAuthBusy(false);
    }
  }, [driveConfig.clientId, driveConfig.storageMode, notify]);
const triedSilentRef = useRef(false);
  useEffect(() => {
    if (!isOnline || driveConfig.connected || !driveConfig.userEmail || triedSilentRef.current) return;
    triedSilentRef.current = true;
    googleDriveClient
      .requestAccessToken({
        clientId: driveConfig.clientId || DEFAULT_GOOGLE_CLIENT_ID,
        storageMode: driveConfig.storageMode,
        prompt: '',
      })
      .then(async (token) => {
        const email = await googleDriveClient.fetchUserEmail(token);
        const remote = await googleDriveClient.loadWorkspace(driveConfig.storageMode);
        setDriveConfig((p) => ({
          ...p,
          connected: true,
          userEmail: email || p.userEmail,
          fileId: remote?.fileId || p.fileId,
          lastSyncedAt: remote?.modifiedTime || p.lastSyncedAt,
        }));
      })
      .catch(() => {
        // Silent refresh blocked or expired; user can tap Sign in with Google
      });
  }, [isOnline, driveConfig.connected, driveConfig.userEmail, driveConfig.clientId, driveConfig.storageMode]);
  const skipNextAutoSync = useRef(true);
  useEffect(() => {
    if (skipNextAutoSync.current) { skipNextAutoSync.current = false; return; }
    if (!driveConfig.connected || !data.preferences.autoSync || !isOnline || !googleDriveClient.hasValidToken()) return;
    const timer = setTimeout(async () => {
      try {
        const saved = await googleDriveClient.saveWorkspace({ ...data, isDemoMode: false }, driveConfig.storageMode, driveConfig.fileId || null);
        setDriveConfig((p) => ({ ...p, fileId: saved.fileId, lastSyncedAt: saved.modifiedTime }));
      } catch (err) {
        if (err.code === 'TOKEN_EXPIRED' || err.code === 'AUTH_ERROR') {
          setDriveConfig((p) => ({ ...p, connected: false }));
          notify('Google Drive session expired. Reconnect in Settings.', 'error');
        }
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [data, driveConfig.connected, driveConfig.storageMode, driveConfig.fileId, isOnline, notify]);

  const balances = useMemo(() => computeAccountBalances(data.accounts, data.transactions), [data.accounts, data.transactions]);

  const financials = useMemo(() => {
    let cash = 0, bank = 0, wallets = 0, ccOutstanding = 0;
    for (const acc of data.accounts) {
      if (acc.archived) continue;
      const b = balances[acc.id] || 0;
      if (acc.type === 'cash') cash += b;
      else if (acc.type === 'savings' || acc.type === 'current') bank += b;
      else if (acc.type === 'wallet') wallets += b;
      else if (acc.type === 'credit_card') ccOutstanding += Math.max(0, b);
    }
    const totalInvestments = data.investments.reduce((s, i) => s + (i.currentValue || 0), 0);
    const totalInvestedCost = data.investments.reduce((s, i) => s + (i.investedAmount || 0), 0);
    const totalLoans = data.loans.reduce((s, l) => s + (l.outstanding || 0), 0);
    const pendingReceivables = (data.receivables || [])
      .filter((r) => r.status === 'pending' || r.status === 'partial')
      .reduce((s, r) => s + Math.max(0, (r.originalAmount || 0) - (r.receivedAmount || 0)), 0);

    const availableMoney = cash + bank + wallets;
    const totalAssets = availableMoney + totalInvestments + pendingReceivables;
    const totalLiabilities = ccOutstanding + totalLoans;
    const netWorth = totalAssets - totalLiabilities;

    const currentMonth = getMonthKey(todayISO());
    let mIncome = 0, mInvestment = 0;
    for (const tx of data.transactions) {
      if (getMonthKey(tx.date) !== currentMonth) continue;
      if (tx.type === 'income' || tx.type === 'interest' || tx.type === 'dividend') mIncome += tx.amount;
      else if (tx.type === 'investment') mInvestment += tx.amount;
    }
    const mExpense = computeNetExpense(data.transactions, data.receivables, currentMonth);
    const mSavings = mIncome - mExpense;
    const mNetCashFlow = mIncome - mExpense - mInvestment;
    const savingsRate = mIncome > 0 ? Math.round((mSavings / mIncome) * 100) : 0;

    return {
      cash, bank, wallets, ccOutstanding, totalInvestments, totalInvestedCost, totalLoans,
      pendingReceivables, availableMoney, totalAssets, totalLiabilities, netWorth,
      mIncome, mExpense, mInvestment, mSavings, mNetCashFlow, savingsRate, currentMonth
    };
  }, [data.accounts, data.transactions, data.investments, data.loans, data.receivables, balances]);

  const saveTransaction = useCallback((tx, splitShares = []) => {
    setData((prev) => {
      const exists = prev.transactions.some((t) => t.id === tx.id);
      const savedTx = { ...tx, id: tx.id || uid('tx') };
      const updatedTx = exists
        ? prev.transactions.map((t) => (t.id === savedTx.id ? savedTx : t))
        : [savedTx, ...prev.transactions];

      const srcAcc = prev.accounts.find((a) => a.id === savedTx.sourceAccountId);
      const isCC = srcAcc?.type === 'credit_card';

      const createdReceivables = !exists && savedTx.type === 'expense' && splitShares.length > 0
        ? splitShares
            .filter((s) => s.personName.trim() && toPaise(s.amountStr) > 0)
            .map((s) => ({
              id: uid('rcv'),
              personName: s.personName.trim(),
              title: savedTx.description || savedTx.merchant || 'Shared Expense',
              categoryId: savedTx.categoryId,
              sourceAccountId: savedTx.sourceAccountId,
              sourceWasCreditCard: isCC,
              transactionId: savedTx.id,
              date: savedTx.date,
              originalAmount: toPaise(s.amountStr),
              receivedAmount: 0,
              status: 'pending',
              receivedAccountId: '',
              settledDate: '',
              notes: isCC ? 'Charged to credit card — settle full bill on card, receive share in cash/bank.' : '',
            }))
        : [];

      return {
        ...prev,
        lastModified: new Date().toISOString(),
        transactions: updatedTx,
        receivables: [...createdReceivables, ...(prev.receivables || [])],
      };
    });
    notify(splitShares.length > 0 ? 'Expense saved & split into receivables' : (tx.id ? 'Transaction updated' : 'Transaction recorded'));
  }, [notify]);

  const deleteTransaction = useCallback((txId) => {
    setConfirmDialog({
      title: 'Delete Transaction?',
      message: 'This removes the transaction and recalculates balances.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        setData((prev) => ({ ...prev, lastModified: new Date().toISOString(), transactions: prev.transactions.filter((t) => t.id !== txId) }));
        setConfirmDialog(null);
        notify('Transaction deleted', 'info');
      }
    });
  }, [notify]);

  const dueRecurringCount = useMemo(() => data.recurring.filter((r) => r.active && r.nextDueDate <= todayISO()).length, [data.recurring]);
  const pendingReceivablesCount = useMemo(
    () => (data.receivables || []).filter((r) => r.status === 'pending' || r.status === 'partial').length,
    [data.receivables]
  );

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'receivables', label: 'Receivables & Splits', icon: Users },
    { id: 'accounts', label: 'Accounts', icon: Landmark },
    { id: 'cards', label: 'Credit Cards', icon: CreditCard },
    { id: 'investments', label: 'Investments', icon: TrendingUp },
    { id: 'budgets', label: 'Budgets', icon: PiggyBank },
    { id: 'recurring', label: 'Recurring & SIP', icon: Repeat },
    { id: 'loans', label: 'Loans', icon: HandCoins },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'networth', label: 'Net Worth', icon: Wallet },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'settings', label: 'Settings & Sync', icon: Settings },
  ];

  if (!data.preferences.onboardingComplete) {
    return (
      <div className={isDark ? 'dark' : ''}>
        <FrontPageOnboarding
          theme={theme} isOnline={isOnline} authBusy={authBusy}
          driveConnected={driveConfig.connected} driveEmail={driveConfig.userEmail}
          initialName={data.preferences.displayName} initialCurrency={data.preferences.currency} initialFy={data.preferences.financialYear}
          onGoogleSignIn={(prefs) => connectGoogleDrive(prefs)}
          onStartFresh={(prefs) => setData((prev) => ({ ...createEmptyWorkspace({ ...prefs, onboardingComplete: true, autoSync: true }), categories: prev.categories || [...DEFAULT_CATEGORIES] }))}
          onLoadDemo={() => { setData(createDemoWorkspace()); notify('Demo workspace loaded'); }}
        />
      </div>
    );
  }

  return (
    <div className={`${isDark ? 'dark' : ''} min-h-screen w-full`}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
          <div className="p-5 flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${theme.primary}`}><Wallet className="w-5 h-5" /></div>
            <div>
              <h1 className="font-bold text-base leading-none">LedgerFlow</h1>
              <span className="text-[11px] text-slate-500">Personal Finance</span>
            </div>
          </div>
          <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              const badge = item.id === 'recurring' ? dueRecurringCount : item.id === 'receivables' ? pendingReceivablesCount : 0;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${active ? `${theme.soft} font-semibold` : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {badge > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 text-[10px] rounded-full bg-amber-500 text-white font-bold">{badge}</span>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className={`px-3 py-2 rounded-xl text-xs flex items-center gap-2 ${!isOnline ? 'bg-rose-50 text-rose-700' : driveConfig.connected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {!isOnline ? <WifiOff className="w-3.5 h-3.5" /> : driveConfig.connected ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              <span className="truncate font-medium">{!isOnline ? 'Offline — Not Syncing' : driveConfig.connected ? driveConfig.userEmail : 'Sandbox Mode'}</span>
            </div>
            <div className="flex items-center justify-between px-2">
              <span className="text-xs text-slate-500 truncate">{data.preferences.displayName || 'User'}</span>
              <div className="flex gap-1">
                <button onClick={() => setPrivacyHide(!privacyHide)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
                  {privacyHide ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button onClick={() => setData((p) => ({ ...p, preferences: { ...p.preferences, theme: isDark ? 'light' : 'dark' } }))} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative w-72 bg-white dark:bg-slate-900 h-full p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.id} onClick={() => { setActiveNav(item.id); setMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium ${activeNav === item.id ? theme.soft : ''}`}>
                    <Icon className="w-4 h-4" />{item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          {!isOnline && (
            <div className="bg-rose-600 text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>You are offline — changes won&apos;t get saved to Google Drive until reconnected.</span>
            </div>
          )}

          <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 -ml-2 rounded-lg"><Menu className="w-5 h-5" /></button>
              <h2 className="text-lg font-bold truncate">{navItems.find((n) => n.id === activeNav)?.label}</h2>
            </div>
            <div className="flex items-center gap-2">
              {!driveConfig.connected && (
                <button type="button" disabled={authBusy} onClick={() => connectGoogleDrive()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700">
                  <Cloud className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              )}
              <button onClick={() => { setEditingTx(null); setShowQuickAdd(true); }} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold ${theme.primary}`}>
                <Plus className="w-4 h-4" /> Quick Add
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
            <ViewErrorBoundary>
              {activeNav === 'dashboard' && <DashboardView data={data} financials={financials} fmt={fmt} theme={theme} cur={cur} onNavigate={setActiveNav} />}
              {activeNav === 'transactions' && <TransactionsView data={data} fmt={fmt} theme={theme} onAdd={() => { setEditingTx(null); setShowQuickAdd(true); }} onEdit={(tx) => { setEditingTx(tx); setShowQuickAdd(true); }} onDelete={deleteTransaction} onDuplicate={(tx) => saveTransaction({ ...tx, id: uid('tx'), date: todayISO(), description: `${tx.description} (Copy)` })} />}
              {activeNav === 'receivables' && <ReceivablesView data={data} setData={setData} balances={balances} fmt={fmt} theme={theme} onSaveTx={saveTransaction} onConfirm={setConfirmDialog} notify={notify} />}
              {activeNav === 'accounts' && <AccountsView data={data} setData={setData} balances={balances} fmt={fmt} theme={theme} onSaveTx={saveTransaction} onConfirm={setConfirmDialog} notify={notify} />}
              {activeNav === 'cards' && <CreditCardsView data={data} setData={setData} balances={balances} fmt={fmt} theme={theme} onSaveTx={saveTransaction} onConfirm={setConfirmDialog} notify={notify} />}
              {activeNav === 'investments' && <InvestmentsView data={data} setData={setData} balances={balances} fmt={fmt} theme={theme} cur={cur} onConfirm={setConfirmDialog} notify={notify} />}
              {activeNav === 'budgets' && <BudgetsView data={data} setData={setData} financials={financials} fmt={fmt} theme={theme} notify={notify} />}
              {activeNav === 'recurring' && <RecurringView data={data} setData={setData} fmt={fmt} theme={theme} onSaveTx={saveTransaction} notify={notify} />}
              {activeNav === 'loans' && <LoansView data={data} setData={setData} fmt={fmt} theme={theme} onSaveTx={saveTransaction} onConfirm={setConfirmDialog} notify={notify} />}
              {activeNav === 'reports' && <ReportsView data={data} financials={financials} fmt={fmt} />}
              {activeNav === 'networth' && <NetWorthView financials={financials} fmt={fmt} />}
              {activeNav === 'goals' && <GoalsView data={data} setData={setData} fmt={fmt} theme={theme} notify={notify} />}
              {activeNav === 'settings' && (
                <SettingsView
                  data={data} setData={setData} theme={theme} notify={notify}
                  isOnline={isOnline} authBusy={authBusy} driveConfig={driveConfig} setDriveConfig={setDriveConfig}
                  onConnectDrive={() => connectGoogleDrive()} onCreateBackup={createBackupSnapshot}
                  onLoadDemo={() => { setData(createDemoWorkspace()); notify('Demo workspace loaded'); }}
                  onStartFresh={() => setConfirmDialog({
                    title: 'Reset to Opening Screen?', message: 'This opens the front-page setup screen.', confirmLabel: 'Reset',
                    onConfirm: () => { setData((p) => ({ ...p, preferences: { ...p.preferences, onboardingComplete: false } })); setConfirmDialog(null); }
                  })}
                />
              )}
            </ViewErrorBoundary>
          </main>
        </div>

        {/* Mobile Bottom Nav */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around">
          {[
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'transactions', label: 'Ledger', icon: ArrowLeftRight },
            { id: 'quickadd', label: 'Add', icon: Plus, isFab: true },
            { id: 'receivables', label: 'Splits', icon: Users },
            { id: 'reports', label: 'Reports', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            if (item.isFab) {
              return (
                <button key={item.id} onClick={() => { setEditingTx(null); setShowQuickAdd(true); }} className={`-mt-6 w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${theme.primary}`}>
                  <Plus className="w-6 h-6" />
                </button>
              );
            }
            return (
              <button key={item.id} onClick={() => setActiveNav(item.id)} className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${activeNav === item.id ? theme.text : 'text-slate-500'}`}>
                <Icon className="w-5 h-5" />{item.label}
              </button>
            );
          })}
        </nav>

        {/* Desktop Floating Quick Add */}
        <button onClick={() => { setEditingTx(null); setShowQuickAdd(true); }} className={`hidden lg:flex fixed bottom-6 right-6 z-40 items-center gap-2 px-5 py-3.5 rounded-2xl shadow-xl font-semibold text-sm ${theme.primary}`}>
          <Plus className="w-5 h-5" /> Quick Add
        </button>

        {showQuickAdd && (
          <QuickAddModal data={data} editingTx={editingTx} theme={theme} cur={cur} onClose={() => { setShowQuickAdd(false); setEditingTx(null); }} onSave={(tx, splits) => { saveTransaction(tx, splits); setShowQuickAdd(false); setEditingTx(null); }} />
        )}

        {confirmDialog && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div><h3 className="font-bold text-base">{confirmDialog.title}</h3><p className="text-sm text-slate-500 mt-1">{confirmDialog.message}</p></div>
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setConfirmDialog(null)} className="px-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-800">Cancel</button>
                <button onClick={confirmDialog.onConfirm} className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white">{confirmDialog.confirmLabel || 'Confirm'}</button>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className="fixed top-20 right-4 z-[70]">
            <div className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white ${toast.type === 'error' ? 'bg-rose-600' : toast.type === 'info' ? 'bg-slate-800' : 'bg-emerald-600'}`}>
              <CheckCircle2 className="w-4 h-4" />{toast.message}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
6. SHARED UI & DASHBOARD
   ============================================================================ */

function Card({ children, className = '' }) {
  return <div className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm ${className}`}>{children}</div>;
}

function StatCard({ label, value, sub, icon: Icon, tone = 'default' }) {
  const toneClass = tone === 'positive' ? 'text-emerald-600' : tone === 'negative' ? 'text-rose-600' : tone === 'accent' ? 'text-indigo-600' : '';
  return (
    <Card className="p-4 sm:p-5 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {Icon && <Icon className="w-4 h-4 text-slate-400" />}
      </div>
      <div className={`text-xl sm:text-2xl font-bold tracking-tight ${toneClass}`}>{value}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </Card>
  );
}

function DashboardView({ data, financials, fmt, theme, cur, onNavigate }) {
  const catChartData = useMemo(() => {
    const map = {};
    for (const tx of data.transactions) {
      if (getMonthKey(tx.date) !== financials.currentMonth) continue;
      if (tx.type !== 'expense' && tx.type !== 'refund') continue;
      map[tx.categoryId] = (map[tx.categoryId] || 0) + (tx.type === 'refund' ? -tx.amount : tx.amount);
    }
    return Object.entries(map).filter(([, v]) => v > 0).map(([catId, v]) => {
      const c = data.categories.find((x) => x.id === catId);
      return { name: c?.name || 'Other', value: fromPaise(v), color: c?.color || '#64748b' };
    }).sort((a, b) => b.value - a.value);
  }, [data.transactions, data.categories, financials.currentMonth]);

  const monthlyData = useMemo(() => {
    const months = {};
    for (const tx of data.transactions) {
      const m = getMonthKey(tx.date);
      if (!months[m]) months[m] = { month: m, Income: 0, Expenses: 0, Investments: 0 };
      if (tx.type === 'income' || tx.type === 'interest' || tx.type === 'dividend') months[m].Income += tx.amount;
      else if (tx.type === 'expense') months[m].Expenses += tx.amount;
      else if (tx.type === 'refund') months[m].Expenses -= tx.amount;
      else if (tx.type === 'investment') months[m].Investments += tx.amount;
    }
    return Object.values(months).sort((a, b) => a.month.localeCompare(b.month)).map((m) => ({
      month: new Date(m.month + '-01T00:00:00').toLocaleString('en-IN', { month: 'short', year: '2-digit' }),
      Income: fromPaise(m.Income), Expenses: fromPaise(Math.max(0, m.Expenses)), Investments: fromPaise(m.Investments),
    }));
  }, [data.transactions]);

  const dueNowItems = useMemo(() => data.recurring.filter((r) => r.active && r.nextDueDate <= todayISO()), [data.recurring]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Net Worth" value={fmt(financials.netWorth)} sub="Assets minus Liabilities" icon={Wallet} tone={financials.netWorth >= 0 ? 'default' : 'negative'} />
        <StatCard label="Available Money" value={fmt(financials.availableMoney)} sub={`Cash ${fmt(financials.cash, true)} • Bank ${fmt(financials.bank, true)}`} icon={Landmark} />
        <StatCard label="Credit Card Due" value={fmt(financials.ccOutstanding)} sub="Current liability" icon={CreditCard} tone={financials.ccOutstanding > 0 ? 'negative' : 'positive'} />
        <StatCard label="Pending Splits" value={fmt(financials.pendingReceivables)} sub="Receivable from friends" icon={Users} tone="accent" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          <div className="flex justify-between mb-3"><h3 className="font-bold text-sm">Income vs Expenses & Investments</h3><button onClick={() => onNavigate('reports')} className={`text-xs font-semibold ${theme.text}`}>Reports →</button></div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} width={55} />
                <RechartsTooltip formatter={(v) => formatMoney(toPaise(v), cur)} />
                <Legend />
                <Bar dataKey="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Expenses" fill="#e11d48" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Investments" fill={theme.hex} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="font-bold text-sm mb-3">Spending by Category</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={catChartData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72}>
                  {catChartData.map((c, i) => <Cell key={c.name} fill={c.color || CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <RechartsTooltip formatter={(v) => formatMoney(toPaise(v), cur)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {dueNowItems.length > 0 && (
            <button onClick={() => onNavigate('recurring')} className="mt-2 w-full py-2 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-xs font-semibold">
              {dueNowItems.length} SIP/EMI due for approval →
            </button>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ============================================================================
7. TRANSACTIONS & QUICK ADD MODAL (WITH N-WAY COST SPLITTING)
   ============================================================================ */

function TransactionsView({ data, fmt, theme, onAdd, onEdit, onDelete, onDuplicate }) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => data.transactions.filter((t) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (t.description || '').toLowerCase().includes(q) || (t.merchant || '').toLowerCase().includes(q);
  }).sort((a, b) => b.date.localeCompare(a.date)), [data.transactions, search]);

  const exportCSV = () => {
    const header = ['Date', 'Type', 'Amount', 'Category', 'Account', 'Description'];
    const rows = filtered.map((t) => [
      t.date, t.type, fromPaise(t.amount).toFixed(2),
      data.categories.find((c) => c.id === t.categoryId)?.name || '',
      data.accounts.find((a) => a.id === t.sourceAccountId)?.name || '',
      `"${(t.description || '').replace(/"/g, '""')}"`,
    ].join(','));
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `ledgerflow_tx_${todayISO()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 flex gap-2 justify-between">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search transactions..." className="flex-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <button onClick={exportCSV} className="px-3 py-2 rounded-xl border text-xs font-medium"><Download className="w-3.5 h-3.5 inline mr-1" />CSV</button>
        <button onClick={onAdd} className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>Add</button>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
            <tr><th className="py-3 px-4">Date</th><th className="py-3 px-4">Description</th><th className="py-3 px-4">Account</th><th className="py-3 px-4 text-right">Amount</th><th className="py-3 px-4 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((tx) => (
              <tr key={tx.id}>
                <td className="py-3 px-4 text-xs text-slate-500">{formatDate(tx.date, data.preferences.dateFormat)}</td>
                <td className="py-3 px-4 font-medium">{tx.description || tx.merchant || tx.type}</td>
                <td className="py-3 px-4 text-xs">{data.accounts.find((a) => a.id === tx.sourceAccountId)?.name || '-'}</td>
                <td className="py-3 px-4 text-right font-bold">{fmt(tx.amount)}</td>
                <td className="py-3 px-4 text-right space-x-1">
                  <button onClick={() => onDuplicate(tx)} className="p-1.5 text-slate-500"><Copy className="w-3.5 h-3.5 inline" /></button>
                  <button onClick={() => onEdit(tx)} className="p-1.5 text-slate-500"><Edit3 className="w-3.5 h-3.5 inline" /></button>
                  <button onClick={() => onDelete(tx.id)} className="p-1.5 text-rose-500"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function QuickAddModal({ data, editingTx, theme, cur, onClose, onSave }) {
  const [nl, setNl] = useState('');
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitPeopleCount, setSplitPeopleCount] = useState(2);
  const [splitRows, setSplitRows] = useState([{ personName: '', amountStr: '' }]);
  const [splitPeopleDraft, setSplitPeopleDraft] = useState(null);
  const [form, setForm] = useState(() => editingTx ? { ...editingTx, amountStr: String(fromPaise(editingTx.amount)) } : {
    type: 'expense', amountStr: '', date: todayISO(), categoryId: 'cat_groceries',
    sourceAccountId: data.preferences.defaultAccountId || data.accounts[0]?.id || '',
    destAccountId: '', paymentMethod: 'UPI', merchant: '', description: '', notes: '',
  });
  const buildEqualSplits = (totalPaise, count, prevRows = []) => {
  const safeCount = Math.max(2, Math.min(50, Number(count) || 2));
  const baseShare = Math.floor(totalPaise / safeCount);
  const remainder = totalPaise - baseShare * safeCount;

  return Array.from({ length: safeCount }, (_, idx) => ({
    personName: prevRows[idx]?.personName || `Person ${idx + 1}`,
    amountStr: fromPaise(baseShare + (idx === 0 ? remainder : 0)),
  }));
};

const handlePeopleCountChange = (raw) => {
  setSplitPeopleDraft(raw);
  const parsed = Number(raw);
  if (raw !== '' && Number.isFinite(parsed) && parsed >= 2) {
    const clamped = Math.min(50, Math.floor(parsed));
    setSplitPeopleCount(clamped);
    setSplitRows((prev) => buildEqualSplits(toPaise(form.amountStr), clamped, prev));
  }
};

const commitPeopleCountDraft = () => {
  const parsed = Math.max(2, Math.min(50, Math.floor(Number(splitPeopleDraft) || splitPeopleCount || 2)));
  setSplitPeopleDraft(null);
  setSplitPeopleCount(parsed);
  setSplitRows((prev) => buildEqualSplits(toPaise(form.amountStr), parsed, prev));
};

  const syncSplitCount = (n) => {
    const count = Math.max(2, Math.min(20, Number(n) || 2));
    setSplitPeopleCount(count);
    const othersCount = count - 1;
    const totalPaise = toPaise(form.amountStr);
    const perPerson = totalPaise > 0 ? (fromPaise(totalPaise) / count).toFixed(2) : '';
    setSplitRows((prev) => Array.from({ length: othersCount }, (_, idx) => ({
      personName: prev[idx]?.personName || '',
      amountStr: prev[idx]?.amountStr || perPerson,
    })));
  };

const applyEqualSplit = () => {
  const count = Math.max(2, Math.min(50, Number(splitPeopleDraft ?? splitPeopleCount) || splits.length || 2));
  setSplitPeopleDraft(null);
  setSplitPeopleCount(count);
  setSplits((prev) => buildEqualSplits(toPaise(amountStr), count, prev));
};

  const isCreditCardSelected = data.accounts.find((a) => a.id === form.sourceAccountId)?.type === 'credit_card';

  const handleSubmit = (e) => {
    e.preventDefault();
    const paise = toPaise(form.amountStr);
    if (paise <= 0 || !form.sourceAccountId) return;
    const finalForm = {
      ...form,
      id: editingTx?.id || uid('tx'),
      amount: paise,
      paymentMethod: isCreditCardSelected ? 'Credit Card' : form.paymentMethod,
      tags: editingTx?.tags || (splitEnabled ? ['Split'] : []),
    };
    onSave(finalForm, !editingTx && form.type === 'expense' && splitEnabled ? splitRows : []);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-lg">{editingTx ? 'Edit Transaction' : 'Quick Add'}</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>

        {!editingTx && (
          <div className="flex gap-2">
            <input value={nl} onChange={(e) => setNl(e.target.value)} placeholder='e.g. "Spent 450 on dinner"' className="flex-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
            <button type="button" onClick={() => {
              const p = parseNaturalLanguage(nl, data.accounts);
              setForm((prev) => ({ ...prev, type: p.type, amountStr: p.amount ? String(fromPaise(p.amount)) : prev.amountStr, date: p.date, categoryId: p.categoryId, sourceAccountId: p.sourceAccountId || prev.sourceAccountId, description: p.description }));
            }} className={`px-3 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}><Sparkles className="w-3.5 h-3.5" /></button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="expense">Expense</option><option value="income">Income</option><option value="transfer">Transfer</option>
              <option value="investment">Investment</option><option value="cc_payment">CC Bill</option><option value="refund">Refund</option>
            </select>
            <input type="date" required value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input type="number" step="0.01" required value={form.amountStr} onChange={(e) => setForm((p) => ({ ...p, amountStr: e.target.value }))} placeholder={`Total Amount (${CURRENCIES[cur]?.symbol || cur})`} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold" />
            <select required value={form.sourceAccountId} onChange={(e) => setForm((p) => ({ ...p, sourceAccountId: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">Select Account...</option>
              {data.accounts.filter((a) => !a.archived).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>

          {(form.type === 'transfer' || form.type === 'cc_payment') ? (
            <select required value={form.destAccountId} onChange={(e) => setForm((p) => ({ ...p, destAccountId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">Destination Account...</option>
              {data.accounts.filter((a) => !a.archived && a.id !== form.sourceAccountId).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          ) : (
            <select value={form.categoryId} onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}

          <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Description / Merchant" className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />

          {!editingTx && form.type === 'expense' && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={splitEnabled} onChange={(e) => {
                    const checked = e.target.checked;
                    setSplitEnabled(checked);
                    if (checked) syncSplitCount(splitPeopleCount);
                  }} />
                  <Users className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Split cost & track receivables</span>
                </label>
                {splitEnabled && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-slate-500">People:</span>
                    <input type="number" min="2" max="50" value={splitPeopleDraft ?? splitPeopleCount} onChange={(e) => handlePeopleCountChange(e.target.value)} onBlur={commitPeopleCountDraft} className="w-16 px-2 py-1 rounded-lg border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                    <button type="button" onClick={applyEqualSplit} className="px-2 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold">Equal</button>
                  </div>
                )}
              </div>

              {splitEnabled && (
                <>
                  {isCreditCardSelected && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">
                      Credit Card selected: full bill stays on the card; friends&apos; shares will be receivable in Cash/Bank/UPI.
                    </p>
                  )}
                  <div className="space-y-2">
                    {splitRows.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-2 gap-2">
                        <input
                          required
                          value={row.personName}
                          onChange={(e) => setSplitRows((prev) => prev.map((r, i) => i === idx ? { ...r, personName: e.target.value } : r))}
                          placeholder={`Person ${idx + 1} name`}
                          className="px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={row.amountStr}
                          onChange={(e) => setSplitRows((prev) => prev.map((r, i) => i === idx ? { ...r, amountStr: e.target.value } : r))}
                          placeholder="Receivable share"
                          className="px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-800">Cancel</button>
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
8. RECEIVABLES & SPLITS (RECEIVE IN CASH/BANK + QUIRKY "FRIENDSHIP TAX")
   ============================================================================ */

function ReceivablesView({ data, setData, balances, fmt, theme, onSaveTx, onConfirm, notify }) {
  const receivables = data.receivables || [];
  const assetAccounts = data.accounts.filter((a) => !a.archived && a.type !== 'credit_card' && a.type !== 'fixed_deposit');
  const [selectedRcv, setSelectedRcv] = useState(null);
  const [receiveAmountStr, setReceiveAmountStr] = useState('');
  const [receiveAccountId, setReceiveAccountId] = useState(data.preferences.defaultAccountId || assetAccounts[0]?.id || '');

  const openSettleModal = (rcv) => {
    const remaining = Math.max(0, (rcv.originalAmount || 0) - (rcv.receivedAmount || 0));
    setSelectedRcv(rcv);
    setReceiveAmountStr(String(fromPaise(remaining)));
    setReceiveAccountId(data.preferences.defaultAccountId || assetAccounts[0]?.id || '');
  };

const handleRecordReceived = (e) => {
    e.preventDefault();
    if (!selectedRcv) return;

    const fallbackAccountId = assetAccounts[0]?.id || '';
    const targetAccountId = receiveAccountId || fallbackAccountId;
    if (!targetAccountId) {
      notify('Add a Cash, Savings, or Wallet account first to receive splits.', 'error');
      return;
    }

    const remainingBefore = Math.max(0, (selectedRcv.originalAmount || 0) - (selectedRcv.receivedAmount || 0));
    const parsedPaise = toPaise(receiveAmountStr);
    const recPaise = Math.min(remainingBefore, Math.max(0, Number.isFinite(parsedPaise) ? parsedPaise : 0));
    if (recPaise <= 0) {
      notify('Enter a valid amount greater than 0.', 'error');
      return;
    }

    const shortfall = Math.max(0, remainingBefore - recPaise);
    const nextStatus = shortfall > 0 ? 'friendship_tax' : 'settled';

    onSaveTx({
      id: uid('tx'),
      date: todayISO(),
      type: 'refund',
      amount: recPaise,
      categoryId: selectedRcv.categoryId || 'cat_dining',
      sourceAccountId: targetAccountId,
      paymentMethod: 'UPI / Cash',
      merchant: selectedRcv.personName,
      description: `Split received from ${selectedRcv.personName} (${selectedRcv.title})`,
      tags: ['Split-Settled'],
    });

    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      receivables: (prev.receivables || []).map((r) =>
        r.id === selectedRcv.id
          ? {
              ...r,
              receivedAmount: (r.receivedAmount || 0) + recPaise,
              status: nextStatus,
              receivedAccountId: targetAccountId,
              settledDate: todayISO(),
            }
          : r
      ),
    }));

    setSelectedRcv(null);
    setReceiveAmountStr('');
    notify(
      shortfall > 0
        ? `Credited ${fmt(recPaise)}; remaining ${fmt(shortfall)} marked as Friendship Tax`
        : `Recorded ${fmt(recPaise)} received from ${selectedRcv.personName}`
    );
  };
const markFriendshipTax = (rcv) => {
    const remaining = Math.max(0, (rcv.originalAmount || 0) - (rcv.receivedAmount || 0));
    onConfirm({
      title: `Write off as Friendship Tax?`,
      message: `Marks ${rcv.personName}'s remaining share (${fmt(remaining)}) as a Friendship Tax — it stays in your personal expense report and won't be credited to any account.`,
      confirmLabel: 'Mark Friendship Tax',
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          lastModified: new Date().toISOString(),
          receivables: (prev.receivables || []).map((item) =>
            item.id === rcv.id
              ? { ...item, status: 'friendship_tax', settledDate: todayISO() }
              : item
          ),
        }));
        onConfirm(null);
        notify(`Marked ${rcv.personName}'s share as Friendship Tax`, 'info');
      },
    });
  };
  const pendingTotal = receivables
    .filter((r) => r.status === 'pending' || r.status === 'partial')
    .reduce((s, r) => s + Math.max(0, (r.originalAmount || 0) - (r.receivedAmount || 0)), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Pending Receivables" value={fmt(pendingTotal)} sub="Already excluded from net expense" icon={Users} tone="accent" />
        <StatCard label="Settled Splits" value={String(receivables.filter((r) => r.status === 'settled').length)} tone="positive" />
        <StatCard label="Friendship Tax (Absorbed)" value={String(receivables.filter((r) => r.status === 'friendship_tax').length)} sub="Kept in your personal expense" tone="negative" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {receivables.length === 0 ? (
          <Card className="p-8 text-center text-slate-400 col-span-full">No split receivables yet. Enable &quot;Split cost &amp; track receivables&quot; in Quick Add.</Card>
        ) : receivables.map((rcv) => {
          const remaining = Math.max(0, (rcv.originalAmount || 0) - (rcv.receivedAmount || 0));
          const isOpen = rcv.status === 'pending' || rcv.status === 'partial';
          return (
            <Card key={rcv.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-500">{rcv.personName}</span>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                    rcv.status === 'settled' ? 'bg-emerald-100 text-emerald-700'
                      : rcv.status === 'friendship_tax' ? 'bg-amber-100 text-amber-800'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}>
                    {rcv.status === 'friendship_tax' ? 'Friendship Tax' : rcv.status.toUpperCase()}
                  </span>
                </div>
                <h4 className="font-bold text-base">{rcv.title}</h4>
                <p className="text-xs text-slate-500">
                  Date: {formatDate(rcv.date, data.preferences.dateFormat)}
                  {rcv.sourceWasCreditCard ? ' • Paid via Credit Card (settle in Cash/Bank)' : ''}
                </p>
              </div>

              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-[11px] text-slate-400">Remaining</div>
                  <div className="text-xl font-bold">{fmt(remaining)}</div>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <div>Share: {fmt(rcv.originalAmount)}</div>
                  <div>Received: {fmt(rcv.receivedAmount || 0)}</div>
                </div>
              </div>

              {isOpen && (
                <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button onClick={() => openSettleModal(rcv)} className={`flex-1 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>
                    <Check className="w-3.5 h-3.5 inline mr-1" /> Mark Received
                  </button>
                  <button onClick={() => markFriendshipTax(rcv)} className="px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                    Friendship Tax
                  </button>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {selectedRcv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold">Receive from {selectedRcv.personName}</h3>
              <button onClick={() => setSelectedRcv(null)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleRecordReceived} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-500">Received In Account (Cash / Bank / UPI)</label>
                <select required value={receiveAccountId} onChange={(e) => setReceiveAccountId(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  {assetAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({fmt(balances[a.id] || 0, true)})</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500">Amount Received (Editable)</label>
                <input type="number" step="0.01" required value={receiveAmountStr} onChange={(e) => setReceiveAmountStr(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSelectedRcv(null)} className="px-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-800">Cancel</button>
                <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Credit Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
9. ACCOUNTS, CREDIT CARDS & INVESTMENTS (FIXED JSX CLOSING TAGS + SIP LINKING)
   ============================================================================ */

function AccountsView({ data, setData, balances, fmt, theme, onSaveTx, onConfirm, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingAcc, setEditingAcc] = useState(null);
  const [reconcileAcc, setReconcileAcc] = useState(null);
  const [actualStr, setActualStr] = useState('');
  const [form, setForm] = useState({ name: '', type: 'savings', institution: '', openingBalance: '', notes: '' });

  const visibleAccounts = data.accounts.filter((a) => !a.archived && a.type !== 'fixed_deposit' && a.type !== 'credit_card');

  const openEdit = (acc) => {
    setEditingAcc(acc);
    setForm({ name: acc.name, type: acc.type, institution: acc.institution || '', openingBalance: String(fromPaise(acc.openingBalance || 0)), notes: acc.notes || '' });
    setShowAdd(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingAcc) {
      setData((prev) => ({ ...prev, lastModified: new Date().toISOString(), accounts: prev.accounts.map((a) => a.id === editingAcc.id ? { ...a, name: form.name.trim(), type: form.type, institution: form.institution.trim(), openingBalance: toPaise(form.openingBalance), notes: form.notes.trim() } : a) }));
      notify('Account updated');
    } else {
      setData((prev) => ({ ...prev, lastModified: new Date().toISOString(), accounts: [...prev.accounts, { id: uid('acc'), name: form.name.trim(), type: form.type, institution: form.institution.trim(), openingBalance: toPaise(form.openingBalance), openingDate: todayISO(), currency: prev.preferences.currency, notes: form.notes.trim(), archived: false }] }));
      notify('Account added');
    }
    setEditingAcc(null); setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-2">
        <p className="text-sm text-slate-500">Fixed Deposits live in Investments; Credit Cards live in Credit Cards.</p>
        <button onClick={() => { setEditingAcc(null); setForm({ name: '', type: 'savings', institution: '', openingBalance: '', notes: '' }); setShowAdd((s) => !s); }} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>
          <Plus className="w-4 h-4" /> Add Account
        </button>
      </div>
      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Account Name" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="savings">Savings</option><option value="current">Current</option><option value="cash">Cash</option><option value="wallet">Wallet</option>
            </select>
            <input value={form.institution} onChange={(e) => setForm((p) => ({ ...p, institution: e.target.value }))} placeholder="Bank / Institution" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" value={form.openingBalance} onChange={(e) => setForm((p) => ({ ...p, openingBalance: e.target.value }))} placeholder="Opening Balance" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>{editingAcc ? 'Update' : 'Create'}</button>
          </form>
        </Card>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleAccounts.map((acc) => (
          <Card key={acc.id} className="p-5 space-y-3">
            <div className="flex justify-between items-start">
              <div><span className="text-[11px] uppercase font-semibold text-slate-400">{acc.type}</span><h4 className="font-bold text-base">{acc.name}</h4><p className="text-xs text-slate-500">{acc.institution || 'Manual Account'}</p></div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(acc)} className="p-1.5 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => onConfirm({ title: `Delete ${acc.name}?`, message: 'Remove this account?', confirmLabel: 'Delete', onConfirm: () => { setData((p) => ({ ...p, accounts: p.accounts.filter((a) => a.id !== acc.id) })); onConfirm(null); } })} className="p-1.5 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            <div className="text-2xl font-bold">{fmt(balances[acc.id] || 0)}</div>
            <button onClick={() => { setReconcileAcc(acc); setActualStr(String(fromPaise(balances[acc.id] || 0))); }} className="w-full py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800">
              <Scale className="w-3.5 h-3.5 inline mr-1" /> Reconcile
            </button>
          </Card>
        ))}
      </div>
      {reconcileAcc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold">Reconcile: {reconcileAcc.name}</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const diff = toPaise(actualStr) - (balances[reconcileAcc.id] || 0);
              if (diff !== 0) onSaveTx({ id: uid('tx'), date: todayISO(), type: 'adjustment', amount: Math.abs(diff), direction: diff > 0 ? 'credit' : 'debit', categoryId: 'cat_adjustment', sourceAccountId: reconcileAcc.id, paymentMethod: 'Adjustment', description: 'Reconciliation adjustment' });
              setReconcileAcc(null);
            }} className="space-y-3">
              <input type="number" step="0.01" required value={actualStr} onChange={(e) => setActualStr(e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setReconcileAcc(null)} className="px-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-800">Cancel</button><button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Apply</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function CreditCardsView({ data, setData, balances, fmt, theme, onSaveTx, onConfirm, notify }) {
  const cards = data.accounts.filter((a) => a.type === 'credit_card' && !a.archived);
  const bankAccounts = data.accounts.filter((a) => (a.type === 'savings' || a.type === 'current') && !a.archived);
  const [showForm, setShowForm] = useState(false);
  const [editingCard, setEditingCard] = useState(null);
  const [cardForm, setCardForm] = useState({ name: '', institution: '', creditLimitStr: '', usedCreditStr: '', cycleStartDay: 21, cycleEndDay: 20, dueDateDay: 10 });
  const [payCard, setPayCard] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [fromBankId, setFromBankId] = useState(bankAccounts[0]?.id || '');

  const openEdit = (card) => {
    setEditingCard(card);
    setCardForm({ name: card.name, institution: card.institution || '', creditLimitStr: String(fromPaise(card.creditLimit || 0)), usedCreditStr: String(fromPaise(card.openingBalance || 0)), cycleStartDay: card.cycleStartDay || 21, cycleEndDay: card.cycleEndDay || 20, dueDateDay: card.dueDateDay || 10 });
    setShowForm(true);
  };

  const handleSaveCard = (e) => {
    e.preventDefault();
    if (!cardForm.name.trim()) return;
    const patch = { name: cardForm.name.trim(), institution: cardForm.institution.trim() || 'Card Issuer', creditLimit: toPaise(cardForm.creditLimitStr), openingBalance: toPaise(cardForm.usedCreditStr), cycleStartDay: Number(cardForm.cycleStartDay) || 21, cycleEndDay: Number(cardForm.cycleEndDay) || 20, dueDateDay: Number(cardForm.dueDateDay) || 10 };
    if (editingCard) {
      setData((prev) => ({ ...prev, lastModified: new Date().toISOString(), accounts: prev.accounts.map((a) => a.id === editingCard.id ? { ...a, ...patch } : a) }));
      notify('Credit card updated');
    } else {
      setData((prev) => ({ ...prev, lastModified: new Date().toISOString(), accounts: [...prev.accounts, { id: uid('acc_cc'), type: 'credit_card', openingDate: todayISO(), currency: prev.preferences.currency, archived: false, ...patch }] }));
      notify('Credit card added');
    }
    setEditingCard(null); setShowForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-xs flex items-center gap-2 flex-1">
          <Info className="w-4 h-4 shrink-0" />
          <span>Card bills settle as liability transfers; split shares from friends should be received in Cash/Bank/UPI.</span>
        </div>
        <button onClick={() => { setEditingCard(null); setCardForm({ name: '', institution: '', creditLimitStr: '', usedCreditStr: '', cycleStartDay: 21, cycleEndDay: 20, dueDateDay: 10 }); setShowForm((s) => !s); }} className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold ${theme.primary}`}>
          <Plus className="w-4 h-4" /> Add Credit Card
        </button>
      </div>
      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleSaveCard} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <input required value={cardForm.name} onChange={(e) => setCardForm((p) => ({ ...p, name: e.target.value }))} placeholder="Card Name *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input value={cardForm.institution} onChange={(e) => setCardForm((p) => ({ ...p, institution: e.target.value }))} placeholder="Bank" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" required value={cardForm.creditLimitStr} onChange={(e) => setCardForm((p) => ({ ...p, creditLimitStr: e.target.value }))} placeholder="Credit Limit *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" value={cardForm.usedCreditStr} onChange={(e) => setCardForm((p) => ({ ...p, usedCreditStr: e.target.value }))} placeholder="Credit Already Used" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" min="1" max="31" value={cardForm.cycleStartDay} onChange={(e) => setCardForm((p) => ({ ...p, cycleStartDay: e.target.value }))} placeholder="Cycle Start Day" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" min="1" max="31" value={cardForm.cycleEndDay} onChange={(e) => setCardForm((p) => ({ ...p, cycleEndDay: e.target.value }))} placeholder="Cycle End Day" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" min="1" max="31" value={cardForm.dueDateDay} onChange={(e) => setCardForm((p) => ({ ...p, dueDateDay: e.target.value }))} placeholder="Due Day" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>{editingCard ? 'Update Card' : 'Save Card'}</button>
          </form>
        </Card>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card) => {
          const due = Math.max(0, balances[card.id] || 0);
          const limit = card.creditLimit || 0;
          return (
            <Card key={card.id} className="p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div><span className="text-xs text-slate-400">{card.institution}</span><h4 className="font-bold text-lg">{card.name}</h4></div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(card)} className="p-1.5 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onConfirm({ title: `Delete ${card.name}?`, message: 'Remove card?', confirmLabel: 'Delete', onConfirm: () => { setData((p) => ({ ...p, accounts: p.accounts.filter((a) => a.id !== card.id) })); onConfirm(null); } })} className="p-1.5 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-xs text-slate-500 block">Due</span><span className="text-lg font-bold text-rose-600">{fmt(due)}</span></div>
                <div><span className="text-xs text-slate-500 block">Available</span><span className="text-lg font-bold text-emerald-600">{fmt(Math.max(0, limit - due))}</span></div>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                <span>Cycle {card.cycleStartDay || 21}th → {card.cycleEndDay || 20}th • Due {card.dueDateDay || 10}th</span>
                <button onClick={() => { setPayCard(card); setPayAmount(String(fromPaise(due))); }} className={`px-3 py-1.5 rounded-xl font-semibold ${theme.primary}`}>Pay Bill</button>
              </div>
            </Card>
          );
        })}
      </div>
      {payCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold">Settle {payCard.name}</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              onSaveTx({ id: uid('tx'), date: todayISO(), type: 'cc_payment', amount: toPaise(payAmount), categoryId: 'cat_cc_payment', sourceAccountId: fromBankId, destAccountId: payCard.id, paymentMethod: 'Net Banking', description: `${payCard.name} Bill Settlement` });
              setPayCard(null);
            }} className="space-y-3">
              <select value={fromBankId} onChange={(e) => setFromBankId(e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {bankAccounts.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <input type="number" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold" />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setPayCard(null)} className="px-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-800">Cancel</button><button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Record</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function InvestmentsView({ data, setData, balances, fmt, theme, cur, onConfirm, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingInv, setEditingInv] = useState(null);
  const [form, setForm] = useState({
    name: '', type: 'mutual_fund', purchaseDate: todayISO(), investedStr: '', currentStr: '',
    unitsStr: '', interestRateStr: '', tenureMonthsStr: '12', maturityDate: addMonthsToISO(todayISO(), 12),
    sourceAccountId: '', createLinkedSip: false, sipAmountStr: '', sipDayOfMonth: 1, notes: '',
  });

  const fundingAccounts = data.accounts.filter((a) => !a.archived && a.type !== 'credit_card');
  const invested = data.investments.reduce((s, i) => s + (i.investedAmount || 0), 0);
  const current = data.investments.reduce((s, i) => s + (i.currentValue || 0), 0);

  const allocData = useMemo(() => {
    const map = {};
    data.investments.forEach((i) => { map[i.type] = (map[i.type] || 0) + (i.currentValue || 0); });
    return Object.entries(map).map(([k, v], idx) => ({ name: k.replace('_', ' ').toUpperCase(), value: fromPaise(v), color: CHART_COLORS[idx % CHART_COLORS.length] }));
  }, [data.investments]);

  const openEdit = (inv) => {
    setEditingInv(inv);
    setForm({
      name: inv.name, type: inv.type, purchaseDate: inv.purchaseDate || todayISO(),
      investedStr: String(fromPaise(inv.investedAmount || 0)), currentStr: String(fromPaise(inv.currentValue || 0)),
      unitsStr: String(inv.units || 0), interestRateStr: String(inv.interestRate || ''),
      tenureMonthsStr: String(inv.tenureMonths || 12), maturityDate: inv.maturityDate || '',
      sourceAccountId: '', createLinkedSip: false, sipAmountStr: '', sipDayOfMonth: 1, notes: inv.notes || '',
    });
    setShowAdd(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const invPaise = toPaise(form.investedStr);
    const curPaise = form.currentStr.trim() !== '' ? toPaise(form.currentStr) : invPaise;
    const isFD = form.type === 'fixed_deposit';

    if (editingInv) {
      setData((prev) => ({
        ...prev, lastModified: new Date().toISOString(),
        investments: prev.investments.map((i) => i.id === editingInv.id ? {
          ...i, name: form.name.trim(), type: form.type, purchaseDate: form.purchaseDate,
          maturityDate: isFD ? form.maturityDate : '', tenureMonths: isFD ? (Number(form.tenureMonthsStr) || 12) : null,
          interestRate: isFD ? (parseFloat(form.interestRateStr) || 0) : null,
          investedAmount: invPaise, currentValue: curPaise, units: parseFloat(form.unitsStr) || 0, notes: form.notes.trim(),
        } : i),
      }));
      notify('Investment updated');
    } else {
      const invId = uid('inv');
      const newInv = {
        id: invId, name: form.name.trim(), type: form.type, purchaseDate: form.purchaseDate || todayISO(),
        maturityDate: isFD ? (form.maturityDate || addMonthsToISO(form.purchaseDate, Number(form.tenureMonthsStr) || 12)) : '',
        tenureMonths: isFD ? (Number(form.tenureMonthsStr) || 12) : null,
        interestRate: isFD ? (parseFloat(form.interestRateStr) || 0) : null,
        investedAmount: invPaise, currentValue: curPaise, units: parseFloat(form.unitsStr) || 0, realisedReturns: 0, notes: form.notes.trim(),
      };
      const newTx = form.sourceAccountId && invPaise > 0 ? [{
        id: uid('tx'), date: newInv.purchaseDate, type: 'investment', amount: invPaise, categoryId: 'cat_investment',
        sourceAccountId: form.sourceAccountId, paymentMethod: 'NEFT/IMPS', description: `${isFD ? 'FD' : 'Investment'}: ${newInv.name}`,
      }] : [];
      const dom = Math.max(1, Math.min(31, Number(form.sipDayOfMonth) || 1));
      const newRec = !isFD && form.createLinkedSip ? [{
        id: uid('rec'), name: `${newInv.name} SIP`, type: 'investment', amount: toPaise(form.sipAmountStr) || invPaise,
        categoryId: 'cat_investment', sourceAccountId: form.sourceAccountId || fundingAccounts[0]?.id || '',
        linkedInvestmentId: invId, frequency: 'monthly', dayOfMonth: dom,
        nextDueDate: initialDueDateForSchedule('monthly', todayISO(), dom), mode: 'confirm', active: true,
      }] : [];
      setData((prev) => ({
        ...prev, lastModified: new Date().toISOString(),
        investments: [newInv, ...prev.investments], transactions: [...newTx, ...prev.transactions], recurring: [...newRec, ...prev.recurring],
      }));
      notify('Investment saved');
    }
    setEditingInv(null); setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-2">
        <p className="text-sm text-slate-500">Investments, SIPs, and Fixed Deposits in one place.</p>
        <button onClick={() => { setEditingInv(null); setShowAdd((s) => !s); }} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>
          <Plus className="w-4 h-4" /> Add Investment / FD
        </button>
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
            <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Name *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="mutual_fund">Mutual Fund</option><option value="fixed_deposit">Fixed Deposit</option>
              <option value="stock">Stock</option><option value="etf">ETF</option><option value="gold">Gold</option>
            </select>
            <input type="date" value={form.purchaseDate} onChange={(e) => setForm((p) => ({ ...p, purchaseDate: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" required value={form.investedStr} onChange={(e) => setForm((p) => ({ ...p, investedStr: e.target.value }))} placeholder="Invested / Principal *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" value={form.currentStr} onChange={(e) => setForm((p) => ({ ...p, currentStr: e.target.value }))} placeholder="Current Value" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            {!editingInv && (
              <select value={form.sourceAccountId} onChange={(e) => setForm((p) => ({ ...p, sourceAccountId: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">Source Account (optional)</option>
                {fundingAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({fmt(balances[a.id] || 0, true)})</option>)}
              </select>
            )}
            {form.type === 'fixed_deposit' ? (
              <>
                <input type="number" step="0.01" value={form.interestRateStr} onChange={(e) => setForm((p) => ({ ...p, interestRateStr: e.target.value }))} placeholder="Interest % p.a." className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input type="number" min="1" value={form.tenureMonthsStr} onChange={(e) => setForm((p) => ({ ...p, tenureMonthsStr: e.target.value, maturityDate: addMonthsToISO(p.purchaseDate, Number(e.target.value) || 12) }))} placeholder="Tenure (months)" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input type="date" value={form.maturityDate} onChange={(e) => setForm((p) => ({ ...p, maturityDate: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </>
            ) : (
              <input type="number" step="any" value={form.unitsStr} onChange={(e) => setForm((p) => ({ ...p, unitsStr: e.target.value }))} placeholder="Units" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            )}
            {!editingInv && form.type !== 'fixed_deposit' && (
              <div className="sm:col-span-2 lg:col-span-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={form.createLinkedSip} onChange={(e) => setForm((p) => ({ ...p, createLinkedSip: e.target.checked }))} />
                  <span>Link a recurring monthly SIP to this investment</span>
                </label>
                {form.createLinkedSip && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <input type="number" step="0.01" value={form.sipAmountStr} onChange={(e) => setForm((p) => ({ ...p, sipAmountStr: e.target.value }))} placeholder={form.investedStr || 'Monthly SIP Amount'} className="px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                    <input type="number" min="1" max="31" value={form.sipDayOfMonth} onChange={(e) => setForm((p) => ({ ...p, sipDayOfMonth: e.target.value }))} placeholder="SIP Day (1–31)" className="px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                  </div>
                )}
              </div>
            )}
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>{editingInv ? 'Update' : 'Save'}</button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard label="Total Invested" value={fmt(invested)} icon={PiggyBank} />
        <StatCard label="Current Value" value={fmt(current)} icon={TrendingUp} tone="positive" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr><th className="py-3 px-4">Asset</th><th className="py-3 px-4 text-right">Invested</th><th className="py-3 px-4 text-right">Current</th><th className="py-3 px-4 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.investments.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold">{inv.name}</div>
                    <div className="text-xs text-slate-400">{inv.type === 'fixed_deposit' ? `FD • ${inv.interestRate || 0}% • Matures ${formatDate(inv.maturityDate, data.preferences.dateFormat)}` : inv.type.replace('_', ' ')}</div>
                  </td>
                  <td className="py-3 px-4 text-right">{fmt(inv.investedAmount)}</td>
                  <td className="py-3 px-4 text-right font-bold">{fmt(inv.currentValue)}</td>
                  <td className="py-3 px-4 text-right space-x-1">
                    <button onClick={() => openEdit(inv)} className="p-1.5 text-slate-500"><Edit3 className="w-3.5 h-3.5 inline" /></button>
                    <button onClick={() => onConfirm({ title: `Delete ${inv.name}?`, message: 'Remove this holding?', confirmLabel: 'Delete', onConfirm: () => { setData((p) => ({ ...p, investments: p.investments.filter((x) => x.id !== inv.id) })); onConfirm(null); notify('Deleted', 'info'); } })} className="p-1.5 text-rose-500"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="p-4 h-60">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={allocData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70}>
                {allocData.map((a) => <Cell key={a.name} fill={a.color} />)}
              </Pie>
              <RechartsTooltip formatter={(v) => formatMoney(toPaise(v), cur)} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}

/* ============================================================================
10. BUDGETS, RECURRING & SIP, LOANS, REPORTS, NET WORTH, GOALS & SETTINGS
   ============================================================================ */

function BudgetsView({ data, setData, financials, fmt, theme, notify }) {
  const [catId, setCatId] = useState('cat_groceries');
  const [limitStr, setLimitStr] = useState('');
  const [rollover, setRollover] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const handleSave = (e) => {
    e.preventDefault();
    if (!limitStr) return;
    const entry = { id: editingId || uid('bud'), categoryId: catId, monthlyLimit: toPaise(limitStr), rollover };
    setData((prev) => ({ ...prev, lastModified: new Date().toISOString(), budgets: editingId ? prev.budgets.map((b) => (b.id === editingId ? entry : b)) : [...prev.budgets.filter((b) => b.categoryId !== catId), entry] }));
    setEditingId(null); setLimitStr(''); setRollover(false); notify('Budget saved');
  };

  const prevMonth = prevMonthKey(financials.currentMonth);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <form onSubmit={handleSave} className="flex flex-wrap gap-3 items-end">
          <select value={catId} onChange={(e) => setCatId(e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            {data.categories.filter((c) => c.type === 'expense').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input type="number" step="0.01" required value={limitStr} onChange={(e) => setLimitStr(e.target.value)} placeholder="Monthly Limit" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <label className="flex items-center gap-2 text-xs pb-2"><input type="checkbox" checked={rollover} onChange={(e) => setRollover(e.target.checked)} />Rollover</label>
          <button type="submit" className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>{editingId ? 'Update' : 'Set Budget'}</button>
        </form>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.budgets.map((b) => {
          const cat = data.categories.find((c) => c.id === b.categoryId);
          const prevSpent = computeNetExpense(data.transactions, data.receivables, prevMonth, b.categoryId);
          const effectiveLimit = b.monthlyLimit + (b.rollover ? Math.max(0, b.monthlyLimit - prevSpent) : 0);
          const spent = computeNetExpense(data.transactions, data.receivables, financials.currentMonth, b.categoryId);
          const pct = effectiveLimit > 0 ? Math.round((spent / effectiveLimit) * 100) : 0;
          return (
            <Card key={b.id} className="p-5 space-y-2">
              <div className="flex justify-between items-start">
                <div><h4 className="font-bold">{cat?.name || 'Category'}</h4><p className="text-xs text-slate-500">{fmt(spent)} / {fmt(effectiveLimit)} ({pct}%)</p></div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditingId(b.id); setCatId(b.categoryId); setLimitStr(String(fromPaise(b.monthlyLimit))); setRollover(Boolean(b.rollover)); }} className="p-1.5 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => { setData((p) => ({ ...p, budgets: p.budgets.filter((x) => x.id !== b.id) })); notify('Budget deleted', 'info'); }} className="p-1.5 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, pct)}%` }} /></div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function RecurringView({ data, setData, fmt, theme, onSaveTx, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'investment', amountStr: '', categoryId: 'cat_investment', sourceAccountId: data.preferences.defaultAccountId || data.accounts[0]?.id || '', linkedInvestmentId: '', linkedLoanId: '', frequency: 'monthly', dayOfMonth: 1, startDate: todayISO() });

  const today = todayISO();
  const dueItems = useMemo(() => data.recurring.filter((r) => r.active && r.nextDueDate <= today), [data.recurring, today]);
  const futureItems = useMemo(() => data.recurring.filter((r) => r.active && r.nextDueDate > today), [data.recurring, today]);

  const handleAdd = (e) => {
    e.preventDefault();
    const paise = toPaise(form.amountStr);
    if (!form.name.trim() || paise <= 0) return;
    const dom = Math.max(1, Math.min(31, Number(form.dayOfMonth) || 1));
    const nextDue = initialDueDateForSchedule(form.frequency, form.startDate || today, dom);
    setData((prev) => ({
      ...prev, lastModified: new Date().toISOString(),
      recurring: [{
        id: uid('rec'), name: form.name.trim(), type: form.type, amount: paise,
        categoryId: form.type === 'investment' ? 'cat_investment' : form.type === 'loan_repayment' ? 'cat_loan_principal' : form.categoryId,
        sourceAccountId: form.sourceAccountId || prev.accounts[0]?.id || '',
        linkedInvestmentId: form.type === 'investment' ? form.linkedInvestmentId : '',
        linkedLoanId: form.type === 'loan_repayment' ? form.linkedLoanId : '',
        frequency: form.frequency, dayOfMonth: dom, nextDueDate: nextDue, mode: 'confirm', active: true,
      }, ...prev.recurring],
    }));
    setShowAdd(false); notify(`Next due ${formatDate(nextDue, data.preferences.dateFormat)}`);
  };

  const confirmItem = (rec) => {
    onSaveTx({ id: uid('tx'), date: rec.nextDueDate <= today ? rec.nextDueDate : today, type: rec.type, amount: rec.amount, categoryId: rec.categoryId, sourceAccountId: rec.sourceAccountId, paymentMethod: 'Auto-Debit', description: `${rec.name} (Confirmed)` });
    const nextDate = computeNextDueDate(rec.nextDueDate, rec.frequency, rec.dayOfMonth);
    setData((prev) => ({
      ...prev, lastModified: new Date().toISOString(),
      investments: rec.type === 'investment' && rec.linkedInvestmentId ? prev.investments.map((inv) => inv.id === rec.linkedInvestmentId ? { ...inv, investedAmount: (inv.investedAmount || 0) + rec.amount, currentValue: (inv.currentValue || 0) + rec.amount } : inv) : prev.investments,
      loans: rec.type === 'loan_repayment' && rec.linkedLoanId ? prev.loans.map((loan) => loan.id === rec.linkedLoanId ? { ...loan, outstanding: Math.max(0, (loan.outstanding || 0) - rec.amount), nextDueDate: computeNextDueDate(loan.nextDueDate || today, 'monthly', rec.dayOfMonth) } : loan) : prev.loans,
      recurring: prev.recurring.map((r) => (r.id === rec.id ? { ...r, nextDueDate: nextDate } : r)),
    }));
  };
const skipItem = (rec) => {
    const today = todayISO();
    let nextDate = computeNextDueDate(rec.nextDueDate || today, rec.frequency, rec.dayOfMonth);
    let guard = 0;
    while (nextDate <= today && guard < 24) {
      nextDate = computeNextDueDate(nextDate, rec.frequency, rec.dayOfMonth);
      guard += 1;
    }
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      recurring: prev.recurring.map((x) =>
        x.id === rec.id ? { ...x, nextDueDate: nextDate, active: true } : x
      ),
    }));
    notify(`Skipped ${rec.name} -> next due ${formatDate(nextDate, data.preferences.dateFormat)}`, 'info');
  };
  const deleteRecurringItem = (recId) => {
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      recurring: prev.recurring.filter((x) => x.id !== recId),
    }));
    notify('Recurring alert removed', 'info');
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center gap-2">
        <p className="text-xs text-slate-500">Only items due on or before today appear under Due for Approval.</p>
        <button onClick={() => setShowAdd((s) => !s)} className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}><Plus className="w-4 h-4 inline mr-1" />Add SIP / EMI</button>
      </div>
      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Name *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="investment">SIP / Investment</option><option value="loan_repayment">Loan EMI</option><option value="expense">Expense</option>
            </select>
            <input type="number" step="0.01" required value={form.amountStr} onChange={(e) => setForm((p) => ({ ...p, amountStr: e.target.value }))} placeholder="Amount *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" min="1" max="31" value={form.dayOfMonth} onChange={(e) => setForm((p) => ({ ...p, dayOfMonth: e.target.value }))} placeholder="Day of Month" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <select value={form.sourceAccountId} onChange={(e) => setForm((p) => ({ ...p, sourceAccountId: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              {data.accounts.filter((a) => !a.archived && a.type !== 'credit_card').map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            {form.type === 'investment' && (
              <select value={form.linkedInvestmentId} onChange={(e) => setForm((p) => ({ ...p, linkedInvestmentId: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">Link Investment (optional)</option>
                {data.investments.filter((i) => i.type !== 'fixed_deposit').map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            )}
            {form.type === 'loan_repayment' && (
              <select value={form.linkedLoanId} onChange={(e) => setForm((p) => ({ ...p, linkedLoanId: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">Link Loan (optional)</option>
                {data.loans.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            )}
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Save</button>
          </form>
        </Card>
      )}
      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase text-amber-600">Due for Approval ({dueItems.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dueItems.map((r) => (
            <Card key={r.id} className="p-4 space-y-3 border-amber-400">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="font-bold">{r.name}</div>
                  <div className="text-xs text-slate-500">
                    Due {formatDate(r.nextDueDate, data.preferences.dateFormat)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{fmt(r.amount)}</span>
                  <button
                    type="button"
                    onClick={() => deleteRecurringItem(r.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-500"
                    title="Delete alert"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => confirmItem(r)} className={`flex-1 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>Confirm & Record</button>
                <button onClick={() => skipItem(r)} className="px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800">Skip</button>
              </div>
            </Card>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase text-slate-500">Upcoming Schedule ({futureItems.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {futureItems.map((r) => (
            <Card key={r.id} className="p-4 flex justify-between items-center">
              <div><div className="font-bold">{r.name}</div><div className="text-xs text-slate-500">Day {r.dayOfMonth || '—'} • Next {formatDate(r.nextDueDate, data.preferences.dateFormat)}</div></div>
              <div className="flex items-center gap-2"><span className="font-bold">{fmt(r.amount)}</span><button onClick={() => setData((p) => ({ ...p, recurring: p.recurring.filter((x) => x.id !== r.id) }))} className="p-1.5 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function LoansView({ data, setData, fmt, theme, onSaveTx, onConfirm, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);
  const [form, setForm] = useState({ name: '', type: 'personal', principalStr: '', outstandingStr: '', interestRateStr: '', emiStr: '', nextDueDate: todayISO() });

  const openEdit = (l) => { setEditingLoan(l); setForm({ name: l.name, type: l.type, principalStr: String(fromPaise(l.principal || 0)), outstandingStr: String(fromPaise(l.outstanding || 0)), interestRateStr: String(l.interestRate || 0), emiStr: String(fromPaise(l.emi || 0)), nextDueDate: l.nextDueDate || todayISO() }); setShowAdd(true); };

  const handleSave = (e) => {
    e.preventDefault();
    const orig = toPaise(form.principalStr);
    const out = form.outstandingStr.trim() !== '' ? toPaise(form.outstandingStr) : orig;
    const patch = { name: form.name.trim(), type: form.type, principal: orig, outstanding: out, interestRate: parseFloat(form.interestRateStr) || 0, emi: toPaise(form.emiStr), nextDueDate: form.nextDueDate };
    if (editingLoan) {
      setData((p) => ({ ...p, lastModified: new Date().toISOString(), loans: p.loans.map((l) => l.id === editingLoan.id ? { ...l, ...patch } : l) }));
      notify('Loan updated');
    } else {
      setData((p) => ({ ...p, lastModified: new Date().toISOString(), loans: [{ id: uid('loan'), startDate: todayISO(), repayments: [], ...patch }, ...p.loans] }));
      notify('Loan added');
    }
    setEditingLoan(null); setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <StatCard label="Total Loan Principal Outstanding" value={fmt(data.loans.reduce((s, l) => s + (l.outstanding || 0), 0))} icon={HandCoins} tone="negative" />
        <button onClick={() => { setEditingLoan(null); setShowAdd((s) => !s); }} className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}><Plus className="w-4 h-4 inline mr-1" />Add Loan</button>
      </div>
      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Loan Name *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" required value={form.principalStr} onChange={(e) => setForm((p) => ({ ...p, principalStr: e.target.value }))} placeholder="Principal *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" value={form.outstandingStr} onChange={(e) => setForm((p) => ({ ...p, outstandingStr: e.target.value }))} placeholder="Outstanding" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" value={form.emiStr} onChange={(e) => setForm((p) => ({ ...p, emiStr: e.target.value }))} placeholder="Monthly EMI" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>{editingLoan ? 'Update' : 'Save Loan'}</button>
          </form>
        </Card>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.loans.map((l) => (
          <Card key={l.id} className="p-5 space-y-2">
            <div className="flex justify-between">
              <div><h4 className="font-bold text-lg">{l.name}</h4><p className="text-xs text-slate-500">Outstanding: {fmt(l.outstanding)} • EMI: {fmt(l.emi)}</p></div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(l)} className="p-1.5 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => onConfirm({ title: `Delete ${l.name}?`, message: 'Remove loan?', confirmLabel: 'Delete', onConfirm: () => { setData((p) => ({ ...p, loans: p.loans.filter((x) => x.id !== l.id) })); onConfirm(null); } })} className="p-1.5 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ReportsView({ financials, fmt }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label="Income (MTD)" value={fmt(financials.mIncome)} tone="positive" />
      <StatCard label="Net Expenses (MTD)" value={fmt(financials.mExpense)} sub="Excludes pending splits & friendship tax adjustments" tone="negative" />
      <StatCard label="Investments (MTD)" value={fmt(financials.mInvestment)} tone="accent" />
      <StatCard label="Savings Rate" value={`${financials.savingsRate}%`} />
    </div>
  );
}

function NetWorthView({ financials, fmt }) {
  return (
    <Card className="p-6 text-center space-y-2">
      <div className="text-xs uppercase text-slate-400">Net Worth</div>
      <div className="text-4xl font-extrabold">{fmt(financials.netWorth)}</div>
      <div className="text-xs text-slate-500">Assets (incl. {fmt(financials.pendingReceivables, true)} splits) {fmt(financials.totalAssets)} − Liabilities {fmt(financials.totalLiabilities)}</div>
    </Card>
  );
}

function GoalsView({ data, setData, fmt, theme, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [form, setForm] = useState({ name: '', targetStr: '', savedStr: '', targetDate: addMonthsToISO(todayISO(), 12) });

  const handleSave = (e) => {
    e.preventDefault();
    const targetAmount = toPaise(form.targetStr);
    if (!form.name.trim() || targetAmount <= 0) return;
    const entry = { id: editingGoal?.id || uid('goal'), name: form.name.trim(), targetAmount, currentSaved: toPaise(form.savedStr), targetDate: form.targetDate, linkedAccountId: '' };
    setData((p) => ({ ...p, lastModified: new Date().toISOString(), goals: editingGoal ? p.goals.map((g) => g.id === editingGoal.id ? entry : g) : [entry, ...p.goals] }));
    setEditingGoal(null); setShowAdd(false); notify('Goal saved');
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => { setEditingGoal(null); setForm({ name: '', targetStr: '', savedStr: '', targetDate: addMonthsToISO(todayISO(), 12) }); setShowAdd((s) => !s); }} className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}><Plus className="w-4 h-4 inline mr-1" />Add Goal</button>
      </div>
      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Goal Name *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" required value={form.targetStr} onChange={(e) => setForm((p) => ({ ...p, targetStr: e.target.value }))} placeholder="Target *" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="number" step="0.01" value={form.savedStr} onChange={(e) => setForm((p) => ({ ...p, savedStr: e.target.value }))} placeholder="Saved" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="date" value={form.targetDate} onChange={(e) => setForm((p) => ({ ...p, targetDate: e.target.value }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>{editingGoal ? 'Update' : 'Save'}</button>
          </form>
        </Card>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data.goals.map((g) => {
          const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentSaved / g.targetAmount) * 100)) : 0;
          return (
            <Card key={g.id} className="p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div><h4 className="font-bold">{g.name}</h4><p className="text-xs text-slate-500">{fmt(g.currentSaved)} / {fmt(g.targetAmount)} ({pct}%)</p></div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditingGoal(g); setForm({ name: g.name, targetStr: String(fromPaise(g.targetAmount)), savedStr: String(fromPaise(g.currentSaved)), targetDate: g.targetDate }); setShowAdd(true); }} className="p-1.5 text-slate-500"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => { setData((p) => ({ ...p, goals: p.goals.filter((x) => x.id !== g.id) })); notify('Goal deleted', 'info'); }} className="p-1.5 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"><div className="h-full" style={{ width: `${pct}%`, backgroundColor: theme.hex }} /></div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function SettingsView({ data, setData, theme, notify, isOnline, authBusy, driveConfig, setDriveConfig, onConnectDrive, onCreateBackup, onLoadDemo, onStartFresh }) {
  const [syncing, setSyncing] = useState(false);

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `ledgerflow_backup_v${data.schemaVersion}_${todayISO()}.json`; a.click();
    URL.revokeObjectURL(url);
  };
  const importJSON = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed.schemaVersion || !Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
        notify('Invalid LedgerFlow JSON file.', 'error');
        return;
      }
      onCreateBackup('Pre-Import Backup');
      setData({ ...parsed, receivables: parsed.receivables || [], isDemoMode: false });
      notify('Imported JSON workspace');
    } catch {
      notify('Could not parse JSON file.', 'error');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Card className="p-5 space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2"><Sliders className="w-4 h-4" /> Personalisation</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input value={data.preferences.displayName} onChange={(e) => setData((p) => ({ ...p, preferences: { ...p.preferences, displayName: e.target.value } }))} placeholder="Display Name" className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={data.preferences.currency} onChange={(e) => setData((p) => ({ ...p, preferences: { ...p.preferences, currency: e.target.value } }))} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            {Object.values(CURRENCIES).map((c) => <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>)}
          </select>
        </div>
      </Card>
      <Card className="p-5 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-base flex items-center gap-2"><FolderSync className="w-4 h-4" /> Google Drive Sync</h3>
          <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${driveConfig.connected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {driveConfig.connected ? 'Connected' : 'Not Signed In'}
          </span>
        </div>
        <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
          <span className="text-sm font-semibold">Auto-Sync (Default ON)</span>
          <input type="checkbox" checked={Boolean(data.preferences.autoSync)} onChange={(e) => setData((p) => ({ ...p, preferences: { ...p.preferences, autoSync: e.target.checked } }))} />
        </label>
        <div className="flex flex-wrap gap-2">
          {!driveConfig.connected ? (
            <button type="button" disabled={authBusy || !isOnline} onClick={onConnectDrive} className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>Sign in with Google</button>
          ) : (
            <>
              <button type="button" disabled={syncing || !isOnline} onClick={async () => {
                setSyncing(true);
                try {
                  const saved = await googleDriveClient.saveWorkspace({ ...data, isDemoMode: false }, driveConfig.storageMode, driveConfig.fileId);
                  setDriveConfig((p) => ({ ...p, fileId: saved.fileId, lastSyncedAt: saved.modifiedTime }));
                  notify('Synced to Google Drive');
                } finally { setSyncing(false); }
              }} className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>{syncing ? 'Syncing...' : 'Sync Now'}</button>
              <button type="button" onClick={() => { googleDriveClient.disconnect(); setDriveConfig((p) => ({ ...p, connected: false, userEmail: '', fileId: null })); }} className="px-4 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800">Disconnect</button>
            </>
          )}
        </div>
      </Card>
      <Card className="p-5 flex flex-wrap gap-2">
        <button onClick={exportJSON} className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}><Download className="w-4 h-4 inline mr-1" />Export JSON</button>
        <label className="px-4 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 cursor-pointer">
          Import JSON
          <input type="file" accept=".json" onChange={importJSON} className="hidden" />
        </label>
        <button onClick={() => { onCreateBackup('Manual Snapshot'); notify('Snapshot saved'); }} className="px-4 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800"><ShieldCheck className="w-4 h-4 inline mr-1" />Save Snapshot</button>
        <button onClick={onLoadDemo} className="px-4 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800"><RotateCcw className="w-4 h-4 inline mr-1" />Load Demo</button>
        <button onClick={onStartFresh} className="px-4 py-2 rounded-xl text-xs bg-rose-50 text-rose-600"><LogOut className="w-4 h-4 inline mr-1" />Opening Screen</button>
      </Card>
    </div>
  );
}

function FrontPageOnboarding({ theme, isOnline, authBusy, driveConnected, driveEmail, initialName, initialCurrency, initialFy, onGoogleSignIn, onStartFresh, onLoadDemo }) {
  const [name, setName] = useState(initialName || '');
  const [currency, setCurrency] = useState(initialCurrency || 'INR');
  const [fy, setFy] = useState(initialFy || 'apr-mar');
  const prefs = { displayName: name || 'Personal User', currency, financialYear: fy };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {!isOnline && (
        <div className="bg-rose-600 text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>You are offline — changes won&apos;t get saved to Google Drive until reconnected.</span>
        </div>
      )}
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-6 sm:p-8 space-y-5 shadow-xl">
          <div className="text-center space-y-1">
            <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${theme.primary}`}><Wallet className="w-6 h-6" /></div>
            <h1 className="text-2xl font-bold">LedgerFlow</h1>
            <p className="text-xs text-slate-500">{driveConnected ? `Signed in as ${driveEmail}` : 'Sign in with Google for private Drive sync (Auto-Sync ON).'}</p>
          </div>
          {!driveConnected && (
            <button type="button" disabled={authBusy || !isOnline} onClick={() => onGoogleSignIn(null)} className={`w-full py-3 rounded-xl font-semibold text-sm ${theme.primary}`}>
              <Cloud className="w-4 h-4 inline mr-2" />{authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
          <div className="space-y-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="w-full px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option><option value="GBP">GBP (£)</option>
              </select>
              <select value={fy} onChange={(e) => setFy(e.target.value)} className="px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="apr-mar">Apr – Mar</option><option value="jan-dec">Jan – Dec</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <button type="button" onClick={() => onStartFresh(prefs)} className="w-full py-2.5 rounded-xl font-semibold text-sm bg-slate-100 dark:bg-slate-800">Continue to Workspace</button>
            <button type="button" onClick={onLoadDemo} className="w-full py-2 text-xs text-slate-500">Explore Demo Mode</button>
          </div>
        </Card>
      </div>
    </div>
  );
}
