import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  LayoutDashboard, ArrowLeftRight, Landmark, CreditCard, TrendingUp,
  PiggyBank, Repeat, HandCoins, BarChart3, Wallet, Target, Settings,
  Plus, Search, Download, Upload, Trash2, Edit3, Copy,
  X, AlertTriangle, Moon, Sun, Sparkles,
  ShieldCheck, Cloud, CloudOff, Database, CheckCircle2,
  Menu, Info, Sliders, LogOut, RotateCcw, Scale, Eye, EyeOff, FolderSync, WifiOff, Tag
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
  const out = new Date(year, month, clampedDay);
  return out.toISOString().slice(0, 10);
}

/* Fixed calendar schedule advancement (never blindly adds 30 days for monthly SIPs) */
function computeNextDueDate(currentDueISO, frequency, dayOfMonth = null) {
  const base = currentDueISO ? new Date(currentDueISO + 'T00:00:00') : new Date();
  if (frequency === 'daily') {
    base.setDate(base.getDate() + 1);
    return base.toISOString().slice(0, 10);
  }
  if (frequency === 'weekly') {
    base.setDate(base.getDate() + 7);
    return base.toISOString().slice(0, 10);
  }

  let stepMonths = 1;
  if (frequency === 'quarterly') stepMonths = 3;
  else if (frequency === 'half_yearly') stepMonths = 6;
  else if (frequency === 'yearly') stepMonths = 12;

  const targetMonthIndex = base.getMonth() + stepMonths;
  const year = base.getFullYear() + Math.floor(targetMonthIndex / 12);
  const month = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = new Date(year, month + 1, 0).getDate();
  const desiredDay = Number(dayOfMonth) || base.getDate();
  const safeDay = Math.max(1, Math.min(desiredDay, maxDay));
  return new Date(year, month, safeDay).toISOString().slice(0, 10);
}

function initialDueDateForSchedule(frequency, startDateISO, dayOfMonth) {
  const today = todayISO();
  if (frequency === 'monthly' && dayOfMonth) {
    const dom = Math.max(1, Math.min(31, Number(dayOfMonth)));
    const ref = new Date((startDateISO || today) + 'T00:00:00');
    const maxDay = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    const candidate = new Date(ref.getFullYear(), ref.getMonth(), Math.min(dom, maxDay)).toISOString().slice(0, 10);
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
    displayName: prefs.displayName || 'Personal User',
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
      displayName: 'Aarav Sharma',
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
      { id: 'tx_4', date: ym(-2, 8), type: 'expense', amount: toPaise(6800), categoryId: 'cat_groceries', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'BigBasket', description: 'Monthly groceries', tags: ['Essential', 'Family'], notes: '' },
      { id: 'tx_5', date: ym(-2, 12), type: 'expense', amount: toPaise(3400), categoryId: 'cat_dining', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'Social / Swiggy', description: 'Weekend dinners', tags: ['Weekend'], notes: '' },
      { id: 'tx_6', date: ym(-2, 18), type: 'cc_payment', amount: toPaise(18500), categoryId: 'cat_cc_payment', sourceAccountId: 'acc_hdfc', destAccountId: 'acc_cc_regalia', paymentMethod: 'Net Banking', merchant: 'HDFC Credit Card Bill', description: 'Full statement settlement', tags: [], notes: '' },
      { id: 'tx_7', date: ym(-2, 22), type: 'transfer', amount: toPaise(15000), categoryId: 'cat_transfer', sourceAccountId: 'acc_hdfc', destAccountId: 'acc_sbi', paymentMethod: 'NEFT/IMPS', merchant: 'Self Transfer', description: 'Move to emergency fund', tags: [], notes: '' },
      { id: 'tx_8', date: ym(-1, 1), type: 'income', amount: toPaise(115000), categoryId: 'cat_salary', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'NEFT/IMPS', merchant: 'TechCorp India Pvt Ltd', description: 'Monthly Salary', tags: ['Work'], notes: '' },
      { id: 'tx_9', date: ym(-1, 3), type: 'expense', amount: toPaise(26000), categoryId: 'cat_rent', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'UPI', merchant: 'Landlord', description: 'Apartment Rent', tags: ['Essential'], notes: '' },
      { id: 'tx_10', date: ym(-1, 5), type: 'investment', amount: toPaise(20000), categoryId: 'cat_investment', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'Auto-Debit', merchant: 'Zerodha Coin', description: 'Nifty 50 Index Fund SIP', tags: ['SIP'], notes: '' },
      { id: 'tx_11', date: ym(-1, 7), type: 'expense', amount: toPaise(4200), categoryId: 'cat_utilities', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'UPI', merchant: 'MSEDCL Electricity', description: 'Electricity Bill', tags: ['Essential'], notes: '' },
      { id: 'tx_12', date: ym(-1, 10), type: 'expense', amount: toPaise(8200), categoryId: 'cat_groceries', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'DMart', description: 'Household supplies', tags: ['Essential'], notes: '' },
      { id: 'tx_13', date: ym(-1, 14), type: 'expense', amount: toPaise(5500), categoryId: 'cat_shopping', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'Myntra', description: 'Clothing & shoes', tags: [], notes: '' },
      { id: 'tx_14', date: ym(-1, 15), type: 'refund', amount: toPaise(1200), categoryId: 'cat_shopping', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'Myntra Refund', description: 'Returned shirt', tags: [], notes: 'Reduces shopping expense' },
      { id: 'tx_15', date: ym(-1, 20), type: 'cc_payment', amount: toPaise(10200), categoryId: 'cat_cc_payment', sourceAccountId: 'acc_hdfc', destAccountId: 'acc_cc_regalia', paymentMethod: 'Net Banking', merchant: 'HDFC Credit Card Bill', description: 'Previous cycle bill paid', tags: [], notes: '' },
      { id: 'tx_16', date: ym(-1, 25), type: 'expense', amount: toPaise(2400), categoryId: 'cat_transport', sourceAccountId: 'acc_cash', destAccountId: '', paymentMethod: 'Cash', merchant: 'IndianOil Petrol', description: 'Fuel refill', tags: [], notes: '' },
      { id: 'tx_17', date: ym(0, 1), type: 'income', amount: toPaise(115000), categoryId: 'cat_salary', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'NEFT/IMPS', merchant: 'TechCorp India Pvt Ltd', description: 'Monthly Salary', tags: ['Work'], notes: '' },
      { id: 'tx_18', date: ym(0, 2), type: 'expense', amount: toPaise(26000), categoryId: 'cat_rent', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'UPI', merchant: 'Landlord', description: 'Apartment Rent', tags: ['Essential'], notes: '' },
      { id: 'tx_19', date: ym(0, 5), type: 'investment', amount: toPaise(20000), categoryId: 'cat_investment', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'Auto-Debit', merchant: 'Zerodha Coin', description: 'Nifty 50 Index Fund SIP', tags: ['SIP'], notes: '' },
      { id: 'tx_20', date: ym(0, 6), type: 'expense', amount: toPaise(999), categoryId: 'cat_internet', sourceAccountId: 'acc_hdfc', destAccountId: '', paymentMethod: 'UPI', merchant: 'Airtel Fiber', description: 'Broadband bill', tags: ['Essential'], notes: '' },
      { id: 'tx_21', date: ym(0, 8), type: 'expense', amount: toPaise(4850), categoryId: 'cat_groceries', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'Blinkit & BigBasket', description: 'Weekly groceries', tags: ['Essential'], notes: '' },
      { id: 'tx_22', date: ym(0, 10), type: 'expense', amount: toPaise(2850), categoryId: 'cat_dining', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'Zomato Gold', description: 'Family dinner', tags: ['Weekend', 'Family'], notes: '' },
      { id: 'tx_23', date: ym(0, 11), type: 'expense', amount: toPaise(1500), categoryId: 'cat_transport', sourceAccountId: 'acc_paytm', destAccountId: '', paymentMethod: 'UPI', merchant: 'Uber / Fuel', description: 'City commute', tags: [], notes: '' },
      { id: 'tx_24', date: ym(0, 12), type: 'income', amount: toPaise(18000), categoryId: 'cat_freelance', sourceAccountId: 'acc_sbi', destAccountId: '', paymentMethod: 'NEFT/IMPS', merchant: 'Consulting Client', description: 'UI audit project', tags: ['Work'], notes: '' },
      { id: 'tx_25', date: ym(0, 13), type: 'expense', amount: toPaise(1800), categoryId: 'cat_entertainment', sourceAccountId: 'acc_cc_regalia', destAccountId: '', paymentMethod: 'Credit Card', merchant: 'BookMyShow / Netflix', description: 'Movies & subscriptions', tags: ['Weekend'], notes: '' },
    ],
    investments: [
      { id: 'inv_1', name: 'Nifty 50 Index Fund (Direct)', type: 'mutual_fund', purchaseDate: '2024-01-05', investedAmount: toPaise(320000), currentValue: toPaise(388500), units: 1620.4, realisedReturns: 0, notes: 'Core wealth creation SIP' },
      { id: 'inv_2', name: 'Parag Parikh Flexi Cap', type: 'mutual_fund', purchaseDate: '2024-03-10', investedAmount: toPaise(180000), currentValue: toPaise(214200), units: 2640.0, realisedReturns: 0, notes: 'Long term equity' },
      { id: 'inv_3', name: 'HDFC Bank Equity Shares', type: 'stock', purchaseDate: '2023-11-20', investedAmount: toPaise(95000), currentValue: toPaise(106800), units: 60, realisedReturns: toPaise(3200), notes: 'Dividends reinvested' },
      { id: 'inv_4', name: 'ICICI Fixed Deposit', type: 'fixed_deposit', purchaseDate: ym(-6, 1), maturityDate: ym(18, 1), tenureMonths: 24, interestRate: 7.1, investedAmount: toPaise(250000), currentValue: toPaise(258875), units: 1, realisedReturns: 0, notes: '7.1% p.a. 24-month FD' },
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
      { id: 'bud_3', categoryId: 'cat_shopping', monthlyLimit: toPaise(6000), rollover: false },
      { id: 'bud_4', categoryId: 'cat_transport', monthlyLimit: toPaise(4500), rollover: false },
      { id: 'bud_5', categoryId: 'cat_entertainment', monthlyLimit: toPaise(2500), rollover: false },
      { id: 'bud_6', categoryId: 'cat_utilities', monthlyLimit: toPaise(5000), rollover: false },
    ],
    recurring: [
      {
        id: 'rec_1', name: 'Nifty 50 Index Fund SIP', type: 'investment', amount: toPaise(20000),
        categoryId: 'cat_investment', sourceAccountId: 'acc_hdfc', linkedInvestmentId: 'inv_1',
        frequency: 'monthly', dayOfMonth: 15, nextDueDate: ym(0, 15), mode: 'confirm', active: true
      },
      {
        id: 'rec_2', name: '1st-of-Month Flexi Cap SIP', type: 'investment', amount: toPaise(10000),
        categoryId: 'cat_investment', sourceAccountId: 'acc_hdfc', linkedInvestmentId: 'inv_2',
        frequency: 'monthly', dayOfMonth: 1, nextDueDate: ym(1, 1), mode: 'confirm', active: true
      },
      {
        id: 'rec_3', name: 'Car Loan EMI', type: 'loan_repayment', amount: toPaise(12400),
        categoryId: 'cat_loan_principal', sourceAccountId: 'acc_hdfc',
        frequency: 'monthly', dayOfMonth: 20, nextDueDate: ym(0, 20), mode: 'confirm', active: true
      },
      {
        id: 'rec_4', name: 'Airtel Broadband', type: 'expense', amount: toPaise(999),
        categoryId: 'cat_internet', sourceAccountId: 'acc_hdfc',
        frequency: 'monthly', dayOfMonth: 6, nextDueDate: ym(1, 6), mode: 'confirm', active: true
      },
    ],
    goals: [
      { id: 'goal_1', name: 'Emergency Fund (6 Months)', targetAmount: toPaise(350000), currentSaved: toPaise(215000), targetDate: '2027-06-30', linkedAccountId: 'acc_sbi' },
      { id: 'goal_2', name: 'Europe Family Vacation', targetAmount: toPaise(250000), currentSaved: toPaise(95000), targetDate: '2027-12-15', linkedAccountId: '' },
      { id: 'goal_3', name: 'Home Down Payment', targetAmount: toPaise(1500000), currentSaved: toPaise(480000), targetDate: '2029-04-01', linkedAccountId: '' },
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

function parseNaturalLanguage(input, accounts) {
  const text = input.trim();
  const lower = text.toLowerCase();
  const result = {
    raw: text,
    type: 'expense',
    amount: 0,
    date: todayISO(),
    categoryId: '',
    sourceAccountId: '',
    destAccountId: '',
    paymentMethod: 'UPI',
    description: text,
    ambiguousAccount: false,
    confidenceNote: '',
  };

  const amtMatch = text.match(/(?:₹|rs\.?|inr|\$)?\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (amtMatch) result.amount = toPaise(amtMatch[1]);

  if (lower.includes('yesterday')) {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    result.date = d.toISOString().slice(0, 10);
  } else if (lower.includes('today')) {
    result.date = todayISO();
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
    result.categoryId = lower.includes('salary') ? 'cat_salary' : lower.includes('dividend') ? 'cat_dividend' : 'cat_freelance';
  } else if (/\b(refund|refunded|cashback|reversal)\b/.test(lower)) {
    result.type = 'refund';
    result.categoryId = 'cat_shopping';
  } else {
    result.type = 'expense';
    if (/(dinner|lunch|breakfast|food|restaurant|swiggy|zomato|cafe|coffee)/.test(lower)) result.categoryId = 'cat_dining';
    else if (/(grocery|groceries|bigbasket|blinkit|dmart|vegetables|milk)/.test(lower)) result.categoryId = 'cat_groceries';
    else if (/(rent|landlord)/.test(lower)) result.categoryId = 'cat_rent';
    else if (/(uber|ola|cab|fuel|petrol|diesel|metro|train|bus)/.test(lower)) result.categoryId = 'cat_transport';
    else if (/(electricity|water|gas|bill|utility)/.test(lower)) result.categoryId = 'cat_utilities';
    else if (/(internet|wifi|broadband|mobile|recharge)/.test(lower)) result.categoryId = 'cat_internet';
    else if (/(movie|netflix|entertainment|concert)/.test(lower)) result.categoryId = 'cat_entertainment';
    else if (/(doctor|hospital|medicine|pharmacy|medical)/.test(lower)) result.categoryId = 'cat_medical';
    else if (/(shop|shopping|amazon|myntra|flipkart|clothes)/.test(lower)) result.categoryId = 'cat_shopping';
    else result.categoryId = 'cat_dining';
  }

  const matchedAccounts = accounts.filter((a) => {
    const tokens = a.name.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
    const inst = (a.institution || '').toLowerCase();
    return tokens.some((tok) => lower.includes(tok)) || (inst.length >= 3 && lower.includes(inst));
  });

  if (result.type === 'transfer' && lower.includes('from') && lower.includes('to')) {
    const [fromPart, toPart] = lower.split(' to ');
    const src = accounts.find((a) => a.name.toLowerCase().split(/\s+/).some((w) => w.length >= 3 && fromPart.includes(w)));
    const dst = accounts.find((a) => a.name.toLowerCase().split(/\s+/).some((w) => w.length >= 3 && toPart.includes(w)));
    if (src) result.sourceAccountId = src.id;
    if (dst) result.destAccountId = dst.id;
    if (!src || !dst) {
      result.ambiguousAccount = true;
      result.confidenceNote = 'Could not match both source and destination accounts. Please select them below.';
    }
  } else if (lower.includes('credit card')) {
    const cc = accounts.filter((a) => a.type === 'credit_card');
    if (cc.length === 1) result.sourceAccountId = cc[0].id;
    else {
      const refined = cc.find((a) => a.name.toLowerCase().split(/\s+/).some((w) => w.length >= 3 && lower.includes(w)));
      if (refined) result.sourceAccountId = refined.id;
      else {
        result.ambiguousAccount = true;
        result.confidenceNote = 'Multiple or no credit cards matched. Please confirm the card.';
      }
    }
    result.paymentMethod = 'Credit Card';
  } else if (matchedAccounts.length === 1) {
    result.sourceAccountId = matchedAccounts[0].id;
    if (matchedAccounts[0].type === 'cash') result.paymentMethod = 'Cash';
    if (matchedAccounts[0].type === 'credit_card') result.paymentMethod = 'Credit Card';
  } else {
    result.ambiguousAccount = true;
    result.confidenceNote = matchedAccounts.length > 1
      ? `Multiple accounts matched (${matchedAccounts.map((a) => a.name).join(', ')}). Please choose one.`
      : 'No specific account identified. Please select an account before saving.';
  }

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
        reject(new Error('Google Sign-In script did not load. Check your internet connection or ad-blocker.'));
        return;
      }
      const effectiveClientId = (clientId || DEFAULT_GOOGLE_CLIENT_ID || '').trim();
      if (!effectiveClientId) {
        reject(new Error('Please enter a valid Google OAuth Web Client ID first.'));
        return;
      }

      const scope =
        storageMode === 'dedicatedFolder'
          ? 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email'
          : 'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email';

      this.tokenClient = gis.initTokenClient({
        client_id: effectiveClientId,
        scope,
        callback: (resp) => {
          if (!resp || resp.error) {
            const msg = resp?.error_description || resp?.error || 'Google sign-in was cancelled or denied.';
            reject(new Error(msg));
            return;
          }
          this.accessToken = resp.access_token;
          this.tokenExpiresAt = Date.now() + (Number(resp.expires_in) || 3600) * 1000;
          resolve(this.accessToken);
        },
        error_callback: (err) => {
          reject(new Error(err?.message || 'Could not start Google OAuth popup.'));
        },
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
      const err = new Error('Google session expired. Please reconnect your Google account.');
      err.code = 'TOKEN_EXPIRED';
      throw err;
    }
    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        ...(options.headers || {}),
      },
    });
    if (res.status === 401 || res.status === 403) {
      this.accessToken = '';
      const err = new Error('Google Drive permission expired or was revoked. Please sign in again.');
      err.code = 'AUTH_ERROR';
      throw err;
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Google Drive API error (${res.status}): ${text || res.statusText}`);
    }
    return res;
  },

  async ensureAppFolderId() {
    const q = encodeURIComponent(
      `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
    );
    const searchRes = await this.apiFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`);
    const searchJson = await searchRes.json();
    if (searchJson.files && searchJson.files.length > 0) {
      return searchJson.files[0].id;
    }

    const createRes = await this.apiFetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    });
    const created = await createRes.json();
    return created.id;
  },

  async findDataFile(storageMode) {
    if (storageMode === 'appDataFolder') {
      const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and trashed=false`);
      const res = await this.apiFetch(
        `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)`
      );
      const json = await res.json();
      return json.files?.[0] || null;
    }

    const folderId = await this.ensureAppFolderId();
    const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and '${folderId}' in parents and trashed=false`);
    const res = await this.apiFetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)`
    );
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
    let fileId = existingFileId;

    if (!fileId) {
      const found = await this.findDataFile(storageMode);
      fileId = found?.id || null;
    }

    if (!fileId) {
      const metadata = {
        name: DRIVE_FILE_NAME,
        mimeType: 'application/json',
        ...(storageMode === 'appDataFolder'
          ? { parents: ['appDataFolder'] }
          : { parents: [await this.ensureAppFolderId()] }),
      };
      const createRes = await this.apiFetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metadata),
      });
      const created = await createRes.json();
      fileId = created.id;
    }

    const uploadRes = await this.apiFetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: cleanPayload,
      }
    );
    const updated = await uploadRes.json();
    return { fileId: updated.id || fileId, modifiedTime: updated.modifiedTime || new Date().toISOString() };
  },

  disconnect() {
    const tokenToRevoke = this.accessToken;
    this.accessToken = '';
    this.tokenExpiresAt = 0;
    if (tokenToRevoke && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(tokenToRevoke, () => {});
    }
  },
};

/* ============================================================================
5. MAIN APP COMPONENT
   ============================================================================ */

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

  const [driveConfig, setDriveConfig] = useState(() => ({
    clientId:
      (typeof window !== 'undefined' && window.localStorage?.getItem(CLIENT_ID_STORAGE_KEY)) ||
      DEFAULT_GOOGLE_CLIENT_ID,
    storageMode: 'appDataFolder',
    connected: false,
    userEmail: '',
    fileId: null,
    lastSyncedAt: null,
    remoteLastModified: null,
  }));

  const theme = ACCENT_THEMES[data.preferences.accentColor] || ACCENT_THEMES.indigo;
  const isDark = data.preferences.theme === 'dark';
  const cur = data.preferences.currency || 'INR';

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev));
    }, 3500);
  }, []);

  const fmt = useCallback((paise, compact = false) => {
    if (privacyHide) return '••••••';
    return formatMoney(paise, cur, compact);
  }, [cur, privacyHide]);

  const createBackupSnapshot = useCallback((label = 'Manual Backup') => {
    setData((prev) => {
      const snap = {
        id: uid('bkp'),
        label,
        createdAt: new Date().toISOString(),
        txCount: prev.transactions.length,
        payload: JSON.stringify({ ...prev, backups: [] }),
      };
      return { ...prev, backups: [snap, ...(prev.backups || [])].slice(0, 10) };
    });
  }, []);

  /* Sign in & load/create user's Google Drive workspace (used on front page & Settings) */
  const connectGoogleDrive = useCallback(async (customPrefs = null) => {
    setAuthBusy(true);
    try {
      if (!navigator.onLine) {
        throw new Error('You are currently offline. Reconnect to the internet before signing in to Google Drive.');
      }
      const token = await googleDriveClient.requestAccessToken({
        clientId: driveConfig.clientId || DEFAULT_GOOGLE_CLIENT_ID,
        storageMode: driveConfig.storageMode,
        prompt: 'consent',
      });
      const email = await googleDriveClient.fetchUserEmail(token);
      const remote = await googleDriveClient.loadWorkspace(driveConfig.storageMode);

      if (remote?.workspace && remote.workspace.schemaVersion) {
        const mergedPrefs = customPrefs
          ? { ...remote.workspace.preferences, ...customPrefs, onboardingComplete: true }
          : { ...remote.workspace.preferences, onboardingComplete: true };
        setData({
          ...remote.workspace,
          isDemoMode: false,
          preferences: mergedPrefs,
        });
        setDriveConfig((p) => ({
          ...p,
          connected: true,
          userEmail: email,
          fileId: remote.fileId,
          lastSyncedAt: remote.modifiedTime || new Date().toISOString(),
          remoteLastModified: remote.workspace.lastModified || remote.modifiedTime || null,
        }));
        notify(`Signed in as ${email || 'Google Account'} • Loaded Drive data`);
      } else {
        const freshOrCurrent = customPrefs
          ? createEmptyWorkspace({ ...customPrefs, onboardingComplete: true, autoSync: true })
          : {
              ...data,
              isDemoMode: false,
              preferences: { ...data.preferences, onboardingComplete: true, autoSync: true },
            };
        const saved = await googleDriveClient.saveWorkspace(freshOrCurrent, driveConfig.storageMode, null);
        setData(freshOrCurrent);
        setDriveConfig((p) => ({
          ...p,
          connected: true,
          userEmail: email,
          fileId: saved.fileId,
          lastSyncedAt: saved.modifiedTime,
          remoteLastModified: freshOrCurrent.lastModified,
        }));
        notify(`Signed in as ${email || 'Google Account'} • Drive workspace ready`);
      }

      if (driveConfig.clientId) {
        window.localStorage?.setItem(CLIENT_ID_STORAGE_KEY, driveConfig.clientId.trim());
      }
    } catch (err) {
      notify(err.message || 'Google sign-in failed.', 'error');
    } finally {
      setAuthBusy(false);
    }
  }, [data, driveConfig.clientId, driveConfig.storageMode, notify]);

  /* Auto-sync to Google Drive when enabled, connected, and online */
  const skipNextAutoSync = useRef(true);
  useEffect(() => {
    if (skipNextAutoSync.current) {
      skipNextAutoSync.current = false;
      return;
    }
    if (!driveConfig.connected || !data.preferences.autoSync || !isOnline || !googleDriveClient.hasValidToken()) {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const payloadToSave = { ...data, isDemoMode: false };
        const saved = await googleDriveClient.saveWorkspace(payloadToSave, driveConfig.storageMode, driveConfig.fileId || null);
        setDriveConfig((p) => ({
          ...p,
          fileId: saved.fileId,
          lastSyncedAt: saved.modifiedTime,
          remoteLastModified: payloadToSave.lastModified,
        }));
      } catch (err) {
        if (err.code === 'TOKEN_EXPIRED' || err.code === 'AUTH_ERROR') {
          setDriveConfig((p) => ({ ...p, connected: false }));
          notify('Google Drive session expired. Click Sync Now or reconnect in Settings.', 'error');
        }
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [data, driveConfig.connected, driveConfig.storageMode, driveConfig.fileId, isOnline, notify]);

  const balances = useMemo(
    () => computeAccountBalances(data.accounts, data.transactions),
    [data.accounts, data.transactions]
  );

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

    const availableMoney = cash + bank + wallets;
    const totalAssets = availableMoney + totalInvestments;
    const totalLiabilities = ccOutstanding + totalLoans;
    const netWorth = totalAssets - totalLiabilities;

    const currentMonth = getMonthKey(todayISO());
    let mIncome = 0, mExpense = 0, mInvestment = 0;
    for (const tx of data.transactions) {
      if (getMonthKey(tx.date) !== currentMonth) continue;
      if (tx.type === 'income' || tx.type === 'interest' || tx.type === 'dividend') mIncome += tx.amount;
      else if (tx.type === 'expense') mExpense += tx.amount;
      else if (tx.type === 'refund') mExpense -= tx.amount;
      else if (tx.type === 'investment') mInvestment += tx.amount;
    }
    mExpense = Math.max(0, mExpense);
    const mSavings = mIncome - mExpense;
    const mNetCashFlow = mIncome - mExpense - mInvestment;
    const savingsRate = mIncome > 0 ? Math.round((mSavings / mIncome) * 100) : 0;

    return {
      cash, bank, wallets, ccOutstanding, totalInvestments,
      totalInvestedCost, totalLoans, availableMoney, totalAssets,
      totalLiabilities, netWorth, mIncome, mExpense, mInvestment,
      mSavings, mNetCashFlow, savingsRate, currentMonth
    };
  }, [data.accounts, data.transactions, data.investments, data.loans, balances]);

  const saveTransaction = useCallback((tx) => {
    setData((prev) => {
      const exists = prev.transactions.some((t) => t.id === tx.id);
      const updated = exists
        ? prev.transactions.map((t) => (t.id === tx.id ? tx : t))
        : [{ ...tx, id: tx.id || uid('tx') }, ...prev.transactions];
      return { ...prev, lastModified: new Date().toISOString(), transactions: updated };
    });
    notify(tx.id ? 'Transaction updated' : 'Transaction recorded');
  }, [notify]);

  const deleteTransaction = useCallback((txId) => {
    setConfirmDialog({
      title: 'Delete Transaction?',
      message: 'This will remove the transaction from your ledger and recalculate account balances.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          lastModified: new Date().toISOString(),
          transactions: prev.transactions.filter((t) => t.id !== txId)
        }));
        setConfirmDialog(null);
        notify('Transaction deleted', 'info');
      }
    });
  }, [notify]);

  const dueRecurringCount = useMemo(
    () => data.recurring.filter((r) => r.active && r.nextDueDate <= todayISO()).length,
    [data.recurring]
  );

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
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
          theme={theme}
          isOnline={isOnline}
          authBusy={authBusy}
          onGoogleSignIn={(prefs) => connectGoogleDrive(prefs)}
          onStartFresh={(prefs) => {
            setData(createEmptyWorkspace({ ...prefs, onboardingComplete: true, autoSync: true }));
            notify('Fresh workspace started');
          }}
          onLoadDemo={() => {
            setData(createDemoWorkspace());
            notify('Loaded Indian sample Demo Mode workspace');
          }}
        />
      </div>
    );
  }

  return (
    <div className={`${isDark ? 'dark' : ''} min-h-screen w-full`}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-200">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
          <div className="p-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ${theme.primary}`}>
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-bold text-base tracking-tight leading-none">LedgerFlow</h1>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Personal Finance</span>
              </div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? `${theme.soft} font-semibold`
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'recurring' && dueRecurringCount > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 text-[10px] rounded-full bg-amber-500 text-white font-bold">
                      {dueRecurringCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className={`px-3 py-2 rounded-xl text-xs flex items-center gap-2 ${
              !isOnline
                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                : driveConfig.connected
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
            }`}>
              {!isOnline ? <WifiOff className="w-3.5 h-3.5 shrink-0" /> : driveConfig.connected ? <Cloud className="w-3.5 h-3.5 shrink-0" /> : <CloudOff className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate font-medium">
                {!isOnline ? 'Offline — Not Syncing' : driveConfig.connected ? (driveConfig.userEmail || 'Drive Connected') : (data.isDemoMode ? 'Demo / Sandbox Mode' : 'Local Sandbox Mode')}
              </span>
            </div>
            <div className="flex items-center justify-between px-2 pt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                {data.preferences.displayName}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPrivacyHide(!privacyHide)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                  title={privacyHide ? 'Show amounts' : 'Hide amounts'}
                >
                  {privacyHide ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => setData((p) => ({
                    ...p, preferences: { ...p.preferences, theme: isDark ? 'light' : 'dark' }
                  }))}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                  title="Toggle Light/Dark mode"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${theme.primary}`}>
                    <Wallet className="w-4 h-4" />
                  </div>
                  <span className="font-bold">LedgerFlow</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => { setActiveNav(item.id); setMobileMenuOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium ${
                        active ? theme.soft : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {!isOnline && (
            <div className="bg-rose-600 text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>You are currently offline — changes won&apos;t get saved to Google Drive until your connection returns.</span>
            </div>
          )}

          <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h2 className="text-lg font-bold tracking-tight truncate">
                  {navItems.find((n) => n.id === activeNav)?.label}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                  {driveConfig.connected
                    ? `Google Drive (${driveConfig.userEmail}) • Auto-Sync ${data.preferences.autoSync ? 'ON' : 'OFF'}`
                    : data.isDemoMode
                    ? 'Demo Workspace (Sample Indian Data) • Sign in with Google or open Settings'
                    : `FY ${data.preferences.financialYear === 'apr-mar' ? 'April–March' : 'Jan–Dec'} • ${cur}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!driveConfig.connected && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => connectGoogleDrive()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  <Cloud className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              )}
              <button
                onClick={() => setPrivacyHide(!privacyHide)}
                className="sm:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                {privacyHide ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button
                onClick={() => { setEditingTx(null); setShowQuickAdd(true); }}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold shadow-sm transition-transform active:scale-95 ${theme.primary}`}
              >
                <Plus className="w-4 h-4" />
                Quick Add
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
            {(() => {
              switch (activeNav) {
                case 'dashboard':
                  return <DashboardView data={data} financials={financials} fmt={fmt} theme={theme} cur={cur} onNavigate={setActiveNav} />;
                case 'transactions':
                  return <TransactionsView data={data} fmt={fmt} theme={theme} onAdd={() => { setEditingTx(null); setShowQuickAdd(true); }} onEdit={(tx) => { setEditingTx(tx); setShowQuickAdd(true); }} onDelete={deleteTransaction} onDuplicate={(tx) => saveTransaction({ ...tx, id: uid('tx'), date: todayISO(), description: `${tx.description} (Copy)` })} />;
                case 'accounts':
                  return <AccountsView data={data} setData={setData} balances={balances} fmt={fmt} theme={theme} onSaveTx={saveTransaction} notify={notify} />;
                case 'cards':
                  return <CreditCardsView data={data} setData={setData} balances={balances} fmt={fmt} theme={theme} onSaveTx={saveTransaction} notify={notify} />;
                case 'investments':
                  return <InvestmentsView data={data} setData={setData} balances={balances} fmt={fmt} theme={theme} cur={cur} onSaveTx={saveTransaction} notify={notify} />;
                case 'budgets':
                  return <BudgetsView data={data} setData={setData} financials={financials} fmt={fmt} theme={theme} notify={notify} />;
                case 'recurring':
                  return <RecurringView data={data} setData={setData} fmt={fmt} theme={theme} onSaveTx={saveTransaction} notify={notify} />;
                case 'loans':
                  return <LoansView data={data} setData={setData} fmt={fmt} theme={theme} onSaveTx={saveTransaction} notify={notify} />;
                case 'reports':
                  return <ReportsView data={data} financials={financials} fmt={fmt} />;
                case 'networth':
                  return <NetWorthView financials={financials} fmt={fmt} />;
                case 'goals':
                  return <GoalsView data={data} setData={setData} fmt={fmt} theme={theme} notify={notify} />;
                case 'settings':
                  return (
                    <SettingsView
                      data={data} setData={setData} theme={theme} notify={notify}
                      isOnline={isOnline} authBusy={authBusy}
                      driveConfig={driveConfig} setDriveConfig={setDriveConfig}
                      onConnectDrive={() => connectGoogleDrive()}
                      onCreateBackup={createBackupSnapshot}
                      onLoadDemo={() => { setData(createDemoWorkspace()); notify('Demo workspace restored'); }}
                      onStartFresh={() => {
                        setConfirmDialog({
                          title: 'Clear Current Data & Start Fresh?',
                          message: 'This will open the front-page onboarding screen so you can sign in with Google or start a blank workspace.',
                          confirmLabel: 'Start Fresh',
                          onConfirm: () => {
                            setData(createEmptyWorkspace({ onboardingComplete: false }));
                            setConfirmDialog(null);
                          }
                        });
                      }}
                    />
                  );
                default:
                  return null;
              }
            })()}
          </main>
        </div>

        {/* Mobile Bottom Bar */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around">
          {[
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'transactions', label: 'Ledger', icon: ArrowLeftRight },
            { id: 'quickadd', label: 'Add', icon: Plus, isFab: true },
            { id: 'accounts', label: 'Accounts', icon: Landmark },
            { id: 'reports', label: 'Reports', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            if (item.isFab) {
              return (
                <button
                  key={item.id}
                  onClick={() => { setEditingTx(null); setShowQuickAdd(true); }}
                  className={`-mt-6 w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${theme.primary}`}
                >
                  <Plus className="w-6 h-6" />
                </button>
              );
            }
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
                  active ? theme.text : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Desktop Floating Quick Add */}
        <button
          onClick={() => { setEditingTx(null); setShowQuickAdd(true); }}
          className={`hidden lg:flex fixed bottom-6 right-6 z-40 items-center gap-2 px-5 py-3.5 rounded-2xl shadow-xl font-semibold text-sm transition-transform hover:scale-105 active:scale-95 ${theme.primary}`}
        >
          <Plus className="w-5 h-5" />
          Quick Add
        </button>

        {showQuickAdd && (
          <QuickAddModal
            data={data}
            editingTx={editingTx}
            theme={theme}
            cur={cur}
            onClose={() => { setShowQuickAdd(false); setEditingTx(null); }}
            onSave={(tx) => {
              saveTransaction(tx);
              setShowQuickAdd(false);
              setEditingTx(null);
            }}
          />
        )}

        {confirmDialog && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">{confirmDialog.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{confirmDialog.message}</p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setConfirmDialog(null)}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDialog.onConfirm}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white"
                >
                  {confirmDialog.confirmLabel || 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className="fixed top-20 right-4 z-[70]">
            <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : toast.type === 'info'
                ? 'bg-slate-800 text-white border-slate-700'
                : 'bg-emerald-600 text-white border-emerald-500'
            }`}>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {toast.message}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
6. SHARED UI PRIMITIVES & DASHBOARD
   ============================================================================ */

function Card({ children, className = '' }) {
  return (
    <div className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon, trend, tone = 'default' }) {
  const toneClasses = {
    default: 'text-slate-900 dark:text-slate-100',
    positive: 'text-emerald-600 dark:text-emerald-400',
    negative: 'text-rose-600 dark:text-rose-400',
    accent: 'text-indigo-600 dark:text-indigo-400',
  };
  return (
    <Card className="p-4 sm:p-5 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
        {Icon && (
          <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className={`text-xl sm:text-2xl font-bold tracking-tight ${toneClasses[tone] || toneClasses.default}`}>
        {value}
      </div>
      {(sub || trend) && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{sub}</span>
          {trend && <span className="font-semibold">{trend}</span>}
        </div>
      )}
    </Card>
  );
}

function DashboardView({ data, financials, fmt, theme, cur, onNavigate }) {
  const catChartData = useMemo(() => {
    const map = {};
    for (const tx of data.transactions) {
      if (getMonthKey(tx.date) !== financials.currentMonth) continue;
      if (tx.type !== 'expense' && tx.type !== 'refund') continue;
      const sign = tx.type === 'refund' ? -1 : 1;
      map[tx.categoryId] = (map[tx.categoryId] || 0) + sign * tx.amount;
    }
    return Object.entries(map)
      .filter(([, val]) => val > 0)
      .map(([catId, val]) => {
        const c = data.categories.find((x) => x.id === catId);
        return { name: c?.name || 'Other', value: fromPaise(val), color: c?.color || '#64748b' };
      })
      .sort((a, b) => b.value - a.value);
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
    return Object.values(months)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((m) => ({
        month: new Date(m.month + '-01T00:00:00').toLocaleString('en-IN', { month: 'short', year: '2-digit' }),
        Income: fromPaise(m.Income),
        Expenses: fromPaise(Math.max(0, m.Expenses)),
        Investments: fromPaise(m.Investments),
      }));
  }, [data.transactions]);

  const nwSeries = useMemo(() => {
    const base = fromPaise(financials.netWorth);
    return [
      { period: '3m ago', NetWorth: Math.round(base * 0.90) },
      { period: '2m ago', NetWorth: Math.round(base * 0.94) },
      { period: '1m ago', NetWorth: Math.round(base * 0.97) },
      { period: 'Current', NetWorth: Math.round(base) },
    ];
  }, [financials.netWorth]);

  const dueNowItems = useMemo(
    () => data.recurring.filter((r) => r.active && r.nextDueDate <= todayISO()).sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [data.recurring]
  );

  const upcomingItems = useMemo(
    () => data.recurring.filter((r) => r.active && r.nextDueDate > todayISO()).sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)).slice(0, 4),
    [data.recurring]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Net Worth" value={fmt(financials.netWorth)} sub="Assets minus Liabilities" icon={Wallet} tone={financials.netWorth >= 0 ? 'default' : 'negative'} />
        <StatCard label="Available Money" value={fmt(financials.availableMoney)} sub={`Cash ${fmt(financials.cash, true)} • Bank ${fmt(financials.bank, true)}`} icon={Landmark} />
        <StatCard label="Credit Card Due" value={fmt(financials.ccOutstanding)} sub="Current liability" icon={CreditCard} tone={financials.ccOutstanding > 0 ? 'negative' : 'positive'} />
        <StatCard label="Investments & FDs" value={fmt(financials.totalInvestments)} sub={`Cost: ${fmt(financials.totalInvestedCost, true)}`} icon={TrendingUp} tone="positive" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-sm sm:text-base">This Month Summary</h3>
          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
            Savings Rate: {financials.savingsRate}%
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Income</div>
            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{fmt(financials.mIncome)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Expenses (excl. SIP/Transfers)</div>
            <div className="text-lg font-bold text-rose-600 dark:text-rose-400">{fmt(financials.mExpense)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Investments / SIP</div>
            <div className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{fmt(financials.mInvestment)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Net Cash Flow</div>
            <div className={`text-lg font-bold ${financials.mNetCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {fmt(financials.mNetCashFlow)}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <Card className="p-4 sm:p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm sm:text-base">Income vs Expenses & Investments</h3>
            <button onClick={() => onNavigate('reports')} className={`text-xs font-semibold ${theme.text}`}>View Reports →</button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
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

        <Card className="p-4 sm:p-5">
          <h3 className="font-bold text-sm sm:text-base mb-4">Spending by Category</h3>
          {catChartData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-slate-400 text-sm text-center">
              <PiggyBank className="w-8 h-8 mb-2 opacity-50" />
              No expenses recorded this month
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={catChartData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={2}>
                      {catChartData.map((entry, idx) => (
                        <Cell key={entry.name} fill={entry.color || CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip formatter={(v) => formatMoney(toPaise(v), cur)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto">
                {catChartData.slice(0, 5).map((c) => (
                  <div key={c.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-semibold">{fmt(toPaise(c.value))}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm sm:text-base">Net Worth Trend</h3>
            <span className="text-[11px] text-slate-400">Est.</span>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={nwSeries}>
                <defs>
                  <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={theme.hex} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={theme.hex} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis hide />
                <RechartsTooltip formatter={(v) => formatMoney(toPaise(v), cur)} />
                <Area type="monotone" dataKey="NetWorth" stroke={theme.hex} strokeWidth={2.5} fill="url(#nwGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm sm:text-base">Budget Utilisation</h3>
            <button onClick={() => onNavigate('budgets')} className={`text-xs font-semibold ${theme.text}`}>Manage →</button>
          </div>
          <div className="space-y-3">
            {data.budgets.slice(0, 4).map((b) => {
              const cat = data.categories.find((c) => c.id === b.categoryId);
              const spent = Math.max(0, data.transactions
                .filter((t) => getMonthKey(t.date) === financials.currentMonth && t.categoryId === b.categoryId && (t.type === 'expense' || t.type === 'refund'))
                .reduce((s, t) => s + (t.type === 'refund' ? -t.amount : t.amount), 0));
              const pct = b.monthlyLimit > 0 ? Math.min(100, Math.round((spent / b.monthlyLimit) * 100)) : 0;
              return (
                <div key={b.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium truncate">{cat?.name || 'Budget'}</span>
                    <span className={pct >= 90 ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
                      {fmt(spent, true)} / {fmt(b.monthlyLimit, true)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm sm:text-base">
              {dueNowItems.length > 0 ? `Due for Approval (${dueNowItems.length})` : 'Upcoming Schedule'}
            </h3>
            <button onClick={() => onNavigate('recurring')} className={`text-xs font-semibold ${theme.text}`}>Review →</button>
          </div>
          <div className="space-y-2.5">
            {(dueNowItems.length > 0 ? dueNowItems : upcomingItems).slice(0, 4).map((r) => (
              <div key={r.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{r.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {r.nextDueDate <= todayISO() ? 'Due now' : `Next due ${formatDate(r.nextDueDate, data.preferences.dateFormat)}`}
                  </div>
                </div>
                <div className="text-xs font-bold shrink-0 ml-2">{fmt(r.amount)}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ============================================================================
7. TRANSACTIONS & QUICK ADD MODAL
   ============================================================================ */

function TransactionsView({ data, fmt, theme, onAdd, onEdit, onDelete, onDuplicate }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const perPage = 12;

  const filtered = useMemo(() => {
    return data.transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (accountFilter !== 'all' && tx.sourceAccountId !== accountFilter && tx.destAccountId !== accountFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          const cat = data.categories.find((c) => c.id === tx.categoryId)?.name.toLowerCase() || '';
          const match = (tx.description || '').toLowerCase().includes(q)
            || (tx.merchant || '').toLowerCase().includes(q)
            || cat.includes(q)
            || (tx.tags || []).some((t) => t.toLowerCase().includes(q));
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => sortDir === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  }, [data.transactions, data.categories, search, typeFilter, accountFilter, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  const exportCSV = () => {
    const header = ['Date', 'Type', 'Amount', 'Category', 'Account', 'Destination', 'Method', 'Merchant', 'Description'];
    const rows = filtered.map((t) => [
      t.date,
      t.type,
      fromPaise(t.amount).toFixed(2),
      data.categories.find((c) => c.id === t.categoryId)?.name || '',
      data.accounts.find((a) => a.id === t.sourceAccountId)?.name || '',
      data.accounts.find((a) => a.id === t.destAccountId)?.name || '',
      t.paymentMethod || '',
      `"${(t.merchant || '').replace(/"/g, '""')}"`,
      `"${(t.description || '').replace(/"/g, '""')}"`,
    ].join(','));
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledgerflow_transactions_${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search merchant, description, category, tag..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="all">All Types</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
            <option value="transfer">Transfer</option>
            <option value="investment">Investment / SIP</option>
            <option value="cc_payment">CC Bill Payment</option>
            <option value="loan_repayment">Loan Repayment</option>
            <option value="refund">Refund</option>
          </select>
          <select
            value={accountFilter}
            onChange={(e) => { setAccountFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="all">All Accounts</option>
            {data.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSortDir(sortDir === 'desc' ? 'asc' : 'desc')}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Date {sortDir === 'desc' ? '↓' : '↑'}
          </button>
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={onAdd}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Description / Merchant</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Account</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">No transactions match your filters.</td>
                </tr>
              ) : paged.map((tx) => {
                const cat = data.categories.find((c) => c.id === tx.categoryId);
                const src = data.accounts.find((a) => a.id === tx.sourceAccountId);
                const dst = data.accounts.find((a) => a.id === tx.destAccountId);
                const isPositive = tx.type === 'income' || tx.type === 'refund' || tx.type === 'interest' || tx.type === 'dividend';
                const isNeutral = tx.type === 'transfer' || tx.type === 'cc_payment' || tx.type === 'investment' || tx.type === 'loan_repayment';
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500">{formatDate(tx.date, data.preferences.dateFormat)}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-sm">{tx.description || tx.merchant || tx.type}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-2">
                        <span>{tx.merchant}</span>
                        {tx.paymentMethod && <span>• {tx.paymentMethod}</span>}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat?.color || '#64748b' }} />
                        {cat?.name || tx.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                      {src?.name || '-'}{dst ? ` → ${dst.name}` : ''}
                    </td>
                    <td className={`py-3 px-4 whitespace-nowrap text-right font-bold ${
                      isPositive ? 'text-emerald-600 dark:text-emerald-400' : isNeutral ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-slate-100'
                    }`}>
                      {isPositive ? '+' : isNeutral ? '' : '-'}{fmt(tx.amount)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => onDuplicate(tx)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Duplicate"><Copy className="w-3.5 h-3.5" /></button>
                        <button onClick={() => onEdit(tx)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => onDelete(tx.id)} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-500" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} of {filtered.length}</span>
            <div className="flex gap-1">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-2.5 py-1 rounded-lg border disabled:opacity-40">Prev</button>
              <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="px-2.5 py-1 rounded-lg border disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function QuickAddModal({ data, editingTx, theme, cur, onClose, onSave }) {
  const [nlInput, setNlInput] = useState('');
  const [nlNotice, setNlNotice] = useState('');
  const [form, setForm] = useState(() => editingTx ? {
    ...editingTx,
    amountStr: fromPaise(editingTx.amount).toString(),
  } : {
    type: 'expense',
    amountStr: '',
    date: todayISO(),
    categoryId: 'cat_groceries',
    sourceAccountId: data.preferences.defaultAccountId || data.accounts[0]?.id || '',
    destAccountId: '',
    paymentMethod: data.preferences.defaultPaymentMethod || 'UPI',
    merchant: '',
    description: '',
    notes: '',
  });

  const handleParseNL = () => {
    if (!nlInput.trim()) return;
    const parsed = parseNaturalLanguage(nlInput, data.accounts);
    setForm((prev) => ({
      ...prev,
      type: parsed.type,
      amountStr: parsed.amount > 0 ? fromPaise(parsed.amount).toString() : prev.amountStr,
      date: parsed.date,
      categoryId: parsed.categoryId || prev.categoryId,
      sourceAccountId: parsed.sourceAccountId || (parsed.ambiguousAccount ? '' : prev.sourceAccountId),
      destAccountId: parsed.destAccountId || '',
      paymentMethod: parsed.paymentMethod || prev.paymentMethod,
      description: parsed.description,
    }));
    setNlNotice(parsed.ambiguousAccount ? parsed.confidenceNote : 'Parsed! Please review and confirm below before saving.');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const paise = toPaise(form.amountStr);
    if (paise <= 0 || !form.sourceAccountId) return;
    onSave({
      id: editingTx?.id || uid('tx'),
      date: form.date,
      type: form.type,
      amount: paise,
      categoryId: form.categoryId,
      sourceAccountId: form.sourceAccountId,
      destAccountId: (form.type === 'transfer' || form.type === 'cc_payment') ? form.destAccountId : '',
      paymentMethod: form.paymentMethod,
      merchant: form.merchant,
      description: form.description || form.merchant,
      notes: form.notes,
      tags: editingTx?.tags || [],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-lg">{editingTx ? 'Edit Transaction' : 'Quick Add Transaction'}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!editingTx && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 space-y-2">
              <label className="text-xs font-semibold flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                Natural Language Entry
              </label>
              <div className="flex gap-2">
                <input
                  value={nlInput}
                  onChange={(e) => setNlInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleParseNL(); } }}
                  placeholder='e.g. "Spent 450 on dinner using HDFC credit card yesterday"'
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={handleParseNL}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}
                >
                  Parse
                </button>
              </div>
              {nlNotice && <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">{nlNotice}</p>}
            </div>
          )}

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {[
              { id: 'expense', label: 'Expense' },
              { id: 'income', label: 'Income' },
              { id: 'transfer', label: 'Transfer' },
              { id: 'investment', label: 'Invest' },
              { id: 'cc_payment', label: 'CC Bill' },
              { id: 'refund', label: 'Refund' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setForm((p) => ({ ...p, type: t.id }))}
                className={`py-2 px-1 rounded-xl text-xs font-semibold border transition-all ${
                  form.type === t.id ? `${theme.primary} border-transparent` : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Amount ({CURRENCIES[cur]?.symbol || cur})</label>
              <input
                type="number"
                step="0.01"
                required
                value={form.amountStr}
                onChange={(e) => setForm((p) => ({ ...p, amountStr: e.target.value }))}
                placeholder="0.00"
                className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-bold outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Date</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">
                {form.type === 'income' ? 'Deposit To Account' : 'Source Account'}
              </label>
              <select
                required
                value={form.sourceAccountId}
                onChange={(e) => setForm((p) => ({ ...p, sourceAccountId: e.target.value }))}
                className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="">Select Account...</option>
                {data.accounts.filter((a) => !a.archived).map((a) => (
                  <option key={a.id} value={a.id}>{a.name} ({a.type.replace('_', ' ')})</option>
                ))}
              </select>
            </div>
            {(form.type === 'transfer' || form.type === 'cc_payment') ? (
              <div>
                <label className="text-xs font-medium text-slate-500">Destination Account</label>
                <select
                  required
                  value={form.destAccountId}
                  onChange={(e) => setForm((p) => ({ ...p, destAccountId: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">Select Destination...</option>
                  {data.accounts.filter((a) => !a.archived && a.id !== form.sourceAccountId).map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="text-xs font-medium text-slate-500">Category</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.group})</option>)}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Merchant / Recipient</label>
              <input
                value={form.merchant}
                onChange={(e) => setForm((p) => ({ ...p, merchant: e.target.value }))}
                placeholder="e.g. BigBasket, Landlord"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Payment Method</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-500">Description / Notes</label>
            <input
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description"
              className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800">Cancel</button>
            <button type="submit" className={`px-5 py-2.5 rounded-xl text-sm font-semibold ${theme.primary}`}>
              {editingTx ? 'Save Changes' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
8. ACCOUNTS & RECONCILIATION (FIXED DEPOSITS MANAGED IN INVESTMENTS TAB)
   ============================================================================ */

function AccountsView({ data, setData, balances, fmt, theme, onSaveTx, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [reconcileAcc, setReconcileAcc] = useState(null);
  const [actualStr, setActualStr] = useState('');
  const [reason, setReason] = useState('Bank statement reconciliation');
  const [newAcc, setNewAcc] = useState({ name: '', type: 'savings', institution: '', openingBalance: '', notes: '' });

  const visibleAccounts = data.accounts.filter((a) => !a.archived && a.type !== 'fixed_deposit');

  const handleAddAccount = (e) => {
    e.preventDefault();
    if (!newAcc.name) return;
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      accounts: [...prev.accounts, {
        id: uid('acc'), name: newAcc.name, type: newAcc.type, institution: newAcc.institution,
        openingBalance: toPaise(newAcc.openingBalance), openingDate: todayISO(),
        currency: prev.preferences.currency, notes: newAcc.notes, archived: false
      }]
    }));
    setNewAcc({ name: '', type: 'savings', institution: '', openingBalance: '', notes: '' });
    setShowAdd(false);
    notify('Account added');
  };

  const handleReconcile = (e) => {
    e.preventDefault();
    if (!reconcileAcc) return;
    const ledgerBal = balances[reconcileAcc.id] || 0;
    const actualBal = toPaise(actualStr);
    const diff = actualBal - ledgerBal;
    if (diff === 0) {
      notify('Balances already match!');
      setReconcileAcc(null);
      return;
    }
    onSaveTx({
      id: uid('tx'),
      date: todayISO(),
      type: 'adjustment',
      amount: Math.abs(diff),
      direction: diff > 0 ? 'credit' : 'debit',
      categoryId: 'cat_adjustment',
      sourceAccountId: reconcileAcc.id,
      destAccountId: '',
      paymentMethod: 'Adjustment',
      merchant: 'Reconciliation Adjustment',
      description: reason || 'Manual balance reconciliation',
      notes: `Ledger: ${fromPaise(ledgerBal)}, Actual: ${fromPaise(actualBal)}`,
    });
    setReconcileAcc(null);
    setActualStr('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <p className="text-sm text-slate-500">
          Balances derive strictly from Opening Balance + Ledger. Fixed Deposits are tracked under <strong>Investments</strong> so they aren&apos;t duplicated here.
        </p>
        <button onClick={() => setShowAdd(!showAdd)} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>
          <Plus className="w-4 h-4" /> Add Account
        </button>
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleAddAccount} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-500">Account Name</label>
              <input required value={newAcc.name} onChange={(e) => setNewAcc({ ...newAcc, name: e.target.value })} placeholder="e.g. ICICI Savings" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Type</label>
              <select value={newAcc.type} onChange={(e) => setNewAcc({ ...newAcc, type: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="savings">Savings</option>
                <option value="current">Current</option>
                <option value="cash">Cash in Hand</option>
                <option value="wallet">Digital Wallet</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Institution</label>
              <input value={newAcc.institution} onChange={(e) => setNewAcc({ ...newAcc, institution: e.target.value })} placeholder="Optional" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Opening Balance</label>
              <input type="number" step="0.01" value={newAcc.openingBalance} onChange={(e) => setNewAcc({ ...newAcc, openingBalance: e.target.value })} placeholder="0.00" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Create</button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleAccounts.map((acc) => {
          const bal = balances[acc.id] || 0;
          const isCC = acc.type === 'credit_card';
          return (
            <Card key={acc.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">{acc.type.replace('_', ' ')}</span>
                  <h4 className="font-bold text-base mt-0.5">{acc.name}</h4>
                  <p className="text-xs text-slate-500">{acc.institution || 'Manual Account'}</p>
                </div>
                <Landmark className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <div className="text-xs text-slate-400">{isCC ? 'Current Outstanding' : 'Current Balance'}</div>
                <div className={`text-2xl font-bold ${isCC && bal > 0 ? 'text-rose-600' : ''}`}>{fmt(bal)}</div>
                <div className="text-[11px] text-slate-400 mt-1">Opening: {fmt(acc.openingBalance)}</div>
              </div>
              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => { setReconcileAcc(acc); setActualStr(fromPaise(bal).toString()); }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Scale className="w-3.5 h-3.5" /> Reconcile
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {reconcileAcc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-base">Reconcile: {reconcileAcc.name}</h3>
            <p className="text-xs text-slate-500">Current Ledger Balance: <strong>{fmt(balances[reconcileAcc.id] || 0)}</strong></p>
            <form onSubmit={handleReconcile} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-500">Actual Balance in Bank App</label>
                <input type="number" step="0.01" required value={actualStr} onChange={(e) => setActualStr(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500">Reason for Adjustment</label>
                <input value={reason} onChange={(e) => setReason(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setReconcileAcc(null)} className="px-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-800">Cancel</button>
                <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Create Adjustment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
9. CREDIT CARDS (BILLING CYCLE, DUE DATE, LIMIT & EXISTING CREDIT USED)
   ============================================================================ */

function CreditCardsView({ data, setData, balances, fmt, theme, onSaveTx, notify }) {
  const cards = data.accounts.filter((a) => a.type === 'credit_card' && !a.archived);
  const bankAccounts = data.accounts.filter((a) => (a.type === 'savings' || a.type === 'current') && !a.archived);
  const [showAddCard, setShowAddCard] = useState(false);
  const [cardForm, setCardForm] = useState({
    name: '',
    institution: '',
    creditLimitStr: '',
    usedCreditStr: '',
    cycleStartDay: 21,
    cycleEndDay: 20,
    dueDateDay: 10,
    notes: '',
  });

  const [payCard, setPayCard] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [fromBankId, setFromBankId] = useState(bankAccounts[0]?.id || '');

  const handleAddCard = (e) => {
    e.preventDefault();
    if (!cardForm.name.trim()) return;
    const usedPaise = toPaise(cardForm.usedCreditStr);
    const limitPaise = toPaise(cardForm.creditLimitStr);
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      accounts: [
        ...prev.accounts,
        {
          id: uid('acc_cc'),
          name: cardForm.name.trim(),
          type: 'credit_card',
          institution: cardForm.institution.trim() || 'Card Issuer',
          openingBalance: usedPaise,
          openingDate: todayISO(),
          currency: prev.preferences.currency,
          creditLimit: limitPaise,
          cycleStartDay: Number(cardForm.cycleStartDay) || 21,
          cycleEndDay: Number(cardForm.cycleEndDay) || 20,
          dueDateDay: Number(cardForm.dueDateDay) || 10,
          notes: cardForm.notes.trim(),
          archived: false,
        },
      ],
    }));
    setCardForm({ name: '', institution: '', creditLimitStr: '', usedCreditStr: '', cycleStartDay: 21, cycleEndDay: 20, dueDateDay: 10, notes: '' });
    setShowAddCard(false);
    notify('Credit card added with billing cycle & used credit');
  };

  const handlePayBill = (e) => {
    e.preventDefault();
    if (!payCard || !fromBankId) return;
    onSaveTx({
      id: uid('tx'),
      date: todayISO(),
      type: 'cc_payment',
      amount: toPaise(payAmount),
      categoryId: 'cat_cc_payment',
      sourceAccountId: fromBankId,
      destAccountId: payCard.id,
      paymentMethod: 'Net Banking',
      merchant: `${payCard.name} Bill Payment`,
      description: 'Credit card bill settlement (transfer, not expense)',
      notes: '',
    });
    setPayCard(null);
    notify('Bill payment recorded as liability settlement');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 text-xs text-indigo-800 dark:text-indigo-200 flex items-center gap-2 flex-1">
          <Info className="w-4 h-4 shrink-0" />
          <span><strong>Accounting Rule:</strong> Card purchases record expenses and raise liability. Paying the bill creates a settlement transfer—never double-counted as an expense.</span>
        </div>
        <button
          onClick={() => setShowAddCard((s) => !s)}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 ${theme.primary}`}
        >
          <Plus className="w-4 h-4" /> {showAddCard ? 'Close Form' : 'Add Credit Card'}
        </button>
      </div>

      {showAddCard && (
        <Card className="p-5">
          <form onSubmit={handleAddCard} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-500">Card Name *</label>
              <input required value={cardForm.name} onChange={(e) => setCardForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. ICICI Amazon Pay CC" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Issuing Bank</label>
              <input value={cardForm.institution} onChange={(e) => setCardForm((p) => ({ ...p, institution: e.target.value }))} placeholder="e.g. ICICI Bank" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Credit Limit *</label>
              <input type="number" step="0.01" required value={cardForm.creditLimitStr} onChange={(e) => setCardForm((p) => ({ ...p, creditLimitStr: e.target.value }))} placeholder="200000" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Credit Already Used (Opening Due)</label>
              <input type="number" step="0.01" value={cardForm.usedCreditStr} onChange={(e) => setCardForm((p) => ({ ...p, usedCreditStr: e.target.value }))} placeholder="0.00" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Billing Cycle Start Day (1–31)</label>
              <input type="number" min="1" max="31" required value={cardForm.cycleStartDay} onChange={(e) => setCardForm((p) => ({ ...p, cycleStartDay: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Billing Cycle End Day (Next Month)</label>
              <input type="number" min="1" max="31" required value={cardForm.cycleEndDay} onChange={(e) => setCardForm((p) => ({ ...p, cycleEndDay: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Bill Due Date (Day of Month)</label>
              <input type="number" min="1" max="31" required value={cardForm.dueDateDay} onChange={(e) => setCardForm((p) => ({ ...p, dueDateDay: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <button type="submit" className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${theme.primary}`}>
              Save Credit Card
            </button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.length === 0 ? (
          <Card className="p-8 text-center text-slate-400 col-span-full">No credit cards added yet. Click &quot;Add Credit Card&quot; above.</Card>
        ) : cards.map((card) => {
          const due = Math.max(0, balances[card.id] || 0);
          const limit = card.creditLimit || toPaise(200000);
          const avail = Math.max(0, limit - due);
          const util = limit > 0 ? Math.min(100, Math.round((due / limit) * 100)) : 0;
          const cStart = card.cycleStartDay || 21;
          const cEnd = card.cycleEndDay || 20;
          const cDue = card.dueDateDay || 10;
          return (
            <Card key={card.id} className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs text-slate-400">{card.institution}</span>
                  <h3 className="font-bold text-lg">{card.name}</h3>
                </div>
                <CreditCard className="w-6 h-6 text-slate-400" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">Outstanding Due</div>
                  <div className="text-xl font-bold text-rose-600">{fmt(due)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Available Credit</div>
                  <div className="text-xl font-bold text-emerald-600">{fmt(avail)}</div>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Credit Utilisation ({util}%)</span>
                  <span>Limit: {fmt(limit, true)}</span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${util > 70 ? 'bg-rose-500' : util > 30 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${util}%` }} />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                <span>Cycle: {cStart}th → {cEnd}th • Due: {cDue}th</span>
                <button
                  onClick={() => { setPayCard(card); setPayAmount(fromPaise(due).toString()); }}
                  className={`px-3.5 py-2 rounded-xl font-semibold text-xs ${theme.primary}`}
                >
                  Pay Bill
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {payCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold">Settle {payCard.name}</h3>
            <form onSubmit={handlePayBill} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-500">Pay From Bank Account</label>
                <select value={fromBankId} onChange={(e) => setFromBankId(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  {bankAccounts.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500">Amount (Supports Partial Payment)</label>
                <input type="number" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPayCard(null)} className="px-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-800">Cancel</button>
                <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Record Settlement</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
10. INVESTMENTS & FIXED DEPOSITS (UNIFIED + LINKABLE TO SIPs)
   ============================================================================ */

function InvestmentsView({ data, setData, balances, fmt, theme, cur, onSaveTx, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'mutual_fund',
    purchaseDate: todayISO(),
    investedStr: '',
    currentStr: '',
    unitsStr: '',
    interestRateStr: '',
    tenureMonthsStr: '12',
    maturityDate: addMonthsToISO(todayISO(), 12),
    sourceAccountId: '',
    createLinkedSip: false,
    sipAmountStr: '',
    sipDayOfMonth: 1,
    notes: '',
  });

  const fundingAccounts = data.accounts.filter((a) => !a.archived && a.type !== 'credit_card');

  const invested = data.investments.reduce((s, i) => s + (i.investedAmount || 0), 0);
  const current = data.investments.reduce((s, i) => s + (i.currentValue || 0), 0);
  const returns = current - invested;
  const retPct = invested > 0 ? ((returns / invested) * 100).toFixed(1) : '0.0';

  const allocData = useMemo(() => {
    const map = {};
    data.investments.forEach((i) => { map[i.type] = (map[i.type] || 0) + (i.currentValue || 0); });
    return Object.entries(map).map(([k, v], idx) => ({
      name: k === 'fixed_deposit' ? 'FIXED DEPOSIT' : k.replace('_', ' ').toUpperCase(),
      value: fromPaise(v),
      color: CHART_COLORS[idx % CHART_COLORS.length]
    }));
  }, [data.investments]);

  const handleAddInvestment = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const invPaise = toPaise(form.investedStr);
    const curPaise = form.currentStr.trim() !== '' ? toPaise(form.currentStr) : invPaise;
    const invId = uid('inv');
    const isFD = form.type === 'fixed_deposit';
    const startISO = form.purchaseDate || todayISO();
    const tenureMonths = Number(form.tenureMonthsStr) || 12;
    const computedMaturity = form.maturityDate || addMonthsToISO(startISO, tenureMonths);

    const newInv = {
      id: invId,
      name: form.name.trim(),
      type: form.type,
      purchaseDate: startISO,
      maturityDate: isFD ? computedMaturity : '',
      tenureMonths: isFD ? tenureMonths : null,
      interestRate: isFD ? (parseFloat(form.interestRateStr) || 0) : null,
      sourceAccountId: form.sourceAccountId || '',
      investedAmount: invPaise,
      currentValue: curPaise,
      units: parseFloat(form.unitsStr) || 0,
      realisedReturns: 0,
      notes: form.notes.trim(),
    };

    const newTransactions = [];
    if (form.sourceAccountId && invPaise > 0) {
      newTransactions.push({
        id: uid('tx'),
        date: startISO,
        type: 'investment',
        amount: invPaise,
        categoryId: 'cat_investment',
        sourceAccountId: form.sourceAccountId,
        destAccountId: '',
        paymentMethod: 'NEFT/IMPS',
        merchant: newInv.name,
        description: isFD ? `Fixed Deposit: ${newInv.name}` : `Investment: ${newInv.name}`,
        tags: isFD ? ['FD'] : ['Investment'],
        notes: '',
      });
    }

    const newRecurring = [];
    if (!isFD && form.createLinkedSip) {
      const sipPaise = toPaise(form.sipAmountStr) || invPaise;
      const dom = Math.max(1, Math.min(31, Number(form.sipDayOfMonth) || 1));
      newRecurring.push({
        id: uid('rec'),
        name: `${newInv.name} SIP`,
        type: 'investment',
        amount: sipPaise,
        categoryId: 'cat_investment',
        sourceAccountId: form.sourceAccountId || fundingAccounts[0]?.id || '',
        linkedInvestmentId: invId,
        frequency: 'monthly',
        dayOfMonth: dom,
        nextDueDate: initialDueDateForSchedule('monthly', todayISO(), dom),
        mode: 'confirm',
        active: true,
      });
    }

    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      investments: [newInv, ...prev.investments],
      transactions: [...newTransactions, ...prev.transactions],
      recurring: [...newRecurring, ...prev.recurring],
    }));

    setForm({
      name: '',
      type: 'mutual_fund',
      purchaseDate: todayISO(),
      investedStr: '',
      currentStr: '',
      unitsStr: '',
      interestRateStr: '',
      tenureMonthsStr: '12',
      maturityDate: addMonthsToISO(todayISO(), 12),
      sourceAccountId: '',
      createLinkedSip: false,
      sipAmountStr: '',
      sipDayOfMonth: 1,
      notes: '',
    });
    setShowAdd(false);
    notify(isFD ? 'Fixed Deposit added to Investments' : 'Investment added');
  };

  const handleDeleteInvestment = (id) => {
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      investments: prev.investments.filter((i) => i.id !== id),
      recurring: prev.recurring.map((r) => r.linkedInvestmentId === id ? { ...r, linkedInvestmentId: '' } : r),
    }));
    notify('Investment removed', 'info');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs sm:text-sm text-slate-500">
          Mutual funds, stocks, SIPs, and Fixed Deposits in one place. Selecting a source account deducts from that account without counting as consumption expense.
        </p>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold ${theme.primary}`}
        >
          <Plus className="w-4 h-4" /> {showAdd ? 'Close Form' : 'Add Investment / FD'}
        </button>
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleAddInvestment} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-500">Name *</label>
              <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Parag Parikh Flexi Cap or SBI FD" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Asset Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="mutual_fund">Mutual Fund</option>
                <option value="fixed_deposit">Fixed Deposit (FD)</option>
                <option value="stock">Stock / Equity</option>
                <option value="etf">ETF</option>
                <option value="bond">Bond / SGB</option>
                <option value="gold">Gold</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">{form.type === 'fixed_deposit' ? 'FD Start Date' : 'Purchase Date'}</label>
              <input
                type="date"
                value={form.purchaseDate}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  setForm((p) => ({
                    ...p,
                    purchaseDate: nextStart,
                    maturityDate: p.type === 'fixed_deposit' ? addMonthsToISO(nextStart, Number(p.tenureMonthsStr) || 12) : p.maturityDate,
                  }));
                }}
                className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500">{form.type === 'fixed_deposit' ? 'Deposit Principal *' : 'Invested Amount *'}</label>
              <input type="number" step="0.01" required value={form.investedStr} onChange={(e) => setForm((p) => ({ ...p, investedStr: e.target.value }))} placeholder="0.00" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500">Current Value (defaults to invested)</label>
              <input type="number" step="0.01" value={form.currentStr} onChange={(e) => setForm((p) => ({ ...p, currentStr: e.target.value }))} placeholder="Optional" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500">Source Account (optional deduction)</label>
              <select
                value={form.sourceAccountId}
                onChange={(e) => setForm((p) => ({ ...p, sourceAccountId: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="">Existing holding (do not deduct account)</option>
                {fundingAccounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} ({fmt(balances[a.id] || 0, true)})</option>
                ))}
              </select>
            </div>

            {form.type === 'fixed_deposit' ? (
              <>
                <div>
                  <label className="text-xs font-medium text-slate-500">Interest Rate (% p.a.)</label>
                  <input type="number" step="0.01" value={form.interestRateStr} onChange={(e) => setForm((p) => ({ ...p, interestRateStr: e.target.value }))} placeholder="7.25" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500">Tenure (Months)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.tenureMonthsStr}
                    onChange={(e) => {
                      const m = e.target.value;
                      setForm((p) => ({
                        ...p,
                        tenureMonthsStr: m,
                        maturityDate: addMonthsToISO(p.purchaseDate, Number(m) || 12),
                      }));
                    }}
                    className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500">Maturity Date</label>
                  <input type="date" value={form.maturityDate} onChange={(e) => setForm((p) => ({ ...p, maturityDate: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="text-xs font-medium text-slate-500">Units / Qty</label>
                  <input type="number" step="any" value={form.unitsStr} onChange={(e) => setForm((p) => ({ ...p, unitsStr: e.target.value }))} placeholder="0" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                </div>
                <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.createLinkedSip}
                      onChange={(e) => setForm((p) => ({ ...p, createLinkedSip: e.target.checked }))}
                    />
                    <span>Link a recurring monthly SIP to this investment</span>
                  </label>
                  {form.createLinkedSip && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="text-[11px] text-slate-500">Monthly SIP Amount</label>
                        <input type="number" step="0.01" value={form.sipAmountStr} onChange={(e) => setForm((p) => ({ ...p, sipAmountStr: e.target.value }))} placeholder={form.investedStr || '5000'} className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500">SIP Day of Month (1–31)</label>
                        <input type="number" min="1" max="31" value={form.sipDayOfMonth} onChange={(e) => setForm((p) => ({ ...p, sipDayOfMonth: e.target.value }))} className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-500">Notes</label>
              <input value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Folio, FD receipt #, or notes" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <button type="submit" className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${theme.primary}`}>
              Save
            </button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Invested / Principal" value={fmt(invested)} icon={PiggyBank} />
        <StatCard label="Current Value" value={fmt(current)} icon={TrendingUp} tone="positive" />
        <StatCard label="Unrealised Returns" value={`${returns >= 0 ? '+' : ''}${fmt(returns)}`} sub={`${retPct}% absolute return`} tone={returns >= 0 ? 'positive' : 'negative'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm">Holdings & Fixed Deposits</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Asset</th>
                  <th className="py-3 px-4 text-right">Invested</th>
                  <th className="py-3 px-4 text-right">Current Value</th>
                  <th className="py-3 px-4 text-right">Return</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.investments.length === 0 ? (
                  <tr><td colSpan={5} className="py-10 text-center text-slate-400">No investments or FDs yet. Click &quot;Add Investment / FD&quot; above.</td></tr>
                ) : data.investments.map((inv) => {
                  const gain = (inv.currentValue || 0) - (inv.investedAmount || 0);
                  const pct = inv.investedAmount > 0 ? ((gain / inv.investedAmount) * 100).toFixed(1) : '0.0';
                  const linkedSips = data.recurring.filter((r) => r.active && r.linkedInvestmentId === inv.id);
                  return (
                    <tr key={inv.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold">{inv.name}</div>
                        <div className="text-xs text-slate-400">
                          {inv.type === 'fixed_deposit'
                            ? `FD • ${inv.interestRate || 0}% p.a. • Matures ${formatDate(inv.maturityDate, data.preferences.dateFormat)}`
                            : `${inv.type.replace('_', ' ')} • ${inv.units || 0} units`}
                          {linkedSips.length > 0 && ` • Linked SIP (${linkedSips.length})`}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">{fmt(inv.investedAmount)}</td>
                      <td className="py-3 px-4 text-right font-bold">{fmt(inv.currentValue)}</td>
                      <td className={`py-3 px-4 text-right font-semibold ${gain >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {gain >= 0 ? '+' : ''}{pct}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button onClick={() => handleDeleteInvestment(inv.id)} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-500" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="font-bold text-sm mb-3">Asset Allocation</h3>
          <div className="h-52 w-full">
            {allocData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No allocation data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={allocData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72}>
                    {allocData.map((a) => <Cell key={a.name} fill={a.color} />)}
                  </Pie>
                  <RechartsTooltip formatter={(v) => formatMoney(toPaise(v), cur)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ============================================================================
11. BUDGETS (WITH OPTIONAL ROLLOVER CARRYOVER FROM PREVIOUS MONTH)
   ============================================================================ */

function BudgetsView({ data, setData, financials, fmt, theme, notify }) {
  const [catId, setCatId] = useState('cat_groceries');
  const [limitStr, setLimitStr] = useState('');
  const [rollover, setRollover] = useState(false);

  const addBudget = (e) => {
    e.preventDefault();
    if (!limitStr) return;
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      budgets: [
        ...prev.budgets.filter((b) => b.categoryId !== catId),
        { id: uid('bud'), categoryId: catId, monthlyLimit: toPaise(limitStr), rollover }
      ]
    }));
    setLimitStr('');
    setRollover(false);
    notify('Budget saved');
  };

  const prevMonth = prevMonthKey(financials.currentMonth);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <form onSubmit={addBudget} className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="text-xs font-medium text-slate-500">Category</label>
            <select value={catId} onChange={(e) => setCatId(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              {data.categories.filter((c) => c.type === 'expense').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="w-40">
            <label className="text-xs font-medium text-slate-500">Monthly Limit</label>
            <input type="number" step="0.01" required value={limitStr} onChange={(e) => setLimitStr(e.target.value)} placeholder="10000" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium pb-2 cursor-pointer">
            <input type="checkbox" checked={rollover} onChange={(e) => setRollover(e.target.checked)} />
            <span>Rollover unused</span>
          </label>
          <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Set Budget</button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.budgets.map((b) => {
          const cat = data.categories.find((c) => c.id === b.categoryId);
          const prevSpent = Math.max(0, data.transactions
            .filter((t) => getMonthKey(t.date) === prevMonth && t.categoryId === b.categoryId && (t.type === 'expense' || t.type === 'refund'))
            .reduce((s, t) => s + (t.type === 'refund' ? -t.amount : t.amount), 0));
          const carriedOver = b.rollover ? Math.max(0, b.monthlyLimit - prevSpent) : 0;
          const effectiveLimit = b.monthlyLimit + carriedOver;

          const spent = Math.max(0, data.transactions
            .filter((t) => getMonthKey(t.date) === financials.currentMonth && t.categoryId === b.categoryId && (t.type === 'expense' || t.type === 'refund'))
            .reduce((s, t) => s + (t.type === 'refund' ? -t.amount : t.amount), 0));
          const rem = effectiveLimit - spent;
          const pct = effectiveLimit > 0 ? Math.round((spent / effectiveLimit) * 100) : 0;
          return (
            <Card key={b.id} className="p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-base">{cat?.name || 'Category'}</h4>
                  <p className="text-xs text-slate-500">
                    Budget: {fmt(effectiveLimit)}{carriedOver > 0 ? ` (${fmt(b.monthlyLimit)} + ${fmt(carriedOver, true)} rollover)` : ''} • Spent: {fmt(spent)}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  pct >= 100 ? 'bg-rose-100 text-rose-700' : pct >= 80 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                }`}>{pct}%</span>
              </div>
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <div className="flex justify-between text-xs">
                <span className={rem < 0 ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
                  {rem >= 0 ? `Remaining: ${fmt(rem)}` : `Over budget by ${fmt(Math.abs(rem))}`}
                </span>
                {b.rollover && <span className="text-indigo-500 font-medium">Rollover Active</span>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
12. RECURRING TRANSACTIONS & SIPS (FIXED CALENDAR DAY + DUE DATE APPROVAL + LINKED INVESTMENT)
   ============================================================================ */

function RecurringView({ data, setData, fmt, theme, onSaveTx, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'investment',
    amountStr: '',
    categoryId: 'cat_investment',
    sourceAccountId: data.preferences.defaultAccountId || data.accounts[0]?.id || '',
    linkedInvestmentId: '',
    frequency: 'monthly',
    dayOfMonth: 1,
    startDate: todayISO(),
  });

  const today = todayISO();
  const dueItems = useMemo(
    () => data.recurring.filter((r) => r.active && r.nextDueDate <= today).sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [data.recurring, today]
  );
  const futureItems = useMemo(
    () => data.recurring.filter((r) => r.active && r.nextDueDate > today).sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [data.recurring, today]
  );

  const handleAddRecurring = (e) => {
    e.preventDefault();
    const paise = toPaise(form.amountStr);
    if (!form.name.trim() || paise <= 0) return;
    const defaultCat = form.type === 'investment'
      ? 'cat_investment'
      : form.type === 'loan_repayment'
      ? 'cat_loan_principal'
      : form.categoryId;
    const dom = Math.max(1, Math.min(31, Number(form.dayOfMonth) || 1));
    const nextDue = initialDueDateForSchedule(form.frequency, form.startDate || today, dom);

    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      recurring: [
        {
          id: uid('rec'),
          name: form.name.trim(),
          type: form.type,
          amount: paise,
          categoryId: defaultCat,
          sourceAccountId: form.sourceAccountId || prev.accounts[0]?.id || '',
          linkedInvestmentId: form.type === 'investment' ? (form.linkedInvestmentId || '') : '',
          frequency: form.frequency,
          dayOfMonth: dom,
          nextDueDate: nextDue,
          mode: 'confirm',
          active: true,
        },
        ...prev.recurring,
      ],
    }));

    setForm({
      name: '',
      type: 'investment',
      amountStr: '',
      categoryId: 'cat_investment',
      sourceAccountId: data.preferences.defaultAccountId || data.accounts[0]?.id || '',
      linkedInvestmentId: '',
      frequency: 'monthly',
      dayOfMonth: 1,
      startDate: todayISO(),
    });
    setShowAdd(false);
    notify(`Schedule created • Next due ${formatDate(nextDue, data.preferences.dateFormat)}`);
  };

  const confirmRecurring = (rec) => {
    onSaveTx({
      id: uid('tx'),
      date: rec.nextDueDate <= today ? rec.nextDueDate : today,
      type: rec.type,
      amount: rec.amount,
      categoryId: rec.categoryId,
      sourceAccountId: rec.sourceAccountId,
      paymentMethod: 'Auto-Debit',
      merchant: rec.name,
      description: `${rec.name} (Confirmed)`,
      recurringId: rec.id,
    });

    const nextDate = computeNextDueDate(rec.nextDueDate, rec.frequency, rec.dayOfMonth);
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      investments: rec.type === 'investment' && rec.linkedInvestmentId
        ? prev.investments.map((inv) => inv.id === rec.linkedInvestmentId
            ? {
                ...inv,
                investedAmount: (inv.investedAmount || 0) + rec.amount,
                currentValue: (inv.currentValue || 0) + rec.amount,
              }
            : inv)
        : prev.investments,
      recurring: prev.recurring.map((r) => r.id === rec.id ? { ...r, nextDueDate: nextDate } : r),
    }));
  };

  const skipRecurring = (rec) => {
    const nextDate = computeNextDueDate(rec.nextDueDate, rec.frequency, rec.dayOfMonth);
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      recurring: prev.recurring.map((r) => r.id === rec.id ? { ...r, nextDueDate: nextDate } : r),
    }));
    notify(`Skipped "${rec.name}" • Next due ${formatDate(nextDate, data.preferences.dateFormat)}`, 'info');
  };

  const deleteRecurring = (id) => {
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      recurring: prev.recurring.filter((r) => r.id !== id),
    }));
    notify('Schedule deleted', 'info');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200 flex-1">
          <strong>Confirmation Mode:</strong> Monthly SIPs run on your chosen calendar day (e.g. 1st or 15th) and only appear under <strong>Due for Approval</strong> on or after their due date. Linked SIPs automatically increase the linked investment.
        </div>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 ${theme.primary}`}
        >
          <Plus className="w-4 h-4" /> {showAdd ? 'Close Form' : 'Add SIP / Recurring'}
        </button>
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleAddRecurring} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-500">Schedule Name *</label>
              <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Nifty 50 Monthly SIP" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Type</label>
              <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="investment">Investment / SIP</option>
                <option value="expense">Expense / Bill</option>
                <option value="loan_repayment">Loan EMI</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Amount *</label>
              <input type="number" step="0.01" required value={form.amountStr} onChange={(e) => setForm((p) => ({ ...p, amountStr: e.target.value }))} placeholder="0.00" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Frequency</label>
              <select value={form.frequency} onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="monthly">Monthly (Fixed Day)</option>
                <option value="quarterly">Quarterly</option>
                <option value="half_yearly">Half-Yearly</option>
                <option value="yearly">Yearly</option>
                <option value="weekly">Weekly</option>
                <option value="daily">Daily</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Day of Month (1–31)</label>
              <input type="number" min="1" max="31" value={form.dayOfMonth} onChange={(e) => setForm((p) => ({ ...p, dayOfMonth: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Source Account</label>
              <select value={form.sourceAccountId} onChange={(e) => setForm((p) => ({ ...p, sourceAccountId: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {data.accounts.filter((a) => !a.archived).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            {form.type === 'investment' && (
              <div>
                <label className="text-xs font-medium text-slate-500">Link to Investment</label>
                <select value={form.linkedInvestmentId} onChange={(e) => setForm((p) => ({ ...p, linkedInvestmentId: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  <option value="">None (Standalone SIP)</option>
                  {data.investments.filter((i) => i.type !== 'fixed_deposit').map((inv) => (
                    <option key={inv.id} value={inv.id}>{inv.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className={`${form.type === 'investment' ? 'sm:col-span-2 lg:col-span-4' : 'sm:col-span-1'} flex justify-end`}>
              <button type="submit" className={`px-5 py-2.5 rounded-xl text-sm font-semibold ${theme.primary}`}>Save Schedule</button>
            </div>
          </form>
        </Card>
      )}

      {/* Due for Approval (Only items with nextDueDate <= today) */}
      <div className="space-y-3">
        <h3 className="font-bold text-sm uppercase tracking-wider text-amber-600 dark:text-amber-400">
          Due for Approval ({dueItems.length})
        </h3>
        {dueItems.length === 0 ? (
          <Card className="p-5 text-xs text-slate-400">
            No items are due for approval today ({formatDate(today, data.preferences.dateFormat)}). Schedules due on future dates appear below.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dueItems.map((r) => {
              const linkedInv = data.investments.find((i) => i.id === r.linkedInvestmentId);
              return (
                <Card key={r.id} className="p-5 space-y-3 border-amber-400 dark:border-amber-700">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[11px] uppercase font-semibold text-amber-600">
                        {r.frequency} (Day {r.dayOfMonth || '—'}) • Due {formatDate(r.nextDueDate, data.preferences.dateFormat)}
                      </span>
                      <h4 className="font-bold text-base">{r.name}</h4>
                      {linkedInv && <p className="text-xs text-emerald-600 dark:text-emerald-400">Linked to: {linkedInv.name}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-lg font-bold">{fmt(r.amount)}</div>
                      <button onClick={() => deleteRecurring(r.id)} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-400" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button onClick={() => confirmRecurring(r)} className={`flex-1 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>Confirm & Record</button>
                    <button onClick={() => skipRecurring(r)} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800">Skip</button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Upcoming Schedule (Future dates > today) */}
      <div className="space-y-3">
        <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">
          Upcoming Schedule ({futureItems.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {futureItems.map((r) => {
            const linkedInv = data.investments.find((i) => i.id === r.linkedInvestmentId);
            return (
              <Card key={r.id} className="p-5 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[11px] uppercase font-semibold text-slate-400">
                      {r.frequency} (Day {r.dayOfMonth || '—'}) • Next Due {formatDate(r.nextDueDate, data.preferences.dateFormat)}
                    </span>
                    <h4 className="font-bold text-base">{r.name}</h4>
                    {linkedInv && <p className="text-xs text-slate-500">Linked to: {linkedInv.name}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-lg font-bold">{fmt(r.amount)}</div>
                    <button onClick={() => deleteRecurring(r.id)} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-400" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
13. LOANS & LIABILITIES (WITH + ADD LOAN & RECORD EMI SPLIT)
   ============================================================================ */

function LoansView({ data, setData, fmt, theme, onSaveTx, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'personal',
    principalStr: '',
    outstandingStr: '',
    interestRateStr: '',
    emiStr: '',
    nextDueDate: todayISO(),
    notes: '',
  });

  const [emiLoan, setEmiLoan] = useState(null);
  const [principalPaidStr, setPrincipalPaidStr] = useState('');
  const [interestPaidStr, setInterestPaidStr] = useState('');
  const [payAccountId, setPayAccountId] = useState(data.accounts.find((a) => !a.archived && a.type !== 'credit_card')?.id || '');

  const totalOut = data.loans.reduce((s, l) => s + (l.outstanding || 0), 0);

  const handleAddLoan = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const origPaise = toPaise(form.principalStr);
    const outPaise = form.outstandingStr.trim() !== '' ? toPaise(form.outstandingStr) : origPaise;

    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      loans: [
        {
          id: uid('loan'),
          name: form.name.trim(),
          type: form.type,
          principal: origPaise,
          outstanding: outPaise,
          interestRate: parseFloat(form.interestRateStr) || 0,
          emi: toPaise(form.emiStr),
          startDate: todayISO(),
          nextDueDate: form.nextDueDate || todayISO(),
          notes: form.notes.trim(),
          repayments: [],
        },
        ...prev.loans,
      ],
    }));
    setForm({ name: '', type: 'personal', principalStr: '', outstandingStr: '', interestRateStr: '', emiStr: '', nextDueDate: todayISO(), notes: '' });
    setShowAdd(false);
    notify('Loan / liability record added');
  };

  const handleRecordEmi = (e) => {
    e.preventDefault();
    if (!emiLoan) return;
    const pPaid = Math.max(0, toPaise(principalPaidStr));
    const iPaid = Math.max(0, toPaise(interestPaidStr));
    if (pPaid === 0 && iPaid === 0) return;

    if (pPaid > 0) {
      onSaveTx({
        id: uid('tx'),
        date: todayISO(),
        type: 'loan_repayment',
        amount: pPaid,
        categoryId: 'cat_loan_principal',
        sourceAccountId: payAccountId,
        destAccountId: '',
        paymentMethod: 'Auto-Debit',
        merchant: emiLoan.name,
        description: `${emiLoan.name} — Principal Repayment`,
        notes: '',
      });
    }
    if (iPaid > 0) {
      onSaveTx({
        id: uid('tx'),
        date: todayISO(),
        type: 'expense',
        amount: iPaid,
        categoryId: 'cat_interest',
        sourceAccountId: payAccountId,
        destAccountId: '',
        paymentMethod: 'Auto-Debit',
        merchant: emiLoan.name,
        description: `${emiLoan.name} — Interest Portion`,
        notes: '',
      });
    }

    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      loans: prev.loans.map((l) => l.id === emiLoan.id
        ? {
            ...l,
            outstanding: Math.max(0, (l.outstanding || 0) - pPaid),
            nextDueDate: computeNextDueDate(l.nextDueDate || todayISO(), 'monthly'),
          }
        : l),
    }));

    setEmiLoan(null);
    setPrincipalPaidStr('');
    setInterestPaidStr('');
    notify('EMI recorded: principal reduced & interest logged separately');
  };

  const handleDeleteLoan = (id) => {
    setData((prev) => ({ ...prev, lastModified: new Date().toISOString(), loans: prev.loans.filter((l) => l.id !== id) }));
    notify('Loan record removed', 'info');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs sm:text-sm text-slate-500">Principal payments reduce liabilities; interest counts separately as expense.</p>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold ${theme.primary}`}
        >
          <Plus className="w-4 h-4" /> {showAdd ? 'Close Form' : 'Add Loan'}
        </button>
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleAddLoan} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-500">Loan Name *</label>
              <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Home Loan or Borrowed from Friend" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Loan Type</label>
              <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="home">Home Loan</option>
                <option value="car">Car Loan</option>
                <option value="personal">Personal Loan</option>
                <option value="education">Education Loan</option>
                <option value="borrowed">Borrowed from Others</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Original Principal *</label>
              <input type="number" step="0.01" required value={form.principalStr} onChange={(e) => setForm((p) => ({ ...p, principalStr: e.target.value }))} placeholder="0.00" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Outstanding Principal (defaults to original)</label>
              <input type="number" step="0.01" value={form.outstandingStr} onChange={(e) => setForm((p) => ({ ...p, outstandingStr: e.target.value }))} placeholder="Optional" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Interest Rate (% p.a.)</label>
              <input type="number" step="0.01" value={form.interestRateStr} onChange={(e) => setForm((p) => ({ ...p, interestRateStr: e.target.value }))} placeholder="0.00" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Monthly EMI</label>
              <input type="number" step="0.01" value={form.emiStr} onChange={(e) => setForm((p) => ({ ...p, emiStr: e.target.value }))} placeholder="0.00" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Next Due Date</label>
              <input type="date" value={form.nextDueDate} onChange={(e) => setForm((p) => ({ ...p, nextDueDate: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <button type="submit" className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${theme.primary}`}>Save Loan</button>
          </form>
        </Card>
      )}

      <StatCard label="Total Loan Principal Outstanding" value={fmt(totalOut)} icon={HandCoins} tone={totalOut > 0 ? 'negative' : 'positive'} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.loans.length === 0 ? (
          <Card className="p-8 text-center text-slate-400 col-span-full">No loans recorded yet. Click &quot;Add Loan&quot; above.</Card>
        ) : data.loans.map((loan) => {
          const paid = Math.max(0, (loan.principal || 0) - (loan.outstanding || 0));
          const pct = loan.principal > 0 ? Math.min(100, Math.round((paid / loan.principal) * 100)) : 0;
          return (
            <Card key={loan.id} className="p-5 space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-xs uppercase text-slate-400 font-semibold">{loan.type} loan • {loan.interestRate || 0}% p.a.</span>
                  <h4 className="font-bold text-lg">{loan.name}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="text-xs text-slate-400">EMI</div>
                    <div className="font-bold">{fmt(loan.emi)}</div>
                  </div>
                  <button onClick={() => handleDeleteLoan(loan.id)} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-400" title="Delete Loan">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-xs text-slate-400 block">Outstanding</span><strong>{fmt(loan.outstanding)}</strong></div>
                <div><span className="text-xs text-slate-400 block">Original Principal</span><strong>{fmt(loan.principal)}</strong></div>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-xs text-slate-500 flex items-center justify-between pt-1">
                <span>{pct}% repaid • Due {formatDate(loan.nextDueDate, data.preferences.dateFormat)}</span>
                <button
                  onClick={() => {
                    setEmiLoan(loan);
                    const totalEmi = fromPaise(loan.emi || 0);
                    const estInterest = Number((totalEmi * ((loan.interestRate || 0) / 100) / 12).toFixed(2));
                    const estPrincipal = Math.max(0, Number((totalEmi - estInterest).toFixed(2)));
                    setPrincipalPaidStr(estPrincipal > 0 ? String(estPrincipal) : '');
                    setInterestPaidStr(estInterest > 0 ? String(estInterest) : '');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${theme.primary}`}
                >
                  Record EMI
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {emiLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-bold">Record Repayment: {emiLoan.name}</h3>
            <form onSubmit={handleRecordEmi} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-500">Pay From Account</label>
                <select value={payAccountId} onChange={(e) => setPayAccountId(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  {data.accounts.filter((a) => !a.archived && a.type !== 'credit_card').map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-500">Principal Paid</label>
                  <input type="number" step="0.01" value={principalPaidStr} onChange={(e) => setPrincipalPaidStr(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500">Interest Paid</label>
                  <input type="number" step="0.01" value={interestPaidStr} onChange={(e) => setInterestPaidStr(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEmiLoan(null)} className="px-4 py-2 rounded-xl text-sm bg-slate-100 dark:bg-slate-800">Cancel</button>
                <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Save Repayment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
14. REPORTS, NET WORTH & GOALS (WITH GOAL CREATION & CONTRIBUTION)
   ============================================================================ */

function ReportsView({ data, financials, fmt }) {
  const avgDailySpend = useMemo(() => {
    const day = Math.max(1, new Date().getDate());
    return Math.round(financials.mExpense / day);
  }, [financials.mExpense]);

  const projectedMonthExpense = avgDailySpend * 30;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Avg Daily Spend (MTD)" value={fmt(avgDailySpend)} sub="Actual recorded data" />
        <StatCard label="Est. Monthly Spend" value={fmt(projectedMonthExpense)} sub="Estimate based on run-rate" tone="accent" />
        <StatCard label="Savings Rate" value={`${financials.savingsRate}%`} sub="(Income - Expense) / Income" tone="positive" />
        <StatCard label="Financial Year" value={data.preferences.financialYear === 'apr-mar' ? 'Apr–Mar' : 'Jan–Dec'} sub="Configurable in Settings" />
      </div>
      <Card className="p-5">
        <h3 className="font-bold text-base mb-2">Cash Flow Statement (This Month)</h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          <div className="py-2.5 flex justify-between"><span>Total Inflow (Income / Interest / Dividends)</span><span className="font-bold text-emerald-600">{fmt(financials.mIncome)}</span></div>
          <div className="py-2.5 flex justify-between"><span>Total Consumption Expenses (net of refunds)</span><span className="font-bold text-rose-600">-{fmt(financials.mExpense)}</span></div>
          <div className="py-2.5 flex justify-between"><span>Investment / SIP Allocations</span><span className="font-bold text-indigo-600">-{fmt(financials.mInvestment)}</span></div>
          <div className="py-3 flex justify-between font-bold text-base"><span>Net Cash Surplus</span><span>{fmt(financials.mNetCashFlow)}</span></div>
        </div>
      </Card>
    </div>
  );
}

function NetWorthView({ financials, fmt }) {
  const assets = [
    { label: 'Cash in Hand', value: financials.cash },
    { label: 'Bank Accounts', value: financials.bank },
    { label: 'Digital Wallets', value: financials.wallets },
    { label: 'Investments & Fixed Deposits', value: financials.totalInvestments },
  ];
  const liabilities = [
    { label: 'Credit Card Outstanding', value: financials.ccOutstanding },
    { label: 'Loans Outstanding', value: financials.totalLoans },
  ];
  return (
    <div className="space-y-4">
      <Card className="p-6 text-center space-y-1">
        <span className="text-xs uppercase font-semibold tracking-wider text-slate-400">Current Net Worth</span>
        <div className="text-4xl font-extrabold tracking-tight">{fmt(financials.netWorth)}</div>
        <p className="text-xs text-slate-500">Total Assets ({fmt(financials.totalAssets)}) − Total Liabilities ({fmt(financials.totalLiabilities)})</p>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h3 className="font-bold text-emerald-600">Assets Breakdown</h3>
          {assets.map((a) => (
            <div key={a.label} className="flex justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
              <span>{a.label}</span>
              <span className="font-bold">{fmt(a.value)}</span>
            </div>
          ))}
        </Card>
        <Card className="p-5 space-y-3">
          <h3 className="font-bold text-rose-600">Liabilities Breakdown</h3>
          {liabilities.map((l) => (
            <div key={l.label} className="flex justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
              <span>{l.label}</span>
              <span className="font-bold">{fmt(l.value)}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function GoalsView({ data, setData, fmt, theme, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', targetStr: '', savedStr: '', targetDate: addMonthsToISO(todayISO(), 12) });

  const handleAddGoal = (e) => {
    e.preventDefault();
    if (!form.name.trim() || toPaise(form.targetStr) <= 0) return;
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      goals: [
        {
          id: uid('goal'),
          name: form.name.trim(),
          targetAmount: toPaise(form.targetStr),
          currentSaved: toPaise(form.savedStr),
          targetDate: form.targetDate || addMonthsToISO(todayISO(), 12),
          linkedAccountId: '',
        },
        ...prev.goals,
      ],
    }));
    setForm({ name: '', targetStr: '', savedStr: '', targetDate: addMonthsToISO(todayISO(), 12) });
    setShowAdd(false);
    notify('Financial goal added');
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setShowAdd((s) => !s)} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold ${theme.primary}`}>
          <Plus className="w-4 h-4" /> {showAdd ? 'Close Form' : 'Add Goal'}
        </button>
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleAddGoal} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="text-xs font-medium text-slate-500">Goal Name *</label>
              <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Emergency Fund" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Target Amount *</label>
              <input type="number" step="0.01" required value={form.targetStr} onChange={(e) => setForm((p) => ({ ...p, targetStr: e.target.value }))} placeholder="300000" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Saved So Far</label>
              <input type="number" step="0.01" value={form.savedStr} onChange={(e) => setForm((p) => ({ ...p, savedStr: e.target.value }))} placeholder="0.00" className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Target Date</label>
              <input type="date" value={form.targetDate} onChange={(e) => setForm((p) => ({ ...p, targetDate: e.target.value }))} className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <button type="submit" className={`px-4 py-2 rounded-xl text-sm font-semibold ${theme.primary}`}>Create Goal</button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.goals.map((g) => {
          const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentSaved / g.targetAmount) * 100)) : 0;
          const rem = Math.max(0, g.targetAmount - g.currentSaved);
          const monthsLeft = Math.max(1, Math.round((new Date(g.targetDate) - new Date()) / (1000 * 60 * 60 * 24 * 30.4)));
          const reqMonthly = Math.ceil(rem / monthsLeft);
          return (
            <Card key={g.id} className="p-5 space-y-3">
              <div>
                <h4 className="font-bold text-base">{g.name}</h4>
                <p className="text-xs text-slate-500">Target Date: {formatDate(g.targetDate, data.preferences.dateFormat)}</p>
              </div>
              <div className="flex justify-between text-sm font-bold">
                <span>{fmt(g.currentSaved)}</span>
                <span className="text-slate-400">{fmt(g.targetAmount)}</span>
              </div>
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: theme.hex }} />
              </div>
              <div className="text-xs text-slate-500 flex justify-between">
                <span>{pct}% achieved</span>
                <span>Need {fmt(reqMonthly)}/mo</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
15. SETTINGS, CUSTOM CATEGORIES/TAGS, AUTO-SYNC & BACKUPS
   ============================================================================ */

function SettingsView({ data, setData, theme, notify, isOnline, authBusy, driveConfig, setDriveConfig, onConnectDrive, onCreateBackup, onLoadDemo, onStartFresh }) {
  const [importError, setImportError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [driveError, setDriveError] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState('expense');
  const [newTag, setNewTag] = useState('');

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledgerflow_backup_v${data.schemaVersion}_${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported schemaVersion 1 JSON backup');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.schemaVersion || !Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
          setImportError('Invalid LedgerFlow backup file format.');
          return;
        }
        onCreateBackup('Pre-Import Safety Snapshot');
        setData(parsed);
        setImportError('');
        notify('Data imported successfully!');
      } catch {
        setImportError('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleSyncNow = async () => {
    setDriveError('');
    setSyncing(true);
    try {
      if (!isOnline) {
        throw new Error('You are offline — changes won\'t get saved to Google Drive until reconnected.');
      }
      if (!googleDriveClient.hasValidToken()) {
        await googleDriveClient.requestAccessToken({
          clientId: driveConfig.clientId,
          storageMode: driveConfig.storageMode,
          prompt: '',
        });
      }
      const payloadToSave = { ...data, isDemoMode: false };
      const saved = await googleDriveClient.saveWorkspace(payloadToSave, driveConfig.storageMode, driveConfig.fileId || null);
      setDriveConfig((p) => ({
        ...p,
        connected: true,
        fileId: saved.fileId,
        lastSyncedAt: saved.modifiedTime,
        remoteLastModified: payloadToSave.lastModified,
      }));
      notify('Synced latest financial data to Google Drive');
    } catch (err) {
      setDriveError(err.message || 'Sync failed.');
      notify(err.message || 'Sync failed.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnectDrive = () => {
    googleDriveClient.disconnect();
    setDriveConfig((p) => ({ ...p, connected: false, userEmail: '', fileId: null }));
    setDriveError('');
    notify('Disconnected Google Drive session', 'info');
  };

  const addCustomCategory = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setData((prev) => ({
      ...prev,
      lastModified: new Date().toISOString(),
      categories: [
        ...prev.categories,
        {
          id: uid('cat'),
          name: newCatName.trim(),
          group: newCatType === 'income' ? 'Income' : 'Custom',
          type: newCatType,
          color: CHART_COLORS[prev.categories.length % CHART_COLORS.length],
        },
      ],
    }));
    setNewCatName('');
    notify('Custom category added');
  };

  const addTag = (e) => {
    e.preventDefault();
    const clean = newTag.trim();
    if (!clean || data.tags.includes(clean)) return;
    setData((prev) => ({ ...prev, lastModified: new Date().toISOString(), tags: [...prev.tags, clean] }));
    setNewTag('');
    notify('Tag added');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Card className="p-5 space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2"><Sliders className="w-4 h-4" /> Personalisation & Theme</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-slate-500">Display Name</label>
            <input
              value={data.preferences.displayName}
              onChange={(e) => setData((p) => ({ ...p, preferences: { ...p.preferences, displayName: e.target.value } }))}
              className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Currency</label>
            <select
              value={data.preferences.currency}
              onChange={(e) => setData((p) => ({ ...p, preferences: { ...p.preferences, currency: e.target.value } }))}
              className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              {Object.values(CURRENCIES).map((c) => <option key={c.code} value={c.code}>{c.code} ({c.symbol}) - {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Financial Year</label>
            <select
              value={data.preferences.financialYear}
              onChange={(e) => setData((p) => ({ ...p, preferences: { ...p.preferences, financialYear: e.target.value } }))}
              className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="apr-mar">April – March (India Default)</option>
              <option value="jan-dec">January – December</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Accent Colour</label>
            <div className="flex gap-2 mt-1">
              {Object.entries(ACCENT_THEMES).map(([k, v]) => (
                <button
                  key={k}
                  onClick={() => setData((p) => ({ ...p, preferences: { ...p.preferences, accentColor: k } }))}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border-2 ${
                    data.preferences.accentColor === k ? 'border-slate-900 dark:border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: v.hex, color: '#fff' }}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Custom Categories & Tags */}
      <Card className="p-5 space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2"><Tag className="w-4 h-4" /> Custom Categories & Tags</h3>
        <form onSubmit={addCustomCategory} className="flex flex-wrap gap-2">
          <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category name..." className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={newCatType} onChange={(e) => setNewCatType(e.target.value)} className="px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <button type="submit" className={`px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>Add Category</button>
        </form>
        <form onSubmit={addTag} className="flex gap-2">
          <input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder="Add tag (e.g. Diwali, Tax)..." className="flex-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800">Add Tag</button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {data.tags.map((t) => (
            <span key={t} className="px-2.5 py-1 rounded-full text-xs bg-slate-100 dark:bg-slate-800 font-medium">#{t}</span>
          ))}
        </div>
      </Card>

      {/* Google Drive Sync & Auto-Sync */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base flex items-center gap-2"><FolderSync className="w-4 h-4" /> Google Drive Sync</h3>
          <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
            !isOnline
              ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
              : driveConfig.connected
              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200'
          }`}>
            {!isOnline ? 'Offline' : driveConfig.connected ? 'Connected' : 'Not Signed In'}
          </span>
        </div>

        <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Auto-Sync to Google Drive</div>
            <div className="text-xs text-slate-500">Automatically saves changes to your Google Drive when connected and online (enabled by default).</div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(data.preferences.autoSync)}
            onChange={(e) => setData((p) => ({ ...p, preferences: { ...p.preferences, autoSync: e.target.checked } }))}
            className="w-4 h-4"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-slate-500">Google OAuth Client ID</label>
            <input
              value={driveConfig.clientId}
              onChange={(e) => setDriveConfig((p) => ({ ...p, clientId: e.target.value }))}
              placeholder="xxxxxxxxxxxx.apps.googleusercontent.com"
              className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Drive Storage Location</label>
            <select
              value={driveConfig.storageMode}
              onChange={(e) => setDriveConfig((p) => ({ ...p, storageMode: e.target.value }))}
              className="w-full mt-1 px-3 py-2 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="appDataFolder">App Data Folder (Hidden & Isolated)</option>
              <option value="dedicatedFolder">Dedicated &quot;LedgerFlow&quot; Folder (Visible)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!driveConfig.connected ? (
            <button
              type="button"
              disabled={authBusy || syncing}
              onClick={onConnectDrive}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary} disabled:opacity-50`}
            >
              <Cloud className="w-4 h-4" />
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={syncing || !isOnline}
                onClick={handleSyncNow}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary} disabled:opacity-50`}
              >
                <FolderSync className="w-4 h-4" />
                {syncing ? 'Syncing...' : 'Sync Now'}
              </button>
              <button
                type="button"
                onClick={handleDisconnectDrive}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Disconnect
              </button>
            </>
          )}
          {driveConfig.userEmail && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {driveConfig.userEmail}
            </span>
          )}
          {driveConfig.lastSyncedAt && (
            <span className="text-[11px] text-slate-400">
              Last synced: {new Date(driveConfig.lastSyncedAt).toLocaleString()}
            </span>
          )}
        </div>
        {driveError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{driveError}</p>
        )}
      </Card>

      {/* Data Portability & Backups */}
      <Card className="p-5 space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2"><Database className="w-4 h-4" /> Data Portability, Backups & Demo Mode</h3>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportJSON} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${theme.primary}`}>
            <Download className="w-4 h-4" /> Export Full JSON (v{data.schemaVersion})
          </button>
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">
            <Upload className="w-4 h-4" /> Import JSON Backup
            <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
          </label>
          <button onClick={() => { onCreateBackup('Manual Snapshot'); notify('Snapshot saved'); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800">
            <ShieldCheck className="w-4 h-4" /> Save Snapshot
          </button>
          <button onClick={onLoadDemo} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800">
            <RotateCcw className="w-4 h-4" /> Reload Demo Data
          </button>
          <button onClick={onStartFresh} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950 text-rose-600">
            <LogOut className="w-4 h-4" /> Reset / Front Page
          </button>
        </div>
        {importError && <p className="text-xs text-rose-600 font-medium">{importError}</p>}
        {data.backups && data.backups.length > 0 && (
          <div className="pt-2 space-y-2">
            <div className="text-xs font-semibold text-slate-500">Recent Snapshots</div>
            {data.backups.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                <span><strong>{b.label}</strong> • {b.txCount} txns</span>
                <button
                  onClick={() => { setData({ ...JSON.parse(b.payload), backups: data.backups }); notify('Restored from snapshot'); }}
                  className={`font-semibold ${theme.text}`}
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ============================================================================
16. FRONT-PAGE SIGN-IN & ONBOARDING SCREEN
   ============================================================================ */

function FrontPageOnboarding({ theme, isOnline, authBusy, onGoogleSignIn, onStartFresh, onLoadDemo }) {
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [fy, setFy] = useState('apr-mar');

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
        <Card className="max-w-md w-full p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="text-center space-y-2">
            <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center shadow ${theme.primary}`}>
              <Wallet className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">LedgerFlow</h1>
            <p className="text-sm text-slate-500">
              Sign in with Google to sync your private financial data across devices in your own Google Drive (auto-sync enabled by default).
            </p>
          </div>

          <button
            type="button"
            disabled={authBusy || !isOnline}
            onClick={() => onGoogleSignIn(prefs)}
            className={`w-full py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow ${theme.primary} disabled:opacity-50`}
          >
            <Cloud className="w-4 h-4" />
            {authBusy ? 'Signing in with Google...' : 'Sign in with Google & Sync Drive'}
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
            <span className="px-3 text-xs text-slate-400">or configure & start locally</span>
            <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Your Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Piyush" className="w-full mt-1 px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-500">Currency</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500">Financial Year</label>
                <select value={fy} onChange={(e) => setFy(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  <option value="apr-mar">Apr – Mar</option>
                  <option value="jan-dec">Jan – Dec</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onStartFresh(prefs)}
              className="w-full py-2.5 rounded-xl font-semibold text-sm bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Start Fresh Workspace
            </button>
            <button
              type="button"
              onClick={onLoadDemo}
              className="w-full py-2.5 rounded-xl font-medium text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            >
              Explore Demo Mode (Indian Sample Data)
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
