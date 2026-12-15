// src/supabaseService.ts
// Production-Hardened Supabase Client with Single-Device Header Injection & Live-DB Guard

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AppNotification,
  Budget,
  CurrencyCode,
  PaymentMethod,
  RecurringFrequency,
  RecurringTransaction,
  SavingsGoal,
  STORAGE_KEYS,
  Transaction,
  TransactionType,
  UserFinancialStore,
  createEmptyUserStore
} from './typesAndData';
import { toSafeUserError } from './securityGuard';
import { getDeviceSessionToken } from './sessionAndActivity';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export const isProductionBuild = (): boolean => {
  try {
    return Boolean((import.meta as unknown as { env?: { PROD?: boolean } })?.env?.PROD);
  } catch {
    return false;
  }
};

const getEnvSupabaseConfig = (): SupabaseConfig | null => {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    const url = env?.VITE_SUPABASE_URL?.trim();
    const anonKey = (env?.VITE_SUPABASE_ANON_KEY || env?.VITE_SUPABASE_PUBLISHABLE_KEY)?.trim();
    if (url && anonKey && url.startsWith('https://')) {
      return { url, anonKey };
    }
  } catch {
    // Ignore when env is unavailable
  }
  return null;
};

export const getSavedSupabaseConfig = (): SupabaseConfig | null => {
  const envCfg = getEnvSupabaseConfig();
  if (envCfg) return envCfg;
  if (isProductionBuild()) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUPABASE_CFG);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseConfig;
    if (parsed?.url?.startsWith('https://') && parsed?.anonKey?.length > 15) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
};

export const isEnvManagedSupabase = (): boolean => Boolean(getEnvSupabaseConfig());

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export const getSupabaseClient = (): SupabaseClient | null => {
  const cfg = getSavedSupabaseConfig();
  if (!cfg) {
    cachedClient = null;
    cachedKey = '';
    return null;
  }
  const composite = `${cfg.url}::${cfg.anonKey}`;
  if (!cachedClient || cachedKey !== composite) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce'
      },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers || {});
          headers.set('x-device-session', getDeviceSessionToken());
          return fetch(input, { ...init, headers });
        }
      }
    });
    cachedKey = composite;
  }
  return cachedClient;
};

export const saveSupabaseConfig = (cfg: SupabaseConfig | null) => {
  if (isProductionBuild()) return;
  if (!cfg) {
    localStorage.removeItem(STORAGE_KEYS.SUPABASE_CFG);
    cachedClient = null;
    cachedKey = '';
    return;
  }
  localStorage.setItem(STORAGE_KEYS.SUPABASE_CFG, JSON.stringify(cfg));
  cachedClient = null;
  cachedKey = '';
};

export const testSupabaseConnection = async (cfg: SupabaseConfig): Promise<{ ok: boolean; message: string }> => {
  try {
    if (!cfg.url.startsWith('https://') || !cfg.url.includes('.supabase.co')) {
      return { ok: false, message: 'Project URL must use HTTPS and end with .supabase.co' };
    }
    if (cfg.anonKey.length < 20 || cfg.anonKey.includes('service_role')) {
      return { ok: false, message: 'Provide a valid Supabase publishable/anon key (never service_role).' };
    }
    const testClient = createClient(cfg.url.trim(), cfg.anonKey.trim(), {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { error } = await testClient.from('profiles').select('id').limit(1);
    if (error && (error.code === '42P01' || error.message.toLowerCase().includes('does not exist'))) {
      return {
        ok: false,
        message: 'Connected to Supabase, but required database tables are missing. Run the SQL migration first.'
      };
    }
    if (error && (error.message.toLowerCase().includes('invalid api key') || error.code === 'PGRST301')) {
      return { ok: false, message: 'Invalid Supabase client API key.' };
    }
    return { ok: true, message: 'Verified live Supabase PostgreSQL & Auth connection.' };
  } catch (err) {
    return {
      ok: false,
      message: toSafeUserError(err, 'Network error verifying Supabase connection.')
    };
  }
};

export const fetchCloudUserStore = async (client: SupabaseClient, userId: string): Promise<UserFinancialStore> => {
  const base = createEmptyUserStore('KES');
  const [prefRes, txRes, budRes, goalRes, contribRes, recRes, notifRes] = await Promise.all([
    client.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
    client.from('transactions').select('*').eq('user_id', userId).order('date', { ascending: false }),
    client.from('budgets').select('*').eq('user_id', userId),
    client.from('savings_goals').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('savings_contributions').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('recurring_transactions').select('*').eq('user_id', userId).order('next_due_date', { ascending: true }),
    client.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50)
  ]);

  const firstError =
    prefRes.error || txRes.error || budRes.error || goalRes.error || contribRes.error || recRes.error || notifRes.error;
  if (firstError) {
    throw new Error(toSafeUserError(firstError, 'Unable to load your financial workspace from the database.'));
  }

  const prefRow = prefRes.data;
  const preferences = prefRow
    ? {
        currency: (prefRow.currency || 'KES') as CurrencyCode,
        theme: (prefRow.theme === 'dark' ? 'dark' : 'light') as 'light' | 'dark',
        budgetAlerts: prefRow.budget_alerts ?? true,
        goalMilestones: prefRow.goal_alerts ?? true,
        recurringReminders: prefRow.recurring_alerts ?? true
      }
    : base.preferences;

  const transactions: Transaction[] = (txRes.data || []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    title: r.title,
    amount: Number(r.amount),
    type: r.type as TransactionType,
    category: r.category,
    date: r.date,
    paymentMethod: (r.payment_method || 'M-Pesa') as PaymentMethod,
    description: r.description || undefined,
    createdAt: r.created_at
  }));

  const budgets: Budget[] = (budRes.data || []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    category: r.category,
    limitAmount: Number(r.monthly_limit),
    month: r.month
  }));

  const contribsByGoal = new Map<string, { id: string; goalId: string; amount: number; date: string; note?: string }[]>();
  (contribRes.data || []).forEach((c) => {
    const list = contribsByGoal.get(c.goal_id) || [];
    list.push({
      id: c.id,
      goalId: c.goal_id,
      amount: Number(c.amount),
      date: (c.created_at || new Date().toISOString()).split('T')[0],
      note: c.note || undefined
    });
    contribsByGoal.set(c.goal_id, list);
  });

  const savingsGoals: SavingsGoal[] = (goalRes.data || []).map((g) => ({
    id: g.id,
    userId: g.user_id,
    name: g.name,
    targetAmount: Number(g.target_amount),
    currentAmount: Number(g.current_amount),
    targetDate: g.target_date,
    category: 'Savings Goal',
    contributions: contribsByGoal.get(g.id) || [],
    createdAt: g.created_at
  }));

  const recurring: RecurringTransaction[] = (recRes.data || []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    name: r.name,
    amount: Number(r.amount),
    type: r.type as TransactionType,
    frequency: String(r.frequency || 'monthly').toLowerCase() as RecurringFrequency,
    startDate: r.start_date,
    nextDueDate: r.next_due_date,
    category: r.category,
    paymentMethod: (r.payment_method || 'M-Pesa') as PaymentMethod
  }));

  const notifications: AppNotification[] = (notifRes.data || []).map((n) => ({
    id: n.id,
    userId: n.user_id,
    title: n.title,
    message: n.message,
    category: (n.type === 'goal' ? 'savings' : n.type === 'account' ? 'security' : n.type) as AppNotification['category'],
    severity: n.type === 'budget' ? 'warning' : n.type === 'goal' ? 'success' : 'info',
    read: Boolean(n.is_read),
    createdAt: n.created_at
  }));

  return {
    transactions,
    budgets,
    savingsGoals,
    recurring,
    notifications: notifications.length > 0 ? notifications : base.notifications,
    preferences
  };
};
