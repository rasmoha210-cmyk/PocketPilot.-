import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart as PieChartIcon,
  Target,
  TrendingUp,
  Repeat,
  Bell,
  Settings,
  LogOut,
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Eye,
  EyeOff,
  Menu,
  X,
  ChevronRight,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  Sparkles,
  ShieldCheck,
  Database,
  Copy,
  Check,
  Sun,
  Moon,
  Play,
  History,
  Lock,
  User,
  RefreshCw,
  Info,
  SlidersHorizontal
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend
} from 'recharts';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type CurrencyCode = 'KES' | 'USD' | 'EUR' | 'GBP' | 'UGX' | 'TZS' | 'NGN' | 'ZAR';

export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'M-Pesa' | 'Bank Transfer' | 'Debit Card' | 'Credit Card' | 'Cash';

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type AppRoute =
  | 'dashboard'
  | 'transactions'
  | 'budgets'
  | 'savings'
  | 'analytics'
  | 'recurring'
  | 'notifications'
  | 'settings';

export type AuthView = 'login' | 'signup' | 'forgot' | 'reset';

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string; // Stored encoded for local sandbox auth
  phone?: string;
  occupation?: string;
  createdAt: string;
}

export interface UserPreferences {
  currency: CurrencyCode;
  theme: 'light' | 'dark';
  budgetAlerts: boolean;
  goalMilestones: boolean;
  recurringReminders: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  description?: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  limitAmount: number;
  month: string; // YYYY-MM
}

export interface SavingsContribution {
  id: string;
  goalId: string;
  amount: number;
  date: string;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  category: string;
  contributions: SavingsContribution[];
  createdAt: string;
}

export interface RecurringTransaction {
  id: string;
  userId: string;
  name: string;
  amount: number;
  type: TransactionType;
  frequency: RecurringFrequency;
  startDate: string;
  nextDueDate: string;
  category: string;
  paymentMethod: PaymentMethod;
  lastProcessedDate?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'budget' | 'savings' | 'recurring' | 'security';
  severity: 'info' | 'warning' | 'success' | 'danger';
  read: boolean;
  createdAt: string;
  dedupeKey?: string;
}

export interface UserFinancialStore {
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  recurring: RecurringTransaction[];
  notifications: AppNotification[];
  preferences: UserPreferences;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

// ============================================================================
// 2. CONSTANTS & CONFIGURATION
// ============================================================================

const CURRENCIES: Record<CurrencyCode, { symbol: string; name: string; locale: string }> = {
  KES: { symbol: 'KES', name: 'Kenyan Shilling', locale: 'en-KE' },
  USD: { symbol: '$', name: 'US Dollar', locale: 'en-US' },
  EUR: { symbol: '€', name: 'Euro', locale: 'de-DE' },
  GBP: { symbol: '£', name: 'British Pound', locale: 'en-GB' },
  UGX: { symbol: 'UGX', name: 'Ugandan Shilling', locale: 'en-UG' },
  TZS: { symbol: 'TZS', name: 'Tanzanian Shilling', locale: 'en-TZ' },
  NGN: { symbol: '₦', name: 'Nigerian Naira', locale: 'en-NG' },
  ZAR: { symbol: 'R', name: 'South African Rand', locale: 'en-ZA' }
};

const EXPENSE_CATEGORIES = [
  'Housing',
  'Food & Dining',
  'Transport',
  'Utilities',
  'Healthcare',
  'Entertainment',
  'Shopping',
  'Education',
  'Savings & Investments',
  'Other'
];

const INCOME_CATEGORIES = [
  'Salary',
  'Freelance & Consulting',
  'Business Revenue',
  'Dividends & Returns',
  'Rental Income',
  'Gift & Bonus',
  'Other Income'
];

const PAYMENT_METHODS: PaymentMethod[] = [
  'M-Pesa',
  'Bank Transfer',
  'Debit Card',
  'Credit Card',
  'Cash'
];

const CHART_COLORS = [
  '#059669', // Emerald 600
  '#0284C7', // Sky 600
  '#D97706', // Amber 600
  '#7C3AED', // Violet 600
  '#E11D48', // Rose 600
  '#0D9488', // Teal 600
  '#4F46E5', // Indigo 600
  '#EA580C', // Orange 600
  '#475569', // Slate 600
  '#10B981'  // Emerald 500
];

const STORAGE_KEYS = {
  USERS: 'pocketpilot_users_v1',
  SESSION: 'pocketpilot_session_v1',
  DATA_PREFIX: 'pocketpilot_data_v1_'
};

// ============================================================================
// 3. UTILITY FUNCTIONS
// ============================================================================

const generateUUID = (): string => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const formatCurrency = (amount: number, currency: CurrencyCode = 'KES', compact = false): string => {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const info = CURRENCIES[currency] || CURRENCIES.KES;

  if (compact && Math.abs(safeAmount) >= 1000000) {
    return `${info.symbol} ${(safeAmount / 1000000).toFixed(1)}M`;
  }
  if (compact && Math.abs(safeAmount) >= 1000) {
    return `${info.symbol} ${(safeAmount / 1000).toFixed(1)}K`;
  }

  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(safeAmount);

  return currency === 'USD' || currency === 'EUR' || currency === 'GBP' || currency === 'NGN' || currency === 'ZAR'
    ? `${info.symbol}${formattedNumber}`
    : `${info.symbol} ${formattedNumber}`;
};

const getTodayISO = (): string => {
  const now = new Date();
  return now.toISOString().split('T')[0];
};

const getCurrentMonthISO = (): string => {
  return getTodayISO().slice(0, 7);
};

const addMonthsISO = (dateStr: string, months: number): string => {
  const d = new Date(dateStr + 'T00:00:00');
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
};

const addDaysISO = (dateStr: string, days: number): string => {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const advanceRecurringDate = (currentDate: string, frequency: RecurringFrequency): string => {
  switch (frequency) {
    case 'daily':
      return addDaysISO(currentDate, 1);
    case 'weekly':
      return addDaysISO(currentDate, 7);
    case 'monthly':
      return addMonthsISO(currentDate, 1);
    case 'yearly':
      return addMonthsISO(currentDate, 12);
  }
};

const formatDisplayDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatMonthLabel = (ym: string): string => {
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

const encodePassword = (raw: string): string => btoa(encodeURIComponent(raw));

// ============================================================================
// 4. DEMO DATA GENERATOR (STRICTLY ISOLATED FROM REAL ACCOUNTS)
// ============================================================================

const createDemoWorkspaceData = (): UserFinancialStore => {
  const demoUserId = 'demo-workspace-user';
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const currentMonth = `${yyyy}-${mm}`;

  const prevDate1 = new Date(yyyy, today.getMonth() - 1, 15);
  const prevMonth1 = `${prevDate1.getFullYear()}-${String(prevDate1.getMonth() + 1).padStart(2, '0')}`;

  const prevDate2 = new Date(yyyy, today.getMonth() - 2, 15);
  const prevMonth2 = `${prevDate2.getFullYear()}-${String(prevDate2.getMonth() + 1).padStart(2, '0')}`;

  const prevDate3 = new Date(yyyy, today.getMonth() - 3, 15);
  const prevMonth3 = `${prevDate3.getFullYear()}-${String(prevDate3.getMonth() + 1).padStart(2, '0')}`;

  const dayStr = (ym: string, day: number) => `${ym}-${String(Math.min(day, 28)).padStart(2, '0')}`;

  const transactions: Transaction[] = [
    // Current Month
    {
      id: 'demo-tx-1',
      userId: demoUserId,
      title: 'Monthly Tech Salary',
      amount: 185000,
      type: 'income',
      category: 'Salary',
      date: dayStr(currentMonth, 1),
      paymentMethod: 'Bank Transfer',
      description: 'Net monthly salary payout',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-2',
      userId: demoUserId,
      title: 'Apartment Rent — Kilimani',
      amount: 45000,
      type: 'expense',
      category: 'Housing',
      date: dayStr(currentMonth, 3),
      paymentMethod: 'Bank Transfer',
      description: 'Monthly apartment lease & service charge',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-3',
      userId: demoUserId,
      title: 'Carrefour Weekly Groceries',
      amount: 12450,
      type: 'expense',
      category: 'Food & Dining',
      date: dayStr(currentMonth, 5),
      paymentMethod: 'M-Pesa',
      description: 'Household pantry & fresh produce',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-4',
      userId: demoUserId,
      title: 'KPLC Electricity & Safaricom Fiber',
      amount: 7800,
      type: 'expense',
      category: 'Utilities',
      date: dayStr(currentMonth, 6),
      paymentMethod: 'M-Pesa',
      description: 'Prepaid tokens + 40Mbps home internet',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-5',
      userId: demoUserId,
      title: 'UI/UX Advisory Retainer',
      amount: 42000,
      type: 'income',
      category: 'Freelance & Consulting',
      date: dayStr(currentMonth, 8),
      paymentMethod: 'Bank Transfer',
      description: 'Product design sprint consulting',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-6',
      userId: demoUserId,
      title: 'TotalEnergies Fuel & Uber Rides',
      amount: 11200,
      type: 'expense',
      category: 'Transport',
      date: dayStr(currentMonth, 10),
      paymentMethod: 'M-Pesa',
      description: 'Monthly commute & weekend fuel',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-7',
      userId: demoUserId,
      title: 'Artcaffe & Java Dinner Outings',
      amount: 6400,
      type: 'expense',
      category: 'Food & Dining',
      date: dayStr(currentMonth, 12),
      paymentMethod: 'Debit Card',
      description: 'Client coffee & weekend brunch',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-8',
      userId: demoUserId,
      title: 'Aga Khan Dental Checkup',
      amount: 5500,
      type: 'expense',
      category: 'Healthcare',
      date: dayStr(currentMonth, 13),
      paymentMethod: 'Debit Card',
      description: 'Routine wellness & pharmacy',
      createdAt: new Date().toISOString()
    },

    // Last Month (-1)
    {
      id: 'demo-tx-9',
      userId: demoUserId,
      title: 'Monthly Tech Salary',
      amount: 185000,
      type: 'income',
      category: 'Salary',
      date: dayStr(prevMonth1, 1),
      paymentMethod: 'Bank Transfer',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-10',
      userId: demoUserId,
      title: 'Apartment Rent — Kilimani',
      amount: 45000,
      type: 'expense',
      category: 'Housing',
      date: dayStr(prevMonth1, 3),
      paymentMethod: 'Bank Transfer',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-11',
      userId: demoUserId,
      title: 'Groceries & Dining',
      amount: 21500,
      type: 'expense',
      category: 'Food & Dining',
      date: dayStr(prevMonth1, 11),
      paymentMethod: 'M-Pesa',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-12',
      userId: demoUserId,
      title: 'Transport & Fuel',
      amount: 14800,
      type: 'expense',
      category: 'Transport',
      date: dayStr(prevMonth1, 16),
      paymentMethod: 'M-Pesa',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-13',
      userId: demoUserId,
      title: 'Cloud Certifications & Books',
      amount: 12000,
      type: 'expense',
      category: 'Education',
      date: dayStr(prevMonth1, 20),
      paymentMethod: 'Credit Card',
      createdAt: new Date().toISOString()
    },

    // 2 Months Ago (-2)
    {
      id: 'demo-tx-14',
      userId: demoUserId,
      title: 'Monthly Tech Salary',
      amount: 185000,
      type: 'income',
      category: 'Salary',
      date: dayStr(prevMonth2, 1),
      paymentMethod: 'Bank Transfer',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-15',
      userId: demoUserId,
      title: 'Apartment Rent',
      amount: 45000,
      type: 'expense',
      category: 'Housing',
      date: dayStr(prevMonth2, 3),
      paymentMethod: 'Bank Transfer',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-16',
      userId: demoUserId,
      title: 'Electronics & Home Office',
      amount: 28000,
      type: 'expense',
      category: 'Shopping',
      date: dayStr(prevMonth2, 14),
      paymentMethod: 'Debit Card',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-17',
      userId: demoUserId,
      title: 'Groceries & Utilities',
      amount: 26400,
      type: 'expense',
      category: 'Food & Dining',
      date: dayStr(prevMonth2, 19),
      paymentMethod: 'M-Pesa',
      createdAt: new Date().toISOString()
    },

    // 3 Months Ago (-3)
    {
      id: 'demo-tx-18',
      userId: demoUserId,
      title: 'Monthly Tech Salary',
      amount: 175000,
      type: 'income',
      category: 'Salary',
      date: dayStr(prevMonth3, 1),
      paymentMethod: 'Bank Transfer',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-19',
      userId: demoUserId,
      title: 'Apartment Rent',
      amount: 45000,
      type: 'expense',
      category: 'Housing',
      date: dayStr(prevMonth3, 3),
      paymentMethod: 'Bank Transfer',
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-tx-20',
      userId: demoUserId,
      title: 'Diani Weekend Getaway',
      amount: 34000,
      type: 'expense',
      category: 'Entertainment',
      date: dayStr(prevMonth3, 21),
      paymentMethod: 'M-Pesa',
      createdAt: new Date().toISOString()
    }
  ];

  const budgets: Budget[] = [
    { id: 'demo-b-1', userId: demoUserId, category: 'Housing', limitAmount: 45000, month: currentMonth },
    { id: 'demo-b-2', userId: demoUserId, category: 'Food & Dining', limitAmount: 24000, month: currentMonth },
    { id: 'demo-b-3', userId: demoUserId, category: 'Transport', limitAmount: 14000, month: currentMonth },
    { id: 'demo-b-4', userId: demoUserId, category: 'Utilities', limitAmount: 10000, month: currentMonth },
    { id: 'demo-b-5', userId: demoUserId, category: 'Healthcare', limitAmount: 8000, month: currentMonth }
  ];

  const savingsGoals: SavingsGoal[] = [
    {
      id: 'demo-g-1',
      userId: demoUserId,
      name: '6-Month Emergency Fund (MMF)',
      targetAmount: 600000,
      currentAmount: 435000,
      targetDate: addMonthsISO(getTodayISO(), 5),
      category: 'Emergency Reserve',
      createdAt: new Date().toISOString(),
      contributions: [
        { id: 'c-1', goalId: 'demo-g-1', amount: 350000, date: dayStr(prevMonth2, 5), note: 'Initial Money Market transfer' },
        { id: 'c-2', goalId: 'demo-g-1', amount: 45000, date: dayStr(prevMonth1, 5), note: 'Monthly automated top-up' },
        { id: 'c-3', goalId: 'demo-g-1', amount: 40000, date: dayStr(currentMonth, 4), note: 'Monthly savings allocation' }
      ]
    },
    {
      id: 'demo-g-2',
      userId: demoUserId,
      name: 'Land & Plot Downpayment',
      targetAmount: 1200000,
      currentAmount: 540000,
      targetDate: addMonthsISO(getTodayISO(), 11),
      category: 'Real Estate',
      createdAt: new Date().toISOString(),
      contributions: [
        { id: 'c-4', goalId: 'demo-g-2', amount: 480000, date: dayStr(prevMonth1, 10), note: 'SACCO dividend + deposit' },
        { id: 'c-5', goalId: 'demo-g-2', amount: 60000, date: dayStr(currentMonth, 9), note: 'Consulting bonus deposit' }
      ]
    },
    {
      id: 'demo-g-3',
      userId: demoUserId,
      name: 'MacBook Pro M4 Upgrade',
      targetAmount: 280000,
      currentAmount: 224000,
      targetDate: addMonthsISO(getTodayISO(), 2),
      category: 'Equipment',
      createdAt: new Date().toISOString(),
      contributions: [
        { id: 'c-6', goalId: 'demo-g-3', amount: 224000, date: dayStr(currentMonth, 2), note: '80% milestone reached' }
      ]
    }
  ];

  const recurring: RecurringTransaction[] = [
    {
      id: 'demo-r-1',
      userId: demoUserId,
      name: 'Monthly Tech Salary',
      amount: 185000,
      type: 'income',
      frequency: 'monthly',
      startDate: dayStr(prevMonth3, 1),
      nextDueDate: addMonthsISO(dayStr(currentMonth, 1), 1),
      category: 'Salary',
      paymentMethod: 'Bank Transfer'
    },
    {
      id: 'demo-r-2',
      userId: demoUserId,
      name: 'Safaricom Home Fiber 40Mbps',
      amount: 4100,
      type: 'expense',
      frequency: 'monthly',
      startDate: dayStr(prevMonth2, 15),
      nextDueDate: addDaysISO(getTodayISO(), 2),
      category: 'Utilities',
      paymentMethod: 'M-Pesa'
    },
    {
      id: 'demo-r-3',
      userId: demoUserId,
      name: 'Apartment Rent — Kilimani',
      amount: 45000,
      type: 'expense',
      frequency: 'monthly',
      startDate: dayStr(prevMonth3, 3),
      nextDueDate: addMonthsISO(dayStr(currentMonth, 3), 1),
      category: 'Housing',
      paymentMethod: 'Bank Transfer'
    },
    {
      id: 'demo-r-4',
      userId: demoUserId,
      name: 'Gym & Wellness Membership',
      amount: 6500,
      type: 'expense',
      frequency: 'monthly',
      startDate: dayStr(prevMonth1, 18),
      nextDueDate: addDaysISO(getTodayISO(), 5),
      category: 'Healthcare',
      paymentMethod: 'Debit Card'
    }
  ];

  const notifications: AppNotification[] = [
    {
      id: 'demo-n-1',
      userId: demoUserId,
      title: 'Housing Budget at 100%',
      message: 'You have reached 100% of your KES 45,000.00 Housing budget for this month.',
      category: 'budget',
      severity: 'warning',
      read: false,
      createdAt: new Date().toISOString()
    },
    {
      id: 'demo-n-2',
      userId: demoUserId,
      title: 'Savings Milestone: 80% Reached!',
      message: 'Your "MacBook Pro M4 Upgrade" goal has reached 80% (KES 224,000 / KES 280,000).',
      category: 'savings',
      severity: 'success',
      read: false,
      createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString()
    },
    {
      id: 'demo-n-3',
      userId: demoUserId,
      title: 'Upcoming Recurring Expense',
      message: 'Safaricom Home Fiber 40Mbps (KES 4,100.00) is due in 2 days.',
      category: 'recurring',
      severity: 'info',
      read: false,
      createdAt: new Date(Date.now() - 3600 * 1000 * 12).toISOString()
    },
    {
      id: 'demo-n-4',
      userId: demoUserId,
      title: 'Transport Budget Alert (80%)',
      message: 'Transport spending is at 80% (KES 11,200 of KES 14,000 limit).',
      category: 'budget',
      severity: 'warning',
      read: true,
      createdAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString()
    }
  ];

  return {
    transactions,
    budgets,
    savingsGoals,
    recurring,
    notifications,
    preferences: {
      currency: 'KES',
      theme: 'light',
      budgetAlerts: true,
      goalMilestones: true,
      recurringReminders: true
    }
  };
};

const createEmptyUserStore = (currency: CurrencyCode = 'KES'): UserFinancialStore => ({
  transactions: [],
  budgets: [],
  savingsGoals: [],
  recurring: [],
  notifications: [
    {
      id: generateUUID(),
      userId: 'new-user',
      title: 'Welcome to PocketPilot!',
      message: 'Your personal finance workspace is ready. Start by adding your income, expenses, or a monthly budget.',
      category: 'security',
      severity: 'success',
      read: false,
      createdAt: new Date().toISOString()
    }
  ],
  preferences: {
    currency,
    theme: 'light',
    budgetAlerts: true,
    goalMilestones: true,
    recurringReminders: true
  }
});

// ============================================================================
// 5. PRODUCTION SUPABASE SQL SCHEMA (FOR SETTINGS / DEVELOPER TAB)
// ============================================================================

const SUPABASE_SQL_SCHEMA = `-- ============================================================================
-- POCKETPILOT — SUPABASE POSTGRESQL SCHEMA & ROW LEVEL SECURITY (RLS)
-- ============================================================================
-- Run this script in your Supabase SQL Editor to provision the backend tables.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  occupation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. USER PREFERENCES
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  currency VARCHAR(3) NOT NULL DEFAULT 'KES',
  theme VARCHAR(10) NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  budget_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  goal_milestones BOOLEAN NOT NULL DEFAULT TRUE,
  recurring_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  transaction_date DATE NOT NULL,
  payment_method TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_transactions_user_date ON public.transactions(user_id, transaction_date DESC);
CREATE INDEX idx_transactions_user_category ON public.transactions(user_id, category);

-- 4. BUDGETS
CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  limit_amount NUMERIC(12, 2) NOT NULL CHECK (limit_amount > 0),
  budget_month VARCHAR(7) NOT NULL, -- Format: YYYY-MM
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, category, budget_month)
);
CREATE INDEX idx_budgets_user_month ON public.budgets(user_id, budget_month);

-- 5. SAVINGS GOALS
CREATE TABLE IF NOT EXISTS public.savings_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_amount NUMERIC(12, 2) NOT NULL CHECK (target_amount > 0),
  current_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  target_date DATE NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_savings_goals_user ON public.savings_goals(user_id);

-- 6. SAVINGS CONTRIBUTIONS
CREATE TABLE IF NOT EXISTS public.savings_contributions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id UUID NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  contribution_date DATE NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_contributions_goal ON public.savings_contributions(goal_id);

-- 7. RECURRING TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.recurring_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  frequency VARCHAR(10) NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  start_date DATE NOT NULL,
  next_due_date DATE NOT NULL,
  category TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  last_processed_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_recurring_user_due ON public.recurring_transactions(user_id, next_due_date);

-- 8. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(20) NOT NULL,
  severity VARCHAR(20) NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES — STRICT USER DATA ISOLATION
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own profile" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Users manage own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own transactions" ON public.transactions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own budgets" ON public.budgets
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own savings goals" ON public.savings_goals
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own contributions" ON public.savings_contributions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own recurring schedules" ON public.recurring_transactions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own notifications" ON public.notifications
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);`;

// ============================================================================
// 6. BRAND LOGO & REUSABLE UI PRIMITIVES
// ============================================================================

const PocketPilotLogo: React.FC<{ size?: 'sm' | 'md' | 'lg'; darkText?: boolean }> = ({
  size = 'md',
  darkText = false
}) => {
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textClass =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconDim} rounded-xl bg-emerald-600 flex items-center justify-center shadow-sm shadow-emerald-600/20 shrink-0`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5 text-white"
        >
          <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="2.2" strokeOpacity="0.35" />
          <path
            d="M11 21L14.2 14.2L21 11L17.8 17.8L11 21Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="1.5" fill="#059669" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span
          className={`${textClass} font-bold tracking-tight leading-none ${
            darkText ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          Pocket<span className="text-emerald-600">Pilot</span>
        </span>
        {size === 'lg' && (
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Take control. Track smarter. Grow financially.
          </span>
        )}
      </div>
    </div>
  );
};

const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Delete', onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
              {description}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 mt-6">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-medium rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. AUTHENTICATION SCREENS (LOGIN, SIGNUP, FORGOT PASSWORD, RESET PASSWORD)
// ============================================================================

const AuthPortal: React.FC<{
  onAuthenticated: (user: UserAccount) => void;
  onEnterDemo: () => void;
  addToast: (type: ToastMessage['type'], text: string) => void;
}> = ({ onAuthenticated, onEnterDemo, addToast }) => {
  const [view, setView] = useState<AuthView>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>('KES');
  const [resetEmailVerified, setResetEmailVerified] = useState('');
  const [formError, setFormError] = useState('');

  const getUsers = (): UserAccount[] => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.USERS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const saveUsers = (users: UserAccount[]) => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  };

  const switchView = (next: AuthView) => {
    setView(next);
    setFormError('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setFormError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const users = getUsers();
      const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!found || found.passwordHash !== encodePassword(password)) {
        setLoading(false);
        setFormError('Invalid email or password. Please check your credentials or try the Demo Workspace.');
        return;
      }

      setLoading(false);
      addToast('success', `Welcome back, ${found.fullName}!`);
      onAuthenticated(found);
    }, 300);
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const users = getUsers();
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        setLoading(false);
        setFormError('An account with this email already exists. Please log in instead.');
        return;
      }

      const newUser: UserAccount = {
        id: generateUUID(),
        fullName: cleanName,
        email: cleanEmail,
        passwordHash: encodePassword(password),
        createdAt: new Date().toISOString()
      };

      saveUsers([...users, newUser]);

      // Initialize isolated empty financial store with user's chosen currency
      const initialStore = createEmptyUserStore(defaultCurrency);
      initialStore.notifications[0].userId = newUser.id;
      localStorage.setItem(`${STORAGE_KEYS.DATA_PREFIX}${newUser.id}`, JSON.stringify(initialStore));

      setLoading(false);
      addToast('success', 'Account created! Welcome to PocketPilot.');
      onAuthenticated(newUser);
    }, 350);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setFormError('Please enter the email associated with your account.');
      return;
    }

    const users = getUsers();
    const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!found) {
      setFormError('No account found with that email address.');
      return;
    }

    setResetEmailVerified(cleanEmail);
    addToast('info', 'Account verified. Please set your new password.');
    switchView('reset');
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (password.length < 6) {
      setFormError('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    const users = getUsers();
    const updated = users.map((u) =>
      u.email.toLowerCase() === resetEmailVerified
        ? { ...u, passwordHash: encodePassword(password) }
        : u
    );
    saveUsers(updated);
    addToast('success', 'Password updated successfully! You can now log in.');
    switchView('login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-slate-900 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <PocketPilotLogo size="lg" darkText />
          <div className="mt-12 space-y-6">
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
              Financial clarity for ambitious individuals.
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Track daily expenses, set intelligent category budgets, hit savings milestones, and
              forecast cashflow—all in one clean, secure fintech workspace.
            </p>
          </div>

          <div className="mt-10 space-y-4">
            {[
              {
                title: 'Multi-Currency & M-Pesa Ready',
                desc: 'Built with native KES support alongside USD, EUR, GBP and regional currencies.'
              },
              {
                title: 'Real-Time Budget & Goal Guardrails',
                desc: 'Automated alerts before you overspend and monthly pace tracking for every goal.'
              },
              {
                title: 'Strict Workspace Isolation',
                desc: 'Your financial ledger belongs exclusively to you with zero data leakage.'
              }
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>PocketPilot Personal Finance SaaS</span>
          <span>256-bit Session Isolation</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-sm p-7 sm:p-8">
          {/* Demo Mode Callout Banner */}
          <div className="mb-6 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold text-emerald-950">Want to test drive first?</p>
                <p className="text-emerald-700">Explore with pre-loaded sample data.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onEnterDemo}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap transition-colors shadow-2xs"
            >
              Launch Demo
            </button>
          </div>

          {formError && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Sign in to your account</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter your credentials to access your financial dashboard.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => switchView('forgot')}
                    className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold shadow-xs transition-colors"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>

              <p className="text-center text-xs text-slate-600 pt-2">
                Don&apos;t have a PocketPilot account?{' '}
                <button
                  type="button"
                  onClick={() => switchView('signup')}
                  className="font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  Create free account
                </button>
              </p>
            </form>
          )}

          {view === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Create your PocketPilot account</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Start tracking smarter with your own isolated financial ledger.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Wanjiku Kamau"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="wanjiku@domain.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Currency</label>
                  <select
                    value={defaultCurrency}
                    onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  >
                    {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                      <option key={code} value={code}>
                        {code} ({CURRENCIES[code].symbol})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold shadow-xs transition-colors"
              >
                {loading ? 'Creating Workspace...' : 'Create Account'}
              </button>

              <p className="text-center text-xs text-slate-600 pt-2">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchView('login')}
                  className="font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}

          {view === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Reset your password</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter your registered email address to verify your account and set a new password.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
              >
                Verify Email & Continue
              </button>

              <button
                type="button"
                onClick={() => switchView('login')}
                className="w-full py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {view === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Set new password</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Updating password for <span className="font-semibold text-slate-800">{resetEmailVerified}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
              >
                Save New Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 8. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Authentication & Session State
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [isBootstrapped, setIsBootstrapped] = useState<boolean>(false);

  // Active Navigation & Mobile Drawer
  const [activeRoute, setActiveRoute] = useState<AppRoute>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // User Financial Data Store (Isolated per user or Demo)
  const [store, setStore] = useState<UserFinancialStore>(() => createEmptyUserStore('KES'));

  // Toast Notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Global Quick-Action Modal triggers
  const [quickTxModal, setQuickTxModal] = useState<{ open: boolean; defaultType: TransactionType }>({
    open: false,
    defaultType: 'expense'
  });

  const addToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = generateUUID();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  // Restore session on mount
  useEffect(() => {
    try {
      const sessionRaw = localStorage.getItem(STORAGE_KEYS.SESSION);
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        if (session.isDemo) {
          setIsDemoMode(true);
          setCurrentUser({
            id: 'demo-workspace-user',
            fullName: 'Amani Mwangi (Demo)',
            email: 'demo@pocketpilot.app',
            passwordHash: '',
            occupation: 'Product Manager',
            phone: '+254 712 345 678',
            createdAt: new Date().toISOString()
          });
          setStore(createDemoWorkspaceData());
        } else if (session.userId) {
          const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
          const users: UserAccount[] = usersRaw ? JSON.parse(usersRaw) : [];
          const found = users.find((u) => u.id === session.userId);
          if (found) {
            setCurrentUser(found);
            const dataRaw = localStorage.getItem(`${STORAGE_KEYS.DATA_PREFIX}${found.id}`);
            if (dataRaw) {
              setStore(JSON.parse(dataRaw));
            } else {
              const fresh = createEmptyUserStore('KES');
              fresh.notifications[0].userId = found.id;
              setStore(fresh);
            }
          }
        }
      }
    } catch {
      // Fallback to unauthenticated
    } finally {
      setIsBootstrapped(true);
    }
  }, []);

  // Persist user data ONLY for real authenticated accounts (never overwrite real data with Demo)
  const updateStore = useCallback(
    (updater: (prev: UserFinancialStore) => UserFinancialStore) => {
      setStore((prev) => {
        const next = updater(prev);
        if (!isDemoMode && currentUser) {
          try {
            localStorage.setItem(`${STORAGE_KEYS.DATA_PREFIX}${currentUser.id}`, JSON.stringify(next));
          } catch {
            // Handle quota gracefully
          }
        }
        return next;
      });
    },
    [isDemoMode, currentUser]
  );

  // Dark mode sync on document root
  useEffect(() => {
    if (store.preferences.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [store.preferences.theme]);

  // Check for upcoming recurring items due within 3 days and generate alert if needed
  useEffect(() => {
    if (!currentUser || !store.preferences.recurringReminders) return;
    const today = getTodayISO();
    const threeDaysFromNow = addDaysISO(today, 3);

    const dueSoon = store.recurring.filter(
      (r) => r.nextDueDate >= today && r.nextDueDate <= threeDaysFromNow
    );

    if (dueSoon.length > 0) {
      updateStore((prev) => {
        let changed = false;
        const newNotes = [...prev.notifications];
        dueSoon.forEach((item) => {
          const dedupeKey = `rec-${item.id}-${item.nextDueDate}`;
          if (!newNotes.some((n) => n.dedupeKey === dedupeKey)) {
            changed = true;
            newNotes.unshift({
              id: generateUUID(),
              userId: currentUser.id,
              title: `Upcoming Recurring ${item.type === 'income' ? 'Income' : 'Bill'}`,
              message: `"${item.name}" (${formatCurrency(
                item.amount,
                prev.preferences.currency
              )}) is scheduled for ${formatDisplayDate(item.nextDueDate)}.`,
              category: 'recurring',
              severity: 'info',
              read: false,
              createdAt: new Date().toISOString(),
              dedupeKey
            });
          }
        });
        return changed ? { ...prev, notifications: newNotes } : prev;
      });
    }
  }, [currentUser, store.recurring, store.preferences.recurringReminders, updateStore]);

  // Auth Handlers
  const handleAuthenticated = (user: UserAccount) => {
    setIsDemoMode(false);
    setCurrentUser(user);
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ userId: user.id, isDemo: false }));
    const dataRaw = localStorage.getItem(`${STORAGE_KEYS.DATA_PREFIX}${user.id}`);
    if (dataRaw) {
      setStore(JSON.parse(dataRaw));
    } else {
      const fresh = createEmptyUserStore('KES');
      fresh.notifications[0].userId = user.id;
      setStore(fresh);
      localStorage.setItem(`${STORAGE_KEYS.DATA_PREFIX}${user.id}`, JSON.stringify(fresh));
    }
    setActiveRoute('dashboard');
  };

  const handleEnterDemo = () => {
    setIsDemoMode(true);
    setCurrentUser({
      id: 'demo-workspace-user',
      fullName: 'Amani Mwangi (Demo)',
      email: 'demo@pocketpilot.app',
      passwordHash: '',
      occupation: 'Product Manager',
      phone: '+254 712 345 678',
      createdAt: new Date().toISOString()
    });
    setStore(createDemoWorkspaceData());
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ isDemo: true }));
    setActiveRoute('dashboard');
    addToast('info', 'Entered isolated Demo Workspace with sample KES records.');
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    setCurrentUser(null);
    setIsDemoMode(false);
    setStore(createEmptyUserStore('KES'));
    document.documentElement.classList.remove('dark');
    addToast('info', 'Signed out securely.');
  };

  // Budget threshold check helper whenever expenses change
  const evaluateBudgetNotifications = useCallback(
    (nextTransactions: Transaction[], budgets: Budget[], prefs: UserPreferences, userId: string) => {
      if (!prefs.budgetAlerts) return [];
      const currentMonth = getCurrentMonthISO();
      const generated: AppNotification[] = [];

      budgets
        .filter((b) => b.month === currentMonth)
        .forEach((budget) => {
          const spent = nextTransactions
            .filter(
              (t) =>
                t.type === 'expense' &&
                t.category === budget.category &&
                t.date.startsWith(currentMonth)
            )
            .reduce((sum, t) => sum + t.amount, 0);

          const ratio = budget.limitAmount > 0 ? spent / budget.limitAmount : 0;
          if (ratio >= 1) {
            generated.push({
              id: generateUUID(),
              userId,
              title: `${budget.category} Budget Exceeded`,
              message: `Spending for ${budget.category} (${formatCurrency(
                spent,
                prefs.currency
              )}) has reached or exceeded your ${formatCurrency(
                budget.limitAmount,
                prefs.currency
              )} limit.`,
              category: 'budget',
              severity: 'danger',
              read: false,
              createdAt: new Date().toISOString(),
              dedupeKey: `budget-100-${budget.id}-${currentMonth}`
            });
          } else if (ratio >= 0.8) {
            generated.push({
              id: generateUUID(),
              userId,
              title: `${budget.category} Budget Warning (${Math.round(ratio * 100)}%)`,
              message: `You have used ${Math.round(ratio * 100)}% of your ${
                budget.category
              } budget (${formatCurrency(spent, prefs.currency)} of ${formatCurrency(
                budget.limitAmount,
                prefs.currency
              )}).`,
              category: 'budget',
              severity: 'warning',
              read: false,
              createdAt: new Date().toISOString(),
              dedupeKey: `budget-80-${budget.id}-${currentMonth}`
            });
          }
        });

      return generated;
    },
    []
  );

  // Transaction CRUD Handlers
  const handleSaveTransaction = (
    payload: Omit<Transaction, 'id' | 'userId' | 'createdAt'>,
    editId?: string
  ) => {
    if (!currentUser) return;
    updateStore((prev) => {
      let nextTransactions: Transaction[];
      if (editId) {
        nextTransactions = prev.transactions.map((t) =>
          t.id === editId ? { ...t, ...payload } : t
        );
      } else {
        const created: Transaction = {
          ...payload,
          id: generateUUID(),
          userId: currentUser.id,
          createdAt: new Date().toISOString()
        };
        nextTransactions = [created, ...prev.transactions];
      }

      const potentialNotes = evaluateBudgetNotifications(
        nextTransactions,
        prev.budgets,
        prev.preferences,
        currentUser.id
      );
      const existingKeys = new Set(prev.notifications.map((n) => n.dedupeKey).filter(Boolean));
      const freshNotes = potentialNotes.filter((n) => !existingKeys.has(n.dedupeKey));

      return {
        ...prev,
        transactions: nextTransactions,
        notifications: [...freshNotes, ...prev.notifications]
      };
    });

    addToast('success', editId ? 'Transaction updated.' : 'Transaction recorded.');
  };

  const handleDeleteTransaction = (id: string) => {
    updateStore((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id)
    }));
    addToast('success', 'Transaction deleted.');
  };

  const unreadCount = useMemo(
    () => store.notifications.filter((n) => !n.read).length,
    [store.notifications]
  );

  if (!isBootstrapped) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
          <span className="text-sm font-medium">Loading PocketPilot...</span>
        </div>
      </div>
    );
  }

  // Protected Route Guard
  if (!currentUser) {
    return (
      <>
        <AuthPortal
          onAuthenticated={handleAuthenticated}
          onEnterDemo={handleEnterDemo}
          addToast={addToast}
        />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  const navItems: { id: AppRoute; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'budgets', label: 'Budgets', icon: PieChartIcon },
    { id: 'savings', label: 'Savings Goals', icon: Target },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'recurring', label: 'Recurring', icon: Repeat },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const currency = store.preferences.currency;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-100 dark:border-slate-800">
          <PocketPilotLogo size="md" />
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveRoute(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-600 text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
              {currentUser.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {currentUser.fullName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {currentUser.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between">
        <PocketPilotLogo size="sm" />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveRoute('notifications')}
            className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-600" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-white dark:bg-slate-900 h-full flex flex-col justify-between p-4 shadow-2xl z-10">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <PocketPilotLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveRoute(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        active
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-600 text-white">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{currentUser.fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/50"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Strict Demo Mode Banner */}
        {isDemoMode && (
          <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Demo Workspace</strong> — Exploring sample financial data. Changes are
                isolated and never touch real accounts.
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
            >
              Exit Demo / Create Account
            </button>
          </div>
        )}

        {/* Top Desktop Bar */}
        <div className="hidden lg:flex h-16 px-8 items-center justify-between bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-20">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white capitalize">
              {navItems.find((n) => n.id === activeRoute)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              Currency: {currency}
            </span>
            <button
              type="button"
              onClick={() => updateStore((p) => ({
                ...p,
                preferences: { ...p.preferences, theme: p.preferences.theme === 'light' ? 'dark' : 'light' }
              }))}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              title="Toggle Theme"
            >
              {store.preferences.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveRoute('notifications')}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Page View Router */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeRoute === 'dashboard' && (
            <DashboardModule
              store={store}
              currency={currency}
              onNavigate={setActiveRoute}
              onQuickTransaction={(type) => setQuickTxModal({ open: true, defaultType: type })}
            />
          )}

          {activeRoute === 'transactions' && (
            <TransactionsModule
              transactions={store.transactions}
              currency={currency}
              onSaveTransaction={handleSaveTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              addToast={addToast}
            />
          )}

          {activeRoute === 'budgets' && (
            <BudgetsModule
              budgets={store.budgets}
              transactions={store.transactions}
              currency={currency}
              userId={currentUser.id}
              onUpdateStore={updateStore}
              addToast={addToast}
            />
          )}

          {activeRoute === 'savings' && (
            <SavingsModule
              goals={store.savingsGoals}
              currency={currency}
              userId={currentUser.id}
              preferences={store.preferences}
              onUpdateStore={updateStore}
              addToast={addToast}
            />
          )}

          {activeRoute === 'analytics' && (
            <AnalyticsModule transactions={store.transactions} currency={currency} />
          )}

          {activeRoute === 'recurring' && (
            <RecurringModule
              recurring={store.recurring}
              currency={currency}
              userId={currentUser.id}
              onUpdateStore={updateStore}
              onRecordTransaction={(payload) => handleSaveTransaction(payload)}
              addToast={addToast}
            />
          )}

          {activeRoute === 'notifications' && (
            <NotificationsModule
              notifications={store.notifications}
              onUpdateStore={updateStore}
              addToast={addToast}
            />
          )}

          {activeRoute === 'settings' && (
            <SettingsModule
              user={currentUser}
              isDemoMode={isDemoMode}
              store={store}
              onUpdateUser={(updatedUser) => setCurrentUser(updatedUser)}
              onUpdateStore={updateStore}
              onLogout={handleLogout}
              addToast={addToast}
            />
          )}
        </main>
      </div>

      {/* Quick Transaction Modal from Dashboard */}
      {quickTxModal.open && (
        <TransactionFormModal
          open={quickTxModal.open}
          defaultType={quickTxModal.defaultType}
          currency={currency}
          onClose={() => setQuickTxModal({ ...quickTxModal, open: false })}
          onSave={(payload) => {
            handleSaveTransaction(payload);
            setQuickTxModal({ ...quickTxModal, open: false });
          }}
        />
      )}

      <ToastContainer toasts={toasts} />
    </div>
  );
}

// ============================================================================
// MODULE 1: DASHBOARD OVERVIEW
// ============================================================================

const DashboardModule: React.FC<{
  store: UserFinancialStore;
  currency: CurrencyCode;
  onNavigate: (route: AppRoute) => void;
  onQuickTransaction: (type: TransactionType) => void;
}> = ({ store, currency, onNavigate, onQuickTransaction }) => {
  const [dateFilter, setDateFilter] = useState<'this_month' | 'last_month' | '3m' | 'ytd' | 'all'>('this_month');
  const [chartGranularity, setChartGranularity] = useState<'monthly' | 'weekly'>('monthly');

  const today = getTodayISO();
  const currentMonth = getCurrentMonthISO();

  // Filter transactions based on dateFilter
  const filteredTransactions = useMemo(() => {
    return store.transactions.filter((tx) => {
      if (dateFilter === 'all') return true;
      if (dateFilter === 'this_month') return tx.date.startsWith(currentMonth);
      if (dateFilter === 'last_month') {
        const lastM = addMonthsISO(`${currentMonth}-01`, -1).slice(0, 7);
        return tx.date.startsWith(lastM);
      }
      if (dateFilter === '3m') {
        const cutoff = addMonthsISO(today, -3);
        return tx.date >= cutoff;
      }
      if (dateFilter === 'ytd') {
        return tx.date.startsWith(today.slice(0, 4));
      }
      return true;
    });
  }, [store.transactions, dateFilter, currentMonth, today]);

  // Core Financial KPIs
  const kpis = useMemo(() => {
    const allIncome = store.transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const allExpenses = store.transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const totalBalance = allIncome - allExpenses;

    const periodIncome = filteredTransactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const periodExpenses = filteredTransactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);

    const savingsBalance = store.savingsGoals.reduce((s, g) => s + g.currentAmount, 0);

    return {
      totalBalance,
      periodIncome,
      periodExpenses,
      savingsBalance
    };
  }, [store.transactions, store.savingsGoals, filteredTransactions]);

  // Income vs Expenses Chart Series
  const cashflowSeries = useMemo(() => {
    if (chartGranularity === 'monthly') {
      const map = new Map<string, { label: string; income: number; expense: number }>();
      // Seed last 6 months
      for (let i = 5; i >= 0; i--) {
        const ym = addMonthsISO(`${currentMonth}-01`, -i).slice(0, 7);
        map.set(ym, { label: formatMonthLabel(ym), income: 0, expense: 0 });
      }
      store.transactions.forEach((tx) => {
        const ym = tx.date.slice(0, 7);
        if (map.has(ym)) {
          const entry = map.get(ym)!;
          if (tx.type === 'income') entry.income += tx.amount;
          else entry.expense += tx.amount;
        }
      });
      return Array.from(map.values());
    } else {
      // Weekly buckets (Last 6 weeks)
      const buckets: { label: string; start: string; end: string; income: number; expense: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const end = addDaysISO(today, -i * 7);
        const start = addDaysISO(end, -6);
        buckets.push({
          label: `${start.slice(5)}`,
          start,
          end,
          income: 0,
          expense: 0
        });
      }
      store.transactions.forEach((tx) => {
        const b = buckets.find((w) => tx.date >= w.start && tx.date <= w.end);
        if (b) {
          if (tx.type === 'income') b.income += tx.amount;
          else b.expense += tx.amount;
        }
      });
      return buckets;
    }
  }, [store.transactions, chartGranularity, currentMonth, today]);

  // Expense Category Breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    filteredTransactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
      });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions]);

  // Monthly Budgets Progress
  const currentMonthBudgets = useMemo(() => {
    return store.budgets
      .filter((b) => b.month === currentMonth)
      .map((b) => {
        const spent = store.transactions
          .filter((t) => t.type === 'expense' && t.category === b.category && t.date.startsWith(currentMonth))
          .reduce((s, t) => s + t.amount, 0);
        const pct = b.limitAmount > 0 ? Math.min(100, Math.round((spent / b.limitAmount) * 100)) : 0;
        return { ...b, spent, pct };
      });
  }, [store.budgets, store.transactions, currentMonth]);

  const recentTransactions = useMemo(() => {
    return [...store.transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [store.transactions]);

  const periodLabelMap: Record<typeof dateFilter, string> = {
    this_month: 'This Month',
    last_month: 'Last Month',
    '3m': 'Last 3 Months',
    ytd: 'Year to Date',
    all: 'All Time'
  };

  return (
    <div className="space-y-6">
      {/* Header Controls & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Financial Overview
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Take control. Track smarter. Grow financially.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Filter */}
          <div className="relative">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="pl-3 pr-8 py-2 text-xs sm:text-sm font-medium rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="3m">Last 3 Months</option>
              <option value="ytd">Year to Date</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => onQuickTransaction('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Income
          </button>

          <button
            type="button"
            onClick={() => onQuickTransaction('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Net Balance
            </span>
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-3 truncate">
            {formatCurrency(kpis.totalBalance, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Cumulative income minus expenses
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Income ({periodLabelMap[dateFilter]})
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-3 truncate">
            {formatCurrency(kpis.periodIncome, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {filteredTransactions.filter((t) => t.type === 'income').length} income entries
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Expenses ({periodLabelMap[dateFilter]})
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-3 truncate">
            {formatCurrency(kpis.periodExpenses, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {filteredTransactions.filter((t) => t.type === 'expense').length} expense entries
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Savings Balance
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 flex items-center justify-center">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-3 truncate">
            {formatCurrency(kpis.savingsBalance, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Across {store.savingsGoals.length} active savings {store.savingsGoals.length === 1 ? 'goal' : 'goals'}
          </p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income vs Expenses Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Income vs. Expenses
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cashflow comparison over recent {chartGranularity === 'monthly' ? 'months' : 'weeks'}
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setChartGranularity('monthly')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  chartGranularity === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setChartGranularity('weekly')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  chartGranularity === 'weekly'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Weekly
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashflowSeries} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  tickFormatter={(val) => formatCurrency(val, currency, true)}
                  width={76}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value), currency)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="expense" name="Expenses" fill="#94A3B8" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Breakdown */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs flex flex-col">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Spending Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              By category ({periodLabelMap[dateFilter]})
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <PieChartIcon className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                No expenses in this period
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Record an expense to see category distribution.
              </p>
            </div>
          ) : (
            <>
              <div className="h-48 w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatCurrency(Number(val), currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2 overflow-y-auto max-h-36 pr-1">
                {categoryBreakdown.slice(0, 5).map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white ml-2">
                      {formatCurrency(item.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Grid: Recent Transactions, Budget Progress, Savings Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Transactions
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your latest recorded financial activity
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                No transactions recorded yet
              </p>
              <button
                type="button"
                onClick={() => onQuickTransaction('expense')}
                className="mt-3 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white"
              >
                Add First Transaction
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTransactions.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {tx.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {tx.category} • {tx.paymentMethod} • {formatDisplayDate(tx.date)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold whitespace-nowrap ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Budgets & Savings */}
        <div className="space-y-6">
          {/* Monthly Budget Watch */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Budgets
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Manage
              </button>
            </div>

            {currentMonthBudgets.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No budgets configured for {formatMonthLabel(currentMonth)}.
              </p>
            ) : (
              <div className="space-y-3.5">
                {currentMonthBudgets.slice(0, 4).map((b) => {
                  const barColor =
                    b.spent > b.limitAmount
                      ? 'bg-rose-500'
                      : b.pct >= 75
                      ? 'bg-amber-500'
                      : 'bg-emerald-600';
                  return (
                    <div key={b.id}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {b.category}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {formatCurrency(b.spent, currency, true)} /{' '}
                          {formatCurrency(b.limitAmount, currency, true)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${Math.min(100, b.pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Savings Goals Snapshot */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Savings Goals
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('savings')}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Details
              </button>
            </div>

            {store.savingsGoals.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No savings goals created yet.
              </p>
            ) : (
              <div className="space-y-3.5">
                {store.savingsGoals.slice(0, 3).map((g) => {
                  const pct =
                    g.targetAmount > 0
                      ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                      : 0;
                  return (
                    <div key={g.id}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 truncate pr-2">
                          {g.name}
                        </span>
                        <span className="font-bold text-emerald-600">{pct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MODULE 2: TRANSACTIONS MANAGEMENT
// ============================================================================

const TransactionFormModal: React.FC<{
  open: boolean;
  initialData?: Transaction | null;
  defaultType?: TransactionType;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (payload: Omit<Transaction, 'id' | 'userId' | 'createdAt'>, editId?: string) => void;
}> = ({ open, initialData, defaultType = 'expense', currency, onClose, onSave }) => {
  const [type, setType] = useState<TransactionType>(initialData?.type || defaultType);
  const [title, setTitle] = useState(initialData?.title || '');
  const [amount, setAmount] = useState(initialData ? String(initialData.amount) : '');
  const [category, setCategory] = useState(
    initialData?.category || (defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0])
  );
  const [date, setDate] = useState(initialData?.date || getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialData?.paymentMethod || 'M-Pesa'
  );
  const [description, setDescription] = useState(initialData?.description || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      const nextType = initialData?.type || defaultType;
      setType(nextType);
      setTitle(initialData?.title || '');
      setAmount(initialData ? String(initialData.amount) : '');
      setCategory(
        initialData?.category ||
          (nextType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0])
      );
      setDate(initialData?.date || getTodayISO());
      setPaymentMethod(initialData?.paymentMethod || 'M-Pesa');
      setDescription(initialData?.description || '');
      setError('');
    }
  }, [open, initialData, defaultType]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(nextType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!title.trim()) {
      setError('Please enter a transaction title.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    if (!date) {
      setError('Please select a transaction date.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        amount: Math.round(numericAmount * 100) / 100,
        type,
        category,
        date,
        paymentMethod,
        description: description.trim() || undefined
      },
      initialData?.id
    );
  };

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {initialData ? 'Edit Transaction' : 'Record New Transaction'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                type === 'expense'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Expense (-)
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                type === 'income'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Income (+)
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Transaction Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'income' ? 'e.g., Monthly Salary' : 'e.g., Naivas Supermarket'}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Amount ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes, receipt reference, or merchant details..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              {initialData ? 'Save Changes' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const TransactionsModule: React.FC<{
  transactions: Transaction[];
  currency: CurrencyCode;
  onSaveTransaction: (payload: Omit<Transaction, 'id' | 'userId' | 'createdAt'>, editId?: string) => void;
  onDeleteTransaction: (id: string) => void;
  addToast: (type: ToastMessage['type'], text: string) => void;
}> = ({ transactions, currency, onSaveTransaction, onDeleteTransaction, addToast }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const allCategories = useMemo(
    () => Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])),
    []
  );

  const filtered = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (dateFrom && tx.date < dateFrom) return false;
        if (dateTo && tx.date > dateTo) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = tx.title.toLowerCase().includes(q);
          const matchDesc = (tx.description || '').toLowerCase().includes(q);
          const matchCat = tx.category.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') return b.date.localeCompare(a.date);
        if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
        if (sortBy === 'amount_desc') return b.amount - a.amount;
        return a.amount - b.amount;
      });
  }, [transactions, typeFilter, categoryFilter, dateFrom, dateTo, searchQuery, sortBy]);

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      addToast('warning', 'No transactions to export.');
      return;
    }
    const headers = ['Date', 'Title', 'Type', 'Category', 'Amount', 'Currency', 'Payment Method', 'Description'];
    const rows = filtered.map((t) => [
      t.date,
      `"${t.title.replace(/"/g, '""')}"`,
      t.type,
      `"${t.category}"`,
      t.amount.toFixed(2),
      currency,
      `"${t.paymentMethod}"`,
      `"${(t.description || '').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pocketpilot_transactions_${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', `Exported ${filtered.length} transactions to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Transactions Ledger
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track, search, filter, and audit every income and expense record.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, notes, category..."
              className="w-full pl-9 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Type */}
          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60"
            >
              <option value="all">All Types</option>
              <option value="income">Income Only</option>
              <option value="expense">Expenses Only</option>
            </select>
          </div>

          {/* Category */}
          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60"
            >
              <option value="all">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>
        </div>

        {/* Date Range Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500 font-medium">Date Range:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            {(searchQuery || typeFilter !== 'all' || categoryFilter !== 'all' || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('all');
                  setCategoryFilter('all');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="text-emerald-600 font-semibold hover:underline ml-2"
              >
                Reset Filters
              </button>
            )}
          </div>
          <span className="text-slate-500">
            Showing <strong>{filtered.length}</strong> of {transactions.length} records
          </span>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <ArrowLeftRight className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No matching transactions found
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
            {transactions.length === 0
              ? 'Start recording your income and expenses to build your financial history.'
              : 'Try adjusting your search keywords or clearing active date and category filters.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 text-white"
          >
            <Plus className="w-4 h-4" /> Record Transaction
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Responsive Table */}
          <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Transaction</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Payment</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4 text-right">Amount</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filtered.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              tx.type === 'income' ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{tx.title}</p>
                            {tx.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                                {tx.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-bold whitespace-nowrap ${
                          tx.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded-md mb-1 ${
                        tx.type === 'income'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400'
                      }`}
                    >
                      {tx.type}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{tx.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {tx.category} • {tx.paymentMethod}
                    </p>
                  </div>
                  <p
                    className={`text-sm font-bold ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </p>
                </div>
                {tx.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{tx.description}</p>
                )}
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-400">{formatDisplayDate(tx.date)}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTx(tx);
                        setModalOpen(true);
                      }}
                      className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(tx)}
                      className="px-2.5 py-1 text-xs font-medium rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Modal */}
      <TransactionFormModal
        open={modalOpen}
        initialData={editingTx}
        currency={currency}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={(payload, editId) => {
          onSaveTransaction(payload, editId);
          setModalOpen(false);
          setEditingTx(null);
        }}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Transaction?"
        description={`Are you sure you want to delete "${deleteTarget?.title}" (${
          deleteTarget ? formatCurrency(deleteTarget.amount, currency) : ''
        })? This will immediately recalculate your balances and budgets.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteTransaction(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};

// ============================================================================
// MODULE 3: BUDGET MANAGEMENT
// ============================================================================

const BudgetsModule: React.FC<{
  budgets: Budget[];
  transactions: Transaction[];
  currency: CurrencyCode;
  userId: string;
  onUpdateStore: (updater: (prev: UserFinancialStore) => UserFinancialStore) => void;
  addToast: (type: ToastMessage['type'], text: string) => void;
}> = ({ budgets, transactions, currency, userId, onUpdateStore, addToast }) => {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);

  // Form states
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [limitAmount, setLimitAmount] = useState('');
  const [formError, setFormError] = useState('');

  const monthBudgets = useMemo(() => {
    return budgets
      .filter((b) => b.month === selectedMonth)
      .map((b) => {
        const spent = transactions
          .filter(
            (t) =>
              t.type === 'expense' && t.category === b.category && t.date.startsWith(selectedMonth)
          )
          .reduce((s, t) => s + t.amount, 0);
        const remaining = b.limitAmount - spent;
        const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
        return { ...b, spent, remaining, pct };
      });
  }, [budgets, transactions, selectedMonth]);

  const totals = useMemo(() => {
    const totalLimit = monthBudgets.reduce((s, b) => s + b.limitAmount, 0);
    const totalSpent = monthBudgets.reduce((s, b) => s + b.spent, 0);
    return {
      totalLimit,
      totalSpent,
      totalRemaining: totalLimit - totalSpent
    };
  }, [monthBudgets]);

  const openCreateModal = () => {
    setEditingBudget(null);
    const usedCats = new Set(monthBudgets.map((b) => b.category));
    const available = EXPENSE_CATEGORIES.find((c) => !usedCats.has(c)) || EXPENSE_CATEGORIES[0];
    setCategory(available);
    setLimitAmount('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (b: Budget) => {
    setEditingBudget(b);
    setCategory(b.category);
    setLimitAmount(String(b.limitAmount));
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(limitAmount);
    if (!Number.isFinite(num) || num <= 0) {
      setFormError('Please enter a valid positive monthly spending limit.');
      return;
    }

    if (!editingBudget && monthBudgets.some((b) => b.category === category)) {
      setFormError(`A budget for "${category}" already exists for ${formatMonthLabel(selectedMonth)}.`);
      return;
    }

    onUpdateStore((prev) => {
      if (editingBudget) {
        return {
          ...prev,
          budgets: prev.budgets.map((b) =>
            b.id === editingBudget.id ? { ...b, category, limitAmount: num } : b
          )
        };
      }
      const created: Budget = {
        id: generateUUID(),
        userId,
        category,
        limitAmount: num,
        month: selectedMonth
      };
      return {
        ...prev,
        budgets: [...prev.budgets, created]
      };
    });

    setModalOpen(false);
    addToast('success', editingBudget ? 'Budget updated.' : 'Monthly budget created.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Monthly Budgets
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Set category spending caps and receive automatic warnings before overspending.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 text-sm font-medium rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          />
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
          >
            <Plus className="w-4 h-4" />
            New Budget
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Budgeted ({formatMonthLabel(selectedMonth)})
          </span>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {formatCurrency(totals.totalLimit, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Spent in Budgeted Categories
          </span>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {formatCurrency(totals.totalSpent, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Remaining Allowance
          </span>
          <p
            className={`text-2xl font-bold mt-2 ${
              totals.totalRemaining < 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {formatCurrency(totals.totalRemaining, currency)}
          </p>
        </div>
      </div>

      {/* Budgets Grid */}
      {monthBudgets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center">
          <PieChartIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No budgets set for {formatMonthLabel(selectedMonth)}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
            Create category spending limits for Housing, Food & Dining, or Transport to monitor your
            monthly burn rate.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 text-white"
          >
            <Plus className="w-4 h-4" /> Create Category Budget
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {monthBudgets.map((b) => {
            const isExceeded = b.spent > b.limitAmount;
            const isWarning = !isExceeded && b.pct >= 75;
            const barColor = isExceeded
              ? 'bg-rose-500'
              : isWarning
              ? 'bg-amber-500'
              : 'bg-emerald-600';

            return (
              <div
                key={b.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {b.category}
                        </h3>
                        {isExceeded && (
                          <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300">
                            Limit Exceeded
                          </span>
                        )}
                        {isWarning && (
                          <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                            Approaching Limit ({b.pct}%)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Monthly Limit: <strong>{formatCurrency(b.limitAmount, currency)}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(b)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Spent: {formatCurrency(b.spent, currency)}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{b.pct}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${Math.min(100, b.pct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Remaining</span>
                  <span
                    className={`font-bold ${
                      b.remaining < 0
                        ? 'text-rose-600'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {b.remaining < 0
                      ? `Over by ${formatCurrency(Math.abs(b.remaining), currency)}`
                      : formatCurrency(b.remaining, currency)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold">
                {editingBudget ? 'Edit Category Budget' : 'Create Monthly Budget'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="mt-4 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5">Expense Category</label>
                <select
                  value={category}
                  disabled={Boolean(editingBudget)}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-60"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Monthly Limit ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={limitAmount}
                  onChange={(e) => setLimitAmount(e.target.value)}
                  placeholder="e.g., 25000"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Budget?"
        description={`Remove the ${deleteTarget?.category} budget for ${formatMonthLabel(
          selectedMonth
        )}? Your underlying transactions will remain intact.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onUpdateStore((prev) => ({
              ...prev,
              budgets: prev.budgets.filter((b) => b.id !== deleteTarget.id)
            }));
            setDeleteTarget(null);
            addToast('success', 'Budget deleted.');
          }
        }}
      />
    </div>
  );
};

// ============================================================================
// MODULE 4: SAVINGS GOALS
// ============================================================================

const SavingsModule: React.FC<{
  goals: SavingsGoal[];
  currency: CurrencyCode;
  userId: string;
  preferences: UserPreferences;
  onUpdateStore: (updater: (prev: UserFinancialStore) => UserFinancialStore) => void;
  addToast: (type: ToastMessage['type'], text: string) => void;
}> = ({ goals, currency, userId, preferences, onUpdateStore, addToast }) => {
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [contribGoal, setContribGoal] = useState<SavingsGoal | null>(null);
  const [historyGoal, setHistoryGoal] = useState<SavingsGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);

  // Goal Form State
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [initialDeposit, setInitialDeposit] = useState('');
  const [targetDate, setTargetDate] = useState(addMonthsISO(getTodayISO(), 6));
  const [category, setCategory] = useState('Emergency Reserve');
  const [formError, setFormError] = useState('');

  // Contribution Form State
  const [contribAmount, setContribAmount] = useState('');
  const [contribDate, setContribDate] = useState(getTodayISO());
  const [contribNote, setContribNote] = useState('');

  const totals = useMemo(() => {
    const saved = goals.reduce((s, g) => s + g.currentAmount, 0);
    const target = goals.reduce((s, g) => s + g.targetAmount, 0);
    return {
      saved,
      target,
      remaining: Math.max(0, target - saved)
    };
  }, [goals]);

  const openNewGoal = () => {
    setEditingGoal(null);
    setName('');
    setTargetAmount('');
    setInitialDeposit('');
    setTargetDate(addMonthsISO(getTodayISO(), 6));
    setCategory('Emergency Reserve');
    setFormError('');
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditingGoal(g);
    setName(g.name);
    setTargetAmount(String(g.targetAmount));
    setTargetDate(g.targetDate);
    setCategory(g.category);
    setFormError('');
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseFloat(targetAmount);
    const initNum = parseFloat(initialDeposit) || 0;

    if (!name.trim()) {
      setFormError('Please enter a goal name.');
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      setFormError('Target amount must be greater than zero.');
      return;
    }
    if (!targetDate) {
      setFormError('Please select a target date.');
      return;
    }

    onUpdateStore((prev) => {
      if (editingGoal) {
        return {
          ...prev,
          savingsGoals: prev.savingsGoals.map((g) =>
            g.id === editingGoal.id
              ? { ...g, name: name.trim(), targetAmount: targetNum, targetDate, category }
              : g
          )
        };
      }
      const goalId = generateUUID();
      const contributions: SavingsContribution[] =
        initNum > 0
          ? [{ id: generateUUID(), goalId, amount: initNum, date: getTodayISO(), note: 'Initial deposit' }]
          : [];
      const created: SavingsGoal = {
        id: goalId,
        userId,
        name: name.trim(),
        targetAmount: targetNum,
        currentAmount: initNum,
        targetDate,
        category,
        contributions,
        createdAt: new Date().toISOString()
      };
      return {
        ...prev,
        savingsGoals: [created, ...prev.savingsGoals]
      };
    });

    setGoalModalOpen(false);
    addToast('success', editingGoal ? 'Savings goal updated.' : 'Savings goal created.');
  };

  const handleAddContribution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const amt = parseFloat(contribAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      addToast('error', 'Please enter a valid positive contribution amount.');
      return;
    }

    onUpdateStore((prev) => {
      const updatedGoals = prev.savingsGoals.map((g) => {
        if (g.id !== contribGoal.id) return g;
        const nextAmount = g.currentAmount + amt;
        const newEntry: SavingsContribution = {
          id: generateUUID(),
          goalId: g.id,
          amount: amt,
          date: contribDate,
          note: contribNote.trim() || undefined
        };
        return {
          ...g,
          currentAmount: nextAmount,
          contributions: [newEntry, ...g.contributions]
        };
      });

      const targetGoal = updatedGoals.find((g) => g.id === contribGoal.id);
      const newNotifications = [...prev.notifications];
      if (targetGoal && preferences.goalMilestones) {
        const pct = Math.round((targetGoal.currentAmount / targetGoal.targetAmount) * 100);
        if (pct >= 100) {
          newNotifications.unshift({
            id: generateUUID(),
            userId,
            title: `Goal Completed: ${targetGoal.name}!`,
            message: `Congratulations! You reached 100% of your ${formatCurrency(
              targetGoal.targetAmount,
              currency
            )} savings target.`,
            category: 'savings',
            severity: 'success',
            read: false,
            createdAt: new Date().toISOString()
          });
        } else if (pct >= 50) {
          newNotifications.unshift({
            id: generateUUID(),
            userId,
            title: `Savings Milestone: ${pct}% Reached`,
            message: `"${targetGoal.name}" is now at ${formatCurrency(
              targetGoal.currentAmount,
              currency
            )} (${pct}% of target).`,
            category: 'savings',
            severity: 'success',
            read: false,
            createdAt: new Date().toISOString()
          });
        }
      }

      return {
        ...prev,
        savingsGoals: updatedGoals,
        notifications: newNotifications
      };
    });

    setContribGoal(null);
    setContribAmount('');
    setContribNote('');
    addToast('success', 'Contribution added to goal!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Savings Goals
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Build dedicated reserves, track contributions, and monitor your monthly savings pace.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewGoal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Savings Goal
        </button>
      </div>

      {/* Totals Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Saved
          </span>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
            {formatCurrency(totals.saved, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Combined Target
          </span>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {formatCurrency(totals.target, currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Remaining to Target
          </span>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {formatCurrency(totals.remaining, currency)}
          </p>
        </div>
      </div>

      {/* Goals Cards */}
      {goals.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center">
          <Target className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No savings goals yet
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
            Set up an Emergency Fund, Land Deposit, or Equipment Upgrade goal to track your
            progress visually.
          </p>
          <button
            type="button"
            onClick={openNewGoal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 text-white"
          >
            <Plus className="w-4 h-4" /> Create First Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {goals.map((g) => {
            const pct =
              g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);

            // Calculate months left & monthly required pace
            const todayDate = new Date();
            const endDate = new Date(g.targetDate + 'T00:00:00');
            const monthsDiff = Math.max(
              1,
              (endDate.getFullYear() - todayDate.getFullYear()) * 12 +
                (endDate.getMonth() - todayDate.getMonth())
            );
            const monthlyPace = remaining > 0 ? remaining / monthsDiff : 0;

            return (
              <div
                key={g.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                        {g.category}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                        {g.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditGoal(g)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(g)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-lg font-bold text-slate-900 dark:text-white">
                        {formatCurrency(g.currentAmount, currency)}
                      </span>
                      <span className="text-xs font-bold text-emerald-600">{pct}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
                      <span>Target: {formatCurrency(g.targetAmount, currency)}</span>
                      <span>Remaining: {formatCurrency(remaining, currency)}</span>
                    </div>
                  </div>

                  {/* Pace & Target Date Info */}
                  <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Target Date</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {formatDisplayDate(g.targetDate)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Required Pace</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {remaining === 0
                          ? 'Goal Reached!'
                          : `${formatCurrency(monthlyPace, currency)} / mo`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setContribGoal(g);
                      setContribAmount('');
                      setContribDate(getTodayISO());
                      setContribNote('');
                    }}
                    className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                  >
                    + Add Contribution
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryGoal(g)}
                    className="py-2 px-3 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    title="Contribution History"
                  >
                    <History className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      {goalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold">
                {editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
              </h3>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="p-1 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="mt-4 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5">Goal Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Emergency Fund or Plot Deposit"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Target Amount ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    placeholder="500000"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Target Date</label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="Emergency Reserve">Emergency Reserve</option>
                    <option value="Real Estate">Real Estate</option>
                    <option value="Investments">Investments</option>
                    <option value="Education">Education</option>
                    <option value="Travel">Travel</option>
                    <option value="Equipment">Equipment</option>
                    <option value="General">General</option>
                  </select>
                </div>

                {!editingGoal && (
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Initial Deposit ({currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={initialDeposit}
                      onChange={(e) => setInitialDeposit(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {editingGoal ? 'Update Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Contribution Modal */}
      {contribGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold">Add Savings Contribution</h3>
                <p className="text-xs text-slate-500">{contribGoal.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setContribGoal(null)}
                className="p-1 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddContribution} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Contribution Amount ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  placeholder="10000"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Deposit Date</label>
                <input
                  type="date"
                  required
                  value={contribDate}
                  onChange={(e) => setContribDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Note (Optional)</label>
                <input
                  type="text"
                  value={contribNote}
                  onChange={(e) => setContribNote(e.target.value)}
                  placeholder="e.g., Monthly MMF standing order"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContribGoal(null)}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Confirm Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribution History Modal */}
      {historyGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold">Contribution History</h3>
                <p className="text-xs text-slate-500">{historyGoal.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryGoal(null)}
                className="p-1 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {historyGoal.contributions.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No contributions logged yet.</p>
              ) : (
                historyGoal.contributions.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {c.note || 'Savings Deposit'}
                      </p>
                      <p className="text-slate-400 mt-0.5">{formatDisplayDate(c.date)}</p>
                    </div>
                    <span className="font-bold text-emerald-600">
                      +{formatCurrency(c.amount, currency)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Savings Goal?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? All contribution history for this goal will be removed.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onUpdateStore((prev) => ({
              ...prev,
              savingsGoals: prev.savingsGoals.filter((g) => g.id !== deleteTarget.id)
            }));
            setDeleteTarget(null);
            addToast('success', 'Savings goal deleted.');
          }
        }}
      />
    </div>
  );
};

// ============================================================================
// MODULE 5: FINANCIAL ANALYTICS
// ============================================================================

const AnalyticsModule: React.FC<{
  transactions: Transaction[];
  currency: CurrencyCode;
}> = ({ transactions, currency }) => {
  const [period, setPeriod] = useState<'6m' | '12m' | 'ytd'>('6m');
  const currentMonth = getCurrentMonthISO();
  const currentYear = getTodayISO().slice(0, 4);

  const monthlySummaries = useMemo(() => {
    const monthsList: string[] = [];
    if (period === 'ytd') {
      const curM = Number(currentMonth.slice(5, 7));
      for (let m = 1; m <= curM; m++) {
        monthsList.push(`${currentYear}-${String(m).padStart(2, '0')}`);
      }
    } else {
      const count = period === '12m' ? 12 : 6;
      for (let i = count - 1; i >= 0; i--) {
        monthsList.push(addMonthsISO(`${currentMonth}-01`, -i).slice(0, 7));
      }
    }

    return monthsList.map((ym) => {
      const mTxs = transactions.filter((t) => t.date.startsWith(ym));
      const income = mTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expense = mTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const net = income - expense;
      const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;
      return {
        ym,
        label: formatMonthLabel(ym),
        income,
        expense,
        net,
        savingsRate
      };
    });
  }, [transactions, period, currentMonth, currentYear]);

  const periodSet = useMemo(() => new Set(monthlySummaries.map((m) => m.ym)), [monthlySummaries]);

  const topCategories = useMemo(() => {
    const map = new Map<string, number>();
    let totalExp = 0;
    transactions
      .filter((t) => t.type === 'expense' && periodSet.has(t.date.slice(0, 7)))
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
        totalExp += t.amount;
      });

    return Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        share: totalExp > 0 ? Math.round((amount / totalExp) * 100) : 0
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, periodSet]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Financial Analytics & Reports
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Deep-dive cashflow comparisons, net savings trends, and category intelligence.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 self-start sm:self-auto">
          {[
            { id: '6m', label: 'Last 6 Months' },
            { id: '12m', label: 'Last 12 Months' },
            { id: 'ytd', label: 'Year to Date' }
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id as any)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                period === opt.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income vs Expense Report */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Monthly Income vs. Expenses
          </h3>
          <p className="text-xs text-slate-500 mb-5">Side-by-side cash inflow and outflow</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySummaries}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                  width={74}
                />
                <Tooltip formatter={(val) => formatCurrency(Number(val), currency)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#059669" radius={[5, 5, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill="#F43F5E" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Net Savings Trend */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Net Cashflow & Savings Trend
          </h3>
          <p className="text-xs text-slate-500 mb-5">Monthly surplus or deficit trajectory</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySummaries}>
                <defs>
                  <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                  width={74}
                />
                <Tooltip formatter={(val) => formatCurrency(Number(val), currency)} />
                <Area
                  type="monotone"
                  dataKey="net"
                  name="Net Savings"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#netGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Spending Categories & Monthly Financial Summary Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Spending Categories */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Top Spending Categories
          </h3>
          <p className="text-xs text-slate-500 mb-4">Ranked by total expenditure in period</p>

          {topCategories.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No expense data in selected period.</p>
          ) : (
            <div className="space-y-4">
              {topCategories.map((item, idx) => (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {idx + 1}. {item.category}
                    </span>
                    <span className="text-slate-500">
                      {formatCurrency(item.amount, currency)} ({item.share}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.share}%`,
                        backgroundColor: CHART_COLORS[idx % CHART_COLORS.length]
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Monthly Financial Summary Table */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs overflow-hidden">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Monthly Financial Summary
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Complete breakdown of monthly inflows, outflows, and savings rate
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Month</th>
                  <th className="py-2.5 px-3 text-right">Income</th>
                  <th className="py-2.5 px-3 text-right">Expenses</th>
                  <th className="py-2.5 px-3 text-right">Net Cashflow</th>
                  <th className="py-2.5 pl-3 text-right">Savings Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                {[...monthlySummaries].reverse().map((row) => (
                  <tr key={row.ym}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                      {row.label}
                    </td>
                    <td className="py-3 px-3 text-right text-emerald-600 font-medium">
                      {formatCurrency(row.income, currency)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-300">
                      {formatCurrency(row.expense, currency)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-bold ${
                        row.net >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {formatCurrency(row.net, currency)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <span
                        className={`px-2 py-0.5 text-xs font-semibold rounded-md ${
                          row.savingsRate >= 20
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400'
                            : row.savingsRate > 0
                            ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400'
                        }`}
                      >
                        {row.savingsRate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MODULE 6: RECURRING TRANSACTIONS
// ============================================================================

const RecurringModule: React.FC<{
  recurring: RecurringTransaction[];
  currency: CurrencyCode;
  userId: string;
  onUpdateStore: (updater: (prev: UserFinancialStore) => UserFinancialStore) => void;
  onRecordTransaction: (payload: Omit<Transaction, 'id' | 'userId' | 'createdAt'>) => void;
  addToast: (type: ToastMessage['type'], text: string) => void;
}> = ({ recurring, currency, userId, onUpdateStore, onRecordTransaction, addToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RecurringTransaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecurringTransaction | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [nextDueDate, setNextDueDate] = useState(getTodayISO());
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('M-Pesa');

  const today = getTodayISO();

  const openCreate = () => {
    setEditingItem(null);
    setName('');
    setAmount('');
    setType('expense');
    setFrequency('monthly');
    setStartDate(today);
    setNextDueDate(today);
    setCategory(EXPENSE_CATEGORIES[0]);
    setPaymentMethod('M-Pesa');
    setModalOpen(true);
  };

  const openEdit = (item: RecurringTransaction) => {
    setEditingItem(item);
    setName(item.name);
    setAmount(String(item.amount));
    setType(item.type);
    setFrequency(item.frequency);
    setStartDate(item.startDate);
    setNextDueDate(item.nextDueDate);
    setCategory(item.category);
    setPaymentMethod(item.paymentMethod);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) {
      addToast('error', 'Please enter a valid name and positive amount.');
      return;
    }

    onUpdateStore((prev) => {
      if (editingItem) {
        return {
          ...prev,
          recurring: prev.recurring.map((r) =>
            r.id === editingItem.id
              ? {
                  ...r,
                  name: name.trim(),
                  amount: num,
                  type,
                  frequency,
                  startDate,
                  nextDueDate,
                  category,
                  paymentMethod
                }
              : r
          )
        };
      }
      const created: RecurringTransaction = {
        id: generateUUID(),
        userId,
        name: name.trim(),
        amount: num,
        type,
        frequency,
        startDate,
        nextDueDate,
        category,
        paymentMethod
      };
      return {
        ...prev,
        recurring: [created, ...prev.recurring]
      };
    });

    setModalOpen(false);
    addToast('success', editingItem ? 'Recurring schedule updated.' : 'Recurring schedule created.');
  };

  // Explicit user-triggered recording (never falsely claiming automatic background runs)
  const handleProcessNow = (item: RecurringTransaction) => {
    onRecordTransaction({
      title: item.name,
      amount: item.amount,
      type: item.type,
      category: item.category,
      date: today,
      paymentMethod: item.paymentMethod,
      description: `Recorded from ${item.frequency} recurring schedule`
    });

    const nextDate = advanceRecurringDate(item.nextDueDate, item.frequency);
    onUpdateStore((prev) => ({
      ...prev,
      recurring: prev.recurring.map((r) =>
        r.id === item.id
          ? { ...r, lastProcessedDate: today, nextDueDate: nextDate }
          : r
      )
    }));

    addToast(
      'success',
      `Logged "${item.name}" to Transactions and advanced next due date to ${formatDisplayDate(
        nextDate
      )}.`
    );
  };

  const sortedRecurring = useMemo(
    () => [...recurring].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [recurring]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Recurring Transactions
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage scheduled salaries, rent, subscriptions, and utility bills.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Recurring Item
        </button>
      </div>

      {/* Transparent Processing Notice */}
      <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
        <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <span>
          Upcoming schedules are tracked below. Click <strong>Record Now</strong> when a scheduled
          payment clears to log it into your Transactions ledger and advance its next due date.
        </span>
      </div>

      {sortedRecurring.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center">
          <Repeat className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No recurring schedules yet
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
            Add your monthly salary, rent, internet bill, or gym membership so you never miss an
            upcoming due date.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 text-white"
          >
            <Plus className="w-4 h-4" /> Add Recurring Schedule
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedRecurring.map((item) => {
            const isDueSoon = item.nextDueDate <= addDaysISO(today, 3);
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md ${
                            item.type === 'income'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {item.frequency}
                        </span>
                        {isDueSoon && (
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                            Due Soon
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.category} • {item.paymentMethod}
                      </p>
                    </div>

                    <p
                      className={`text-base font-bold ${
                        item.type === 'income' ? 'text-emerald-600' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.type === 'income' ? '+' : '-'}
                      {formatCurrency(item.amount, currency)}
                    </p>
                  </div>

                  <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 block">Next Due Date</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {formatDisplayDate(item.nextDueDate)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Last Recorded</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {item.lastProcessedDate ? formatDisplayDate(item.lastProcessedDate) : 'Not yet'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleProcessNow(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Play className="w-3.5 h-3.5" /> Record Now
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold">
                {editingItem ? 'Edit Recurring Schedule' : 'New Recurring Transaction'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setType('expense');
                    setCategory(EXPENSE_CATEGORIES[0]);
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg ${
                    type === 'expense'
                      ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Recurring Expense
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setType('income');
                    setCategory(INCOME_CATEGORIES[0]);
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg ${
                    type === 'income'
                      ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Recurring Income
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Transaction Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Safaricom Home Fiber"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Amount ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="4100"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Frequency</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Next Due Date</label>
                  <input
                    type="date"
                    required
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {(type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Recurring Schedule?"
        description={`Stop tracking "${deleteTarget?.name}" as a recurring schedule? Previously recorded transactions will remain in your history.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onUpdateStore((prev) => ({
              ...prev,
              recurring: prev.recurring.filter((r) => r.id !== deleteTarget.id)
            }));
            setDeleteTarget(null);
            addToast('success', 'Recurring schedule deleted.');
          }
        }}
      />
    </div>
  );
};

// ============================================================================
// MODULE 7: NOTIFICATIONS CENTER
// ============================================================================

const NotificationsModule: React.FC<{
  notifications: AppNotification[];
  onUpdateStore: (updater: (prev: UserFinancialStore) => UserFinancialStore) => void;
  addToast: (type: ToastMessage['type'], text: string) => void;
}> = ({ notifications, onUpdateStore, addToast }) => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible = useMemo(() => {
    return notifications.filter((n) => (filter === 'unread' ? !n.read : true));
  }, [notifications, filter]);

  const markRead = (id: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    }));
  };

  const markAllRead = () => {
    onUpdateStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true }))
    }));
    addToast('success', 'All notifications marked as read.');
  };

  const clearRead = () => {
    onUpdateStore((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => !n.read)
    }));
    addToast('info', 'Cleared read notifications.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Notification Center
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time alerts for budget thresholds, savings milestones, and upcoming bills.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={markAllRead}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50"
          >
            Mark All Read
          </button>
          <button
            type="button"
            onClick={clearRead}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 hover:text-rose-600"
          >
            Clear Read
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg ${
            filter === 'all' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg ${
            filter === 'unread' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Unread ({notifications.filter((n) => !n.read).length})
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold">You&apos;re all caught up</h3>
          <p className="text-sm text-slate-500 mt-1">
            No {filter === 'unread' ? 'unread ' : ''}notifications to display right now.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((n) => {
            const badgeStyles =
              n.severity === 'danger'
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                : n.severity === 'warning'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                : n.severity === 'success'
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400'
                : 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300';

            return (
              <div
                key={n.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-all flex items-start justify-between gap-4 ${
                  n.read
                    ? 'bg-white/70 dark:bg-slate-900/60 border-slate-200/70 dark:border-slate-800/80'
                    : 'bg-white dark:bg-slate-900 border-emerald-500/40 shadow-2xs'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    {!n.read && <span className="w-2 h-2 rounded-full bg-emerald-600" />}
                    <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md ${badgeStyles}`}>
                      {n.category}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(n.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{n.message}</p>
                </div>

                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 whitespace-nowrap"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MODULE 8: PROFILE, SETTINGS & SUPABASE SCHEMA EXPLORER
// ============================================================================

const SettingsModule: React.FC<{
  user: UserAccount;
  isDemoMode: boolean;
  store: UserFinancialStore;
  onUpdateUser: (user: UserAccount) => void;
  onUpdateStore: (updater: (prev: UserFinancialStore) => UserFinancialStore) => void;
  onLogout: () => void;
  addToast: (type: ToastMessage['type'], text: string) => void;
}> = ({ user, isDemoMode, store, onUpdateUser, onUpdateStore, onLogout, addToast }) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'security' | 'database'>('profile');

  // Profile Form
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone || '');
  const [occupation, setOccupation] = useState(user.occupation || '');

  // Password Form
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  // SQL Copy state
  const [copiedSql, setCopiedSql] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      addToast('error', 'Full name cannot be empty.');
      return;
    }
    const updated: UserAccount = {
      ...user,
      fullName: fullName.trim(),
      phone: phone.trim(),
      occupation: occupation.trim()
    };

    if (!isDemoMode) {
      const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
      const users: UserAccount[] = usersRaw ? JSON.parse(usersRaw) : [];
      localStorage.setItem(
        STORAGE_KEYS.USERS,
        JSON.stringify(users.map((u) => (u.id === user.id ? updated : u)))
      );
    }
    onUpdateUser(updated);
    addToast('success', 'Profile information updated.');
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode) {
      addToast('warning', 'Password changes are disabled in Demo Workspace.');
      return;
    }
    if (encodePassword(currentPwd) !== user.passwordHash) {
      addToast('error', 'Current password is incorrect.');
      return;
    }
    if (newPwd.length < 6) {
      addToast('error', 'New password must be at least 6 characters.');
      return;
    }
    if (newPwd !== confirmPwd) {
      addToast('error', 'New passwords do not match.');
      return;
    }

    const updated = { ...user, passwordHash: encodePassword(newPwd) };
    const usersRaw = localStorage.getItem(STORAGE_KEYS.USERS);
    const users: UserAccount[] = usersRaw ? JSON.parse(usersRaw) : [];
    localStorage.setItem(
      STORAGE_KEYS.USERS,
      JSON.stringify(users.map((u) => (u.id === user.id ? updated : u)))
    );
    onUpdateUser(updated);
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    addToast('success', 'Password changed successfully.');
  };

  const handleCopySQL = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    addToast('success', 'Supabase PostgreSQL schema copied to clipboard!');
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Account & Workspace Settings
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, default currency, theme, security, and Supabase database schema.
        </p>
      </div>

      {/* Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'preferences', label: 'Currency & Preferences', icon: SlidersHorizontal },
          { id: 'security', label: 'Security', icon: Lock },
          { id: 'database', label: 'Supabase SQL Schema', icon: Database }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Profile */}
      {activeTab === 'profile' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs">
          <h3 className="text-base font-bold mb-4">Personal Information</h3>
          <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Email Address</label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+254 700 000 000"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Occupation / Role</label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="Software Engineer"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Save Profile Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Preferences */}
      {activeTab === 'preferences' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-6 max-w-2xl">
          <div>
            <h3 className="text-base font-bold">Currency & Display</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes immediately update all balances, charts, and inputs across PocketPilot.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Primary Currency</label>
                <select
                  value={store.preferences.currency}
                  onChange={(e) => {
                    const nextCur = e.target.value as CurrencyCode;
                    onUpdateStore((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, currency: nextCur }
                    }));
                    addToast('success', `Currency switched to ${nextCur}.`);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                    <option key={code} value={code}>
                      {code} — {CURRENCIES[code].name} ({CURRENCIES[code].symbol})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Appearance Theme</label>
                <select
                  value={store.preferences.theme}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, theme: e.target.value as 'light' | 'dark' }
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="light">Light Mode (Crisp SaaS)</option>
                  <option value="dark">Dark Mode (Slate Night)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-base font-bold">Notification Preferences</h3>
            {[
              {
                key: 'budgetAlerts' as const,
                title: 'Budget Threshold Warnings',
                desc: 'Notify when category spending reaches 80% or 100% of monthly limits.'
              },
              {
                key: 'goalMilestones' as const,
                title: 'Savings Goal Milestones',
                desc: 'Celebrate when you hit 50% and 100% of a savings target.'
              },
              {
                key: 'recurringReminders' as const,
                title: 'Upcoming Recurring Reminders',
                desc: 'Alert 3 days before scheduled bills or income dates.'
              }
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={store.preferences[item.key]}
                  onChange={(e) =>
                    onUpdateStore((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, [item.key]: e.target.checked }
                    }))
                  }
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Security & Session */}
      {activeTab === 'security' && (
        <div className="space-y-6 max-w-xl">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs">
            <h3 className="text-base font-bold mb-4">Change Account Password</h3>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">New Password</label>
                <input
                  type="password"
                  required
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Update Password
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs flex items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold">Sign Out of Workspace</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                End your active session on this browser.
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
            >
              <LogOut className="w-4 h-4" /> Log Out
            </button>
          </div>
        </div>
      )}

      {/* Tab 4: Production Supabase PostgreSQL Schema & RLS */}
      {activeTab === 'database' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold">
                  Supabase PostgreSQL Schema & Row Level Security (RLS)
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Production SQL migration covering all 8 tables (`profiles`, `transactions`,
                `budgets`, `savings_goals`, `savings_contributions`, `recurring_transactions`,
                `notifications`, `user_preferences`) with UUID keys, `NUMERIC(12,2)` precision,
                indexes, and strict `auth.uid()` RLS policies.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopySQL}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {copiedSql ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedSql ? 'Copied SQL' : 'Copy SQL Migration'}
            </button>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 text-slate-200 text-xs overflow-x-auto max-h-[460px] leading-relaxed font-mono">
            {SUPABASE_SQL_SCHEMA}
          </pre>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// TOAST CONTAINER
// ============================================================================

const ToastContainer: React.FC<{ toasts: ToastMessage[] }> = ({ toasts }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const colors =
          t.type === 'success'
            ? 'bg-slate-900 text-white border-emerald-500/40'
            : t.type === 'error'
            ? 'bg-rose-600 text-white border-rose-500'
            : t.type === 'warning'
            ? 'bg-amber-600 text-white border-amber-500'
            : 'bg-slate-800 text-white border-slate-700';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-xs font-medium flex items-center gap-2.5 ${colors}`}
          >
            {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {t.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
            {t.type === 'warning' && <AlertTriangle className="w-4 h-4 shrink-0" />}
            {t.type === 'info' && <Info className="w-4 h-4 text-sky-400 shrink-0" />}
            <span>{t.text}</span>
          </div>
        );
      })}
    </div>
  );
};