
// src/typesAndData.ts
// Core domain types, currency/date formatters, constants, and store factories for PocketPilot

export type CurrencyCode = 'KES' | 'USD' | 'EUR' | 'GBP';

export const CURRENCIES: Record<CurrencyCode, { name: string; symbol: string; locale: string }> = {
  KES: { name: 'Kenyan Shilling', symbol: 'KSh', locale: 'en-KE' },
  USD: { name: 'US Dollar', symbol: '$', locale: 'en-US' },
  EUR: { name: 'Euro', symbol: '€', locale: 'de-DE' },
  GBP: { name: 'British Pound', symbol: '£', locale: 'en-GB' }
};

export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'M-Pesa' | 'Bank' | 'Cash' | 'Card';

// Fixed: Export payment methods for securityGuard.ts
export const PAYMENT_METHODS: PaymentMethod[] = [
  'M-Pesa',
  'Bank',
  'Cash',
  'Card'
];

export interface Transaction {
  id: string;
  userId: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  paymentMethod: PaymentMethod;
  description?: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  limitAmount: number;
  month: string;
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
  targetDate: string;
  category: string;
  contributions: SavingsContribution[];
  createdAt: string;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurringTransaction {
  id: string;
  userId: string;
  name: string;
  amount: number;
  type: TransactionType;
  category: string;
  frequency: RecurringFrequency;
  startDate: string;
  nextDueDate: string;
  paymentMethod: PaymentMethod;
  active?: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'budget' | 'goal' | 'recurring' | 'general';
  severity: 'info' | 'warning' | 'success';
  read: boolean;
  createdAt: string;
}

export interface UserPreferences {
  currency: CurrencyCode;
  theme: 'light' | 'dark';
  budgetAlerts: boolean;
  goalMilestones: boolean;
  recurringReminders: boolean;
}

export interface UserFinancialStore {
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  recurring: RecurringTransaction[];
  notifications: AppNotification[];
  preferences: UserPreferences;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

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

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

export const STORAGE_KEYS = {
  SESSION: 'pocketpilot_session_v1',
  USERS: 'pocketpilot_users_v1',
  DATA_PREFIX: 'pocketpilot_store_v1_'
} as const;

export const INCOME_CATEGORIES: string[] = [
  'Salary',
  'Business & Freelance',
  'Side Hustle',
  'Dividends & Investments',
  'Gifts & Refunds',
  'Other Income'
];

export const EXPENSE_CATEGORIES: string[] = [
  'Food & Dining',
  'Transport',
  'Housing & Rent',
  'Utilities & Bills',
  'Mobile & Internet',
  'Healthcare',
  'Shopping',
  'Entertainment',
  'Education',
  'Other Expense'
];

export const generateUUID = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const getTodayISO = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export const formatMonthLabel = (monthStr: string): string => {
  const parts = monthStr.split('-');
  if (parts.length < 2) return monthStr;

  const year = Number(parts[0]);
  const monthIndex = Number(parts[1]) - 1;

  if (!Number.isFinite(year) || monthIndex < 0 || monthIndex > 11) {
    return monthStr;
  }

  const date = new Date(Date.UTC(year, monthIndex, 1));

  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
};

export const formatDisplayDate = (dateStr: string): string => {
  if (!dateStr) return '';

  const parts = dateStr.split('-');

  if (parts.length === 3) {
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);

    if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
      const dt = new Date(Date.UTC(y, m, d));

      return dt.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
      });
    }
  }

  const parsed = new Date(dateStr);

  return Number.isNaN(parsed.getTime())
    ? dateStr
    : parsed.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
};

export const formatCurrency = (
  amount: number,
  currency: CurrencyCode = 'KES',
  compact = false
): string => {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const meta = CURRENCIES[currency] || CURRENCIES.KES;

  if (compact && Math.abs(safeAmount) >= 1000) {
    const abs = Math.abs(safeAmount);
    const sign = safeAmount < 0 ? '-' : '';

    if (abs >= 1_000_000) {
      return `${sign}${meta.symbol} ${(abs / 1_000_000).toFixed(1)}M`;
    }

    return `${sign}${meta.symbol} ${(abs / 1_000).toFixed(1)}k`;
  }

  try {
    const formattedNumber = new Intl.NumberFormat(meta.locale, {
      minimumFractionDigits: currency === 'KES' ? 0 : 2,
      maximumFractionDigits: 2
    }).format(safeAmount);

    return `${meta.symbol} ${formattedNumber}`;
  } catch {
    return `${meta.symbol} ${safeAmount.toFixed(2)}`;
  }
};

export const advanceRecurringDate = (
  dateStr: string,
  frequency: RecurringFrequency
): string => {
  const base = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  const dt = Number.isNaN(base.getTime()) ? new Date() : base;

  switch (frequency) {
    case 'daily':
      dt.setUTCDate(dt.getUTCDate() + 1);
      break;
    case 'weekly':
      dt.setUTCDate(dt.getUTCDate() + 7);
      break;
    case 'monthly':
      dt.setUTCMonth(dt.getUTCMonth() + 1);
      break;
    case 'yearly':
      dt.setUTCFullYear(dt.getUTCFullYear() + 1);
      break;
  }

  return dt.toISOString().split('T')[0];
};

// Simple deterministic local hash for non-cloud preview mode accounts only
export const encodePassword = (raw: string): string => {
  let hash = 2166136261;

  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return `pp_${(hash >>> 0).toString(16)}_${raw.length}`;
};

export const createEmptyUserStore = (
  currency: CurrencyCode = 'KES'
): UserFinancialStore => ({
  transactions: [],
  budgets: [],
  savingsGoals: [],
  recurring: [],
  notifications: [],
  preferences: {
    currency,
    theme: 'light',
    budgetAlerts: true,
    goalMilestones: true,
    recurringReminders: true
  }
});

export const createDemoWorkspaceData = (): UserFinancialStore => {
  const userId = 'demo-workspace-user';
  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);
  const goal1Id = 'demo-goal-emergency';
  const goal2Id = 'demo-goal-device';

  return {
    transactions: [
      {
        id: 'demo-tx-1',
        userId,
        title: 'Monthly Salary',
        amount: 95000,
        type: 'income',
        category: 'Salary',
        date: `${currentMonth}-01`,
        paymentMethod: 'Bank',
        description: 'Primary monthly pay',
        createdAt: `${currentMonth}-01T08:00:00.000Z`
      },
      {
        id: 'demo-tx-2',
        userId,
        title: 'Apartment Rent',
        amount: 26000,
        type: 'expense',
        category: 'Housing & Rent',
        date: `${currentMonth}-03`,
        paymentMethod: 'M-Pesa',
        description: 'Monthly rent payment',
        createdAt: `${currentMonth}-03T09:15:00.000Z`
      },
      {
        id: 'demo-tx-3',
        userId,
        title: 'Groceries & Market',
        amount: 8400,
        type: 'expense',
        category: 'Food & Dining',
        date: `${currentMonth}-06`,
        paymentMethod: 'M-Pesa',
        description: 'Weekly household groceries',
        createdAt: `${currentMonth}-06T17:30:00.000Z`
      },
      {
        id: 'demo-tx-4',
        userId,
        title: 'Commute & Rides',
        amount: 4200,
        type: 'expense',
        category: 'Transport',
        date: `${currentMonth}-08`,
        paymentMethod: 'M-Pesa',
        description: 'Daily transit',
        createdAt: `${currentMonth}-08T07:45:00.000Z`
      },
      {
        id: 'demo-tx-5',
        userId,
        title: 'Fiber Internet & Power',
        amount: 5500,
        type: 'expense',
        category: 'Utilities & Bills',
        date: `${currentMonth}-10`,
        paymentMethod: 'M-Pesa',
        description: 'Home utilities',
        createdAt: `${currentMonth}-10T11:20:00.000Z`
      }
    ],
    budgets: [
      {
        id: 'demo-b-1',
        userId,
        category: 'Food & Dining',
        limitAmount: 14000,
        month: currentMonth
      },
      {
        id: 'demo-b-2',
        userId,
        category: 'Transport',
        limitAmount: 6500,
        month: currentMonth
      },
      {
        id: 'demo-b-3',
        userId,
        category: 'Utilities & Bills',
        limitAmount: 7000,
        month: currentMonth
      }
    ],
    savingsGoals: [
      {
        id: goal1Id,
        userId,
        name: 'Emergency Reserve',
        targetAmount: 120000,
        currentAmount: 48000,
        targetDate: `${new Date().getFullYear()}-12-15`,
        category: 'Emergency Fund',
        contributions: [
          {
            id: 'demo-c-1',
            goalId: goal1Id,
            amount: 48000,
            date: `${currentMonth}-02`,
            note: 'Initial reserve allocation'
          }
        ],
        createdAt: `${currentMonth}-02T10:00:00.000Z`
      },
      {
        id: goal2Id,
        userId,
        name: 'Work Laptop Upgrade',
        targetAmount: 85000,
        currentAmount: 30000,
        targetDate: `${new Date().getFullYear()}-10-30`,
        category: 'Equipment',
        contributions: [
          {
            id: 'demo-c-2',
            goalId: goal2Id,
            amount: 30000,
            date: `${currentMonth}-05`,
            note: 'Saved from freelance work'
          }
        ],
        createdAt: `${currentMonth}-05T12:00:00.000Z`
      }
    ],
    recurring: [
      {
        id: 'demo-r-1',
        userId,
        name: 'Apartment Rent',
        amount: 26000,
        type: 'expense',
        category: 'Housing & Rent',
        frequency: 'monthly',
        startDate: `${currentMonth}-03`,
        nextDueDate: advanceRecurringDate(`${currentMonth}-03`, 'monthly'),
        paymentMethod: 'M-Pesa',
        active: true
      }
    ],
    notifications: [
      {
        id: 'demo-n-1',
        userId,
        title: 'Budget Check-In',
        message: 'Transport spending is at 65% of your monthly budget limit.',
        category: 'budget',
        severity: 'info',
        read: false,
        createdAt: `${today}T08:00:00.000Z`
      }
    ],
    preferences: {
      currency: 'KES',
      theme: 'light',
      budgetAlerts: true,
      goalMilestones: true,
      recurringReminders: true
    }
  };
};
  
