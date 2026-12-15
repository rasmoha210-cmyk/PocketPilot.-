// src/securityGuard.ts
// Strict input validation, client brute-force throttle, safe error sanitization & PDPA data export

import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PaymentMethod,
  RecurringFrequency,
  TransactionType,
  UserAccount,
  UserFinancialStore
} from './typesAndData';

const MAX_AMOUNT = 1_000_000_000;
const ALLOWED_CATEGORIES = new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]);
const ALLOWED_METHODS = new Set<string>(PAYMENT_METHODS);
const ALLOWED_FREQUENCIES = new Set<string>(['daily', 'weekly', 'monthly', 'yearly']);

/** Strip control characters & bound string length before DB writes */
export const sanitizeText = (raw: string | undefined, maxLen = 140): string => {
  if (!raw) return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
};

export const validateIsoDate = (dateStr: string): string => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error('Invalid date format. Expected YYYY-MM-DD.');
  }
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Invalid calendar date.');
  }
  return dateStr;
};

export const validateIsoMonth = (monthStr: string): string => {
  if (!/^\d{4}-\d{2}$/.test(monthStr)) {
    throw new Error('Invalid month format. Expected YYYY-MM.');
  }
  return monthStr;
};

export const validateAmount = (amount: number): number => {
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    throw new Error(`Amount must be between 0.01 and ${MAX_AMOUNT.toLocaleString()}.`);
  }
  return Math.round(amount * 100) / 100;
};

export const validateTransactionInput = (input: {
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  paymentMethod: PaymentMethod;
  description?: string;
}) => {
  const title = sanitizeText(input.title, 120);
  if (title.length < 2) throw new Error('Title must be at least 2 characters.');
  if (input.type !== 'income' && input.type !== 'expense') {
    throw new Error('Invalid transaction type.');
  }
  if (!ALLOWED_CATEGORIES.has(input.category)) {
    throw new Error('Selected category is not permitted.');
  }
  if (!ALLOWED_METHODS.has(input.paymentMethod)) {
    throw new Error('Selected payment method is not permitted.');
  }
  const description = sanitizeText(input.description, 300);
  return {
    title,
    amount: validateAmount(input.amount),
    type: input.type,
    category: input.category,
    date: validateIsoDate(input.date),
    paymentMethod: input.paymentMethod,
    description: description || undefined
  };
};

export const validateBudgetInput = (input: { category: string; limitAmount: number; month: string }) => {
  if (!EXPENSE_CATEGORIES.includes(input.category)) {
    throw new Error('Invalid expense budget category.');
  }
  return {
    category: input.category,
    limitAmount: validateAmount(input.limitAmount),
    month: validateIsoMonth(input.month)
  };
};

export const validateGoalInput = (input: {
  name: string;
  targetAmount: number;
  targetDate: string;
  category: string;
}) => {
  const name = sanitizeText(input.name, 100);
  if (name.length < 2) throw new Error('Goal name must be at least 2 characters.');
  return {
    name,
    targetAmount: validateAmount(input.targetAmount),
    targetDate: validateIsoDate(input.targetDate),
    category: sanitizeText(input.category, 60) || 'Savings Goal'
  };
};

export const validateRecurringInput = (input: {
  name: string;
  amount: number;
  type: TransactionType;
  frequency: RecurringFrequency;
  startDate: string;
  nextDueDate: string;
  category: string;
  paymentMethod: PaymentMethod;
}) => {
  const name = sanitizeText(input.name, 120);
  if (name.length < 2) throw new Error('Schedule name must be at least 2 characters.');
  if (!ALLOWED_FREQUENCIES.has(input.frequency)) throw new Error('Invalid frequency.');
  if (!ALLOWED_CATEGORIES.has(input.category)) throw new Error('Invalid category.');
  if (!ALLOWED_METHODS.has(input.paymentMethod)) throw new Error('Invalid payment method.');
  return {
    name,
    amount: validateAmount(input.amount),
    type: input.type,
    frequency: input.frequency,
    startDate: validateIsoDate(input.startDate),
    nextDueDate: validateIsoDate(input.nextDueDate),
    category: input.category,
    paymentMethod: input.paymentMethod
  };
};

/** Progressive client-side brute-force throttle complementing Supabase Auth rate limits */
const ATTEMPT_KEY = 'pocketpilot_auth_attempts_v1';

interface AttemptState {
  count: number;
  lockedUntil: number;
}

export const checkLoginThrottle = (): { allowed: boolean; waitSeconds: number } => {
  try {
    const raw = sessionStorage.getItem(ATTEMPT_KEY);
    if (!raw) return { allowed: true, waitSeconds: 0 };
    const state = JSON.parse(raw) as AttemptState;
    const now = Date.now();
    if (state.lockedUntil > now) {
      return { allowed: false, waitSeconds: Math.ceil((state.lockedUntil - now) / 1000) };
    }
  } catch {
    // Ignore storage restriction
  }
  return { allowed: true, waitSeconds: 0 };
};

export const recordAuthFailure = () => {
  try {
    const raw = sessionStorage.getItem(ATTEMPT_KEY);
    const prev: AttemptState = raw ? JSON.parse(raw) : { count: 0, lockedUntil: 0 };
    const count = prev.count + 1;
    // Progressive delay after 3 failed attempts: 15s, 30s, 60s, 120s...
    const delayMs = count >= 3 ? Math.min(300_000, 15_000 * Math.pow(2, count - 3)) : 0;
    sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify({ count, lockedUntil: Date.now() + delayMs }));
  } catch {
    // Ignore
  }
};

export const clearAuthFailures = () => {
  try {
    sessionStorage.removeItem(ATTEMPT_KEY);
  } catch {
    // Ignore
  }
};

/** Strip internal SQL/PostgREST/stack details before showing errors in UI */
export const toSafeUserError = (err: unknown, fallback = 'Action could not be completed. Please try again.'): string => {
  if (!(err instanceof Error)) return fallback;
  const msg = err.message || '';
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (lower.includes('email not confirmed')) return 'Please verify your email address from your inbox first.';
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to modify this record.';
  }
  if (lower.includes('duplicate key')) return 'A matching record already exists for this period.';
  if (
    msg.startsWith('Invalid ') ||
    msg.startsWith('Title ') ||
    msg.startsWith('Amount ') ||
    msg.startsWith('Goal ') ||
    msg.startsWith('Schedule ') ||
    msg.startsWith('Selected ')
  ) {
    return msg;
  }
  return fallback;
};

/** Full personal data export (Kenya Data Protection Act 2019 Right of Access / Portability) */
export const exportFullPersonalDataJSON = (user: UserAccount, store: UserFinancialStore) => {
  const payload = {
    exportedAt: new Date().toISOString(),
    application: 'PocketPilot',
    account: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      createdAt: user.createdAt
    },
    preferences: store.preferences,
    transactions: store.transactions,
    budgets: store.budgets,
    savingsGoals: store.savingsGoals,
    recurringSchedules: store.recurring,
    notifications: store.notifications
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pocketpilot-personal-data-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
};
  
