// src/App.tsx
// PocketPilot Main Application — Phase 1 Security & Auth + Phase 2 Floating AI & Branded PDF Exports

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Bell,
  CheckCheck,
  Cloud,
  Database,
  Download,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  ShieldCheck,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  User,
  Wallet,
  X
} from 'lucide-react';
import {
  advanceRecurringDate,
  AppNotification,
  AppRoute,
  AuthView,
  Budget,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  generateUUID,
  getTodayISO,
  INCOME_CATEGORIES,
  PaymentMethod,
  RecurringFrequency,
  RecurringTransaction,
  SavingsGoal,
  STORAGE_KEYS,
  ToastMessage,
  Transaction,
  TransactionType,
  UserAccount,
  UserFinancialStore,
  createDemoWorkspaceData,
  createEmptyUserStore,
  encodePassword
} from './typesAndData';
import {
  fetchCloudUserStore,
  getSavedSupabaseConfig,
  getSupabaseClient,
  isProductionBuild
} from './supabaseService';
import {
  checkLoginThrottle,
  clearAuthFailures,
  exportFullPersonalDataJSON,
  recordAuthFailure,
  toSafeUserError,
  validateBudgetInput,
  validateGoalInput,
  validateRecurringInput,
  validateTransactionInput
} from './securityGuard';
import {
  AccountActivityItem,
  checkServerSessionStillActive,
  claimSingleDeviceSession,
  clearDeviceSessionToken,
  fetchAccountActivity,
  recordAccountActivity,
  releaseSingleDeviceSession
} from './sessionAndActivity';
import {
  AccountActivitySection,
  EmailVerificationScreen,
  PasswordResetScreen
} from './authRecoveryViews';
import {
  AiChatMessage,
  AiConversation,
  ProposedAiAction,
  createConversationRecord,
  createReminderNotification,
  deleteConversationRecord,
  generateAiAssistantReply,
  loadConversationMessages,
  loadConversationsList,
  saveConversationMessage,
  updateMessageActionStatus
} from './aiAssistantService';
import { FloatingAiAssistant } from './floatingAiPanel';
import { PdfReportExportCard } from './pdfReportExport';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  EmptyState,
  LegalComplianceModal,
  Modal,
  SupabaseConnectModal,
  ToastContainer
} from './uiPrimitives';
import { BudgetsView, DashboardView, SavingsView, TransactionsView } from './dashboardViews';

const AnalyticsView: React.FC<{
  transactions: Transaction[];
  currency: CurrencyCode;
  userName: string;
  store: UserFinancialStore;
  onReportExported: (fileName: string) => void;
}> = ({ transactions, currency, userName, store, onReportExported }) => {
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { month: string; label: string; income: number; expense: number; net: number }>();
    transactions.forEach((t) => {
      const m = t.date.slice(0, 7);
      const cur = map.get(m) || { month: m, label: formatMonthLabel(m), income: 0, expense: 0, net: 0 };
      if (t.type === 'income') cur.income += t.amount;
      else cur.expense += t.amount;
      cur.net = cur.income - cur.expense;
      map.set(m, cur);
    });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [transactions]);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions]);

  const summary = useMemo(() => {
    const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const net = income - expense;
    const savingsRate = income > 0 ? Math.max(0, Math.round((net / income) * 100)) : 0;
    return { income, expense, net, savingsRate };
  }, [transactions]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Financial Analytics & Reports</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Net cashflow trends, spending categories, and branded PDF reports.
        </p>
      </div>

      <PdfReportExportCard userName={userName} store={store} onExported={onReportExported} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <span className="text-xs text-slate-500">Total Income</span>
          <p className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(summary.income, currency)}</p>
        </Card>
        <Card className="p-5">
          <span className="text-xs text-slate-500">Total Expenses</span>
          <p className="text-xl font-bold text-rose-600 mt-1">{formatCurrency(summary.expense, currency)}</p>
        </Card>
        <Card className="p-5">
          <span className="text-xs text-slate-500">Net Savings Rate</span>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {summary.savingsRate}% ({formatCurrency(summary.net, currency, true)})
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Net Cashflow Trend</h2>
          {monthlySeries.length === 0 ? (
            <EmptyState icon={<TrendingUp className="w-5 h-5" />} title="No trend data" description="Add transactions to view monthly net cashflow." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => formatCurrency(Number(v), currency, true)} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                  <Area type="monotone" dataKey="net" name="Net Cashflow" stroke="#059669" fill="#10b98133" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Spending by Category</h2>
          {categoryTotals.length === 0 ? (
            <EmptyState icon={<TrendingUp className="w-5 h-5" />} title="No category expenses" description="Record expenses to compare categories." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryTotals.slice(0, 7)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => formatCurrency(Number(v), currency, true)} />
                  <YAxis type="category" dataKey="category" width={115} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                  <Bar dataKey="amount" name="Spent" fill="#0284c7" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

const RecurringView: React.FC<{
  items: RecurringTransaction[];
  currency: CurrencyCode;
  onAddRecurring: (data: Omit<RecurringTransaction, 'id' | 'userId'>) => Promise<void>;
  onRunNow: (item: RecurringTransaction) => Promise<void>;
  onDeleteRecurring: (id: string) => Promise<void>;
}> = ({ items, currency, onAddRecurring, onRunNow, onDeleteRecurring }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [category, setCategory] = useState('Utilities');
  const [paymentMethod] = useState<PaymentMethod>('M-Pesa');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) return;
    setSaving(true);
    try {
      await onAddRecurring({
        name: name.trim(),
        amount: num,
        type,
        frequency,
        startDate,
        nextDueDate: startDate,
        category,
        paymentMethod
      });
      setModalOpen(false);
      setName('');
      setAmount('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Recurring Transactions</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Automate salaries, rent, subscriptions, and bills or process due items anytime.
          </p>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          Add Schedule
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Repeat className="w-5 h-5" />}
          title="No recurring schedules"
          description="Add recurring income or bills so they are tracked and posted on schedule."
          actionLabel="Create Schedule"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((r) => (
            <Card key={r.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={r.type === 'income' ? 'emerald' : 'slate'}>{r.type}</Badge>
                    <Badge tone="sky">{r.frequency}</Badge>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-2">{r.name}</h3>
                  <p className="text-xs text-slate-500">
                    {r.category} • {r.paymentMethod} • Next due: {formatDisplayDate(r.nextDueDate)}
                  </p>
                </div>
                <span className={`text-sm font-bold ${r.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {r.type === 'income' ? '+' : '-'}
                  {formatCurrency(r.amount, currency)}
                </span>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button size="sm" variant="outline" onClick={() => onRunNow(r)}>
                  <Play className="w-3.5 h-3.5" />
                  Post Now
                </Button>
                <button
                  type="button"
                  onClick={() => onDeleteRecurring(r.id)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Recurring Schedule">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setCategory(t === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[3]);
                }}
                className={`py-2 rounded-lg text-xs font-semibold capitalize ${
                  type === t ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Schedule Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Monthly Rent or Fiber Internet"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Amount ({currency})</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Start / Next Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {(type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Save Schedule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

const NotificationsView: React.FC<{
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
}> = ({ notifications, onMarkAllRead, onMarkRead }) => (
  <div className="space-y-6">
    <div className="flex items-center justify-between gap-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Notifications</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Budget thresholds, savings milestones, and recurring reminders.
        </p>
      </div>
      {notifications.some((n) => !n.read) && (
        <Button size="sm" variant="outline" onClick={onMarkAllRead}>
          <CheckCheck className="w-3.5 h-3.5" />
          Mark All Read
        </Button>
      )}
    </div>

    {notifications.length === 0 ? (
      <EmptyState icon={<Bell className="w-5 h-5" />} title="All caught up" description="No notifications yet." />
    ) : (
      <div className="space-y-3">
        {notifications.map((n) => (
          <Card
            key={n.id}
            onClick={() => !n.read && onMarkRead(n.id)}
            className={`p-4 flex items-start justify-between gap-3 ${
              !n.read ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/20 dark:bg-emerald-950/20' : ''
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</span>
                {!n.read && <Badge tone="emerald">New</Badge>}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
            </div>
            <span className="text-[11px] text-slate-400 shrink-0">{formatDisplayDate(n.createdAt.split('T')[0])}</span>
          </Card>
        ))}
      </div>
    )}
  </div>
);

const SettingsView: React.FC<{
  user: UserAccount;
  store: UserFinancialStore;
  isDemo: boolean;
  activities: AccountActivityItem[];
  activitiesLoading: boolean;
  onRefreshActivities: () => void;
  onUpdatePreferences: (patch: Partial<UserFinancialStore['preferences']>) => Promise<void>;
  onResetDemoData: () => void;
  onOpenSupabaseModal: () => void;
  onOpenLegalModal: (tab: 'privacy' | 'terms') => void;
}> = ({
  user,
  store,
  isDemo,
  activities,
  activitiesLoading,
  onRefreshActivities,
  onUpdatePreferences,
  onResetDemoData,
  onOpenSupabaseModal,
  onOpenLegalModal
}) => {
  const prefs = store.preferences;
  const hasCloud = Boolean(getSavedSupabaseConfig());

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Settings & Account Security</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Manage currency, appearance, alert preferences, security activity log, and data rights.
        </p>
      </div>

      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">{user.fullName}</h2>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={() => exportFullPersonalDataJSON(user, store)}>
            <Download className="w-3.5 h-3.5" />
            Export My Data
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Display Currency</label>
            <select
              value={prefs.currency}
              onChange={(e) => onUpdatePreferences({ currency: e.target.value as CurrencyCode })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {code} — {CURRENCIES[code].name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Theme Mode</label>
            <div className="grid grid-cols-2 gap-2">
              {(['light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdatePreferences({ theme: mode })}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-semibold capitalize ${
                    prefs.theme === mode
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode === 'light' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <AccountActivitySection
        activities={activities}
        loading={activitiesLoading}
        onRefresh={onRefreshActivities}
      />

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Alert Preferences</h2>
        {[
          { key: 'budgetAlerts' as const, label: 'Budget threshold alerts (75% & 100%)', val: prefs.budgetAlerts },
          { key: 'goalMilestones' as const, label: 'Savings goal milestone alerts', val: prefs.goalMilestones },
          { key: 'recurringReminders' as const, label: 'Upcoming recurring schedule reminders', val: prefs.recurringReminders }
        ].map((row) => (
          <label key={row.key} className="flex items-center justify-between py-1.5 text-xs sm:text-sm cursor-pointer">
            <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
            <input
              type="checkbox"
              checked={row.val}
              onChange={(e) => onUpdatePreferences({ [row.key]: e.target.checked })}
              className="w-4 h-4 accent-emerald-600 rounded"
            />
          </label>
        ))}
      </Card>

      {!isProductionBuild() && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                Supabase Cloud Backend
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasCloud
                  ? 'Connected to Supabase PostgreSQL & Auth with Row Level Security.'
                  : 'Not configured yet. Currently running in local Preview Mode.'}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={onOpenSupabaseModal}>
              {hasCloud ? 'Manage Connection' : 'Connect Backend'}
            </Button>
          </div>

          {isDemo && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Restore sample KES transactions and goals in demo mode:</span>
              <Button size="sm" variant="ghost" onClick={onResetDemoData}>
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Demo Data
              </Button>
            </div>
          )}
        </Card>
      )}

      <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Privacy disclosures & user terms</span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => onOpenLegalModal('privacy')}>
            Privacy Policy
          </Button>
          <Button size="sm" variant="outline" onClick={() => onOpenLegalModal('terms')}>
            Terms of Service
          </Button>
        </div>
      </Card>
    </div>
  );
};

export function App() {
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: 'privacy' | 'terms' }>({
    open: false,
    tab: 'privacy'
  });
  const [configVersion, setConfigVersion] = useState(0);

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [emailVerified, setEmailVerified] = useState<boolean>(true);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [authView, setAuthView] = useState<AuthView>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [linkErrorBanner, setLinkErrorBanner] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);

  const [store, setStore] = useState<UserFinancialStore>(() => createEmptyUserStore('KES'));
  const [activities, setActivities] = useState<AccountActivityItem[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Phase 2 AI Assistant conversation state
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const [aiTyping, setAiTyping] = useState(false);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const pushToast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = generateUUID();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const supabaseClient = useMemo(() => {
    void configVersion;
    return getSupabaseClient();
  }, [configVersion]);

  const isCloudConnected = Boolean(supabaseClient);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', store.preferences.theme === 'dark');
  }, [store.preferences.theme]);

  useEffect(() => {
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const combined = `${hash}&${search}`;
    if (combined.includes('type=recovery')) {
      setAuthView('reset');
    }
    if (combined.includes('error_code=otp_expired') || combined.includes('error=access_denied')) {
      setLinkErrorBanner('That email link has expired or was already used. Request a fresh link below.');
    }
  }, []);

  const loadActivities = useCallback(async () => {
    if (!supabaseClient || !currentUser || isDemoSession) return;
    setActivitiesLoading(true);
    try {
      const list = await fetchAccountActivity(supabaseClient, currentUser.id);
      setActivities(list);
    } catch {
      // Ignore if migration 002 hasn't been executed yet
    } finally {
      setActivitiesLoading(false);
    }
  }, [supabaseClient, currentUser, isDemoSession]);

  useEffect(() => {
    if (route === 'settings') {
      void loadActivities();
    }
  }, [route, loadActivities]);

  // Load saved AI conversations for authenticated user
  const hydrateAiConversations = useCallback(
    async (userId: string, demo: boolean) => {
      const list = await loadConversationsList(supabaseClient, userId, demo);
      setConversations(list);
      if (list.length > 0) {
        const firstId = list[0].id;
        setActiveConversationId(firstId);
        const msgs = await loadConversationMessages(supabaseClient, userId, firstId, demo);
        setAiMessages(msgs);
      } else {
        setActiveConversationId(null);
        setAiMessages([]);
      }
    },
    [supabaseClient]
  );

  useEffect(() => {
    if (currentUser && emailVerified) {
      void hydrateAiConversations(currentUser.id, isDemoSession);
    } else {
      setConversations([]);
      setActiveConversationId(null);
      setAiMessages([]);
    }
  }, [currentUser, emailVerified, isDemoSession, hydrateAiConversations]);

  const loadLocalUserData = useCallback((userId: string, demo = false): UserFinancialStore => {
    if (demo) return createDemoWorkspaceData();
    try {
      const raw = localStorage.getItem(`${STORAGE_KEYS.DATA_PREFIX}${userId}`);
      if (raw) return JSON.parse(raw) as UserFinancialStore;
    } catch {
      // Ignore parse errors
    }
    return createEmptyUserStore('KES');
  }, []);

  const persistStore = useCallback(
    (nextStore: UserFinancialStore) => {
      setStore(nextStore);
      if (currentUser && !isDemoSession && !isCloudConnected) {
        try {
          localStorage.setItem(`${STORAGE_KEYS.DATA_PREFIX}${currentUser.id}`, JSON.stringify(nextStore));
        } catch {
          // Ignore storage errors
        }
      }
    },
    [currentUser, isDemoSession, isCloudConnected]
  );

  useEffect(() => {
    let active = true;

    const hydrateCloudSession = async (supaUser: {
      id: string;
      email?: string;
      email_confirmed_at?: string | null;
      created_at?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      if (!supabaseClient || !active) return;
      const verified = Boolean(supaUser.email_confirmed_at);
      setEmailVerified(verified);

      const acc: UserAccount = {
        id: supaUser.id,
        fullName: (supaUser.user_metadata?.full_name as string) || supaUser.email?.split('@')[0] || 'User',
        email: supaUser.email || '',
        passwordHash: '',
        createdAt: supaUser.created_at || new Date().toISOString()
      };
      setCurrentUser(acc);
      setIsDemoSession(false);

      if (!verified) return;

      try {
        const stillMine = await checkServerSessionStillActive(supabaseClient);
        if (!stillMine) {
          await claimSingleDeviceSession(supabaseClient);
        }
      } catch {
        // Fallback if migration 002 RPC is not yet applied
      }

      try {
        const cloudData = await fetchCloudUserStore(supabaseClient, supaUser.id);
        if (active) setStore(cloudData);
      } catch (err) {
        if (active) pushToast(toSafeUserError(err), 'error');
      }
    };

    const initAuth = async () => {
      if (supabaseClient) {
        const { data } = await supabaseClient.auth.getSession();
        if (!active) return;
        if (data.session?.user) {
          await hydrateCloudSession(data.session.user);
        } else {
          setCurrentUser(null);
        }
        return;
      }

      if (isProductionBuild()) return;

      try {
        const rawSession = localStorage.getItem(STORAGE_KEYS.SESSION);
        if (!rawSession) return;
        const parsed = JSON.parse(rawSession) as { userId: string; isDemo: boolean };
        if (parsed.isDemo) {
          setCurrentUser({
            id: 'demo-workspace-user',
            fullName: 'Demo User (KES)',
            email: 'demo@pocketpilot.app',
            passwordHash: '',
            createdAt: new Date().toISOString()
          });
          setIsDemoSession(true);
          setEmailVerified(true);
          setStore(createDemoWorkspaceData());
          return;
        }
        const rawUsers = localStorage.getItem(STORAGE_KEYS.USERS);
        const users: UserAccount[] = rawUsers ? JSON.parse(rawUsers) : [];
        const found = users.find((u) => u.id === parsed.userId);
        if (found) {
          setCurrentUser(found);
          setIsDemoSession(false);
          setEmailVerified(true);
          setStore(loadLocalUserData(found.id, false));
        }
      } catch {
        // Ignore session errors
      }
    };

    void initAuth();

    if (!supabaseClient) return () => { active = false; };

    const { data: listener } = supabaseClient.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setAuthView('reset');
        return;
      }
      if (session?.user) {
        if (event === 'SIGNED_IN' && session.user.email_confirmed_at) {
          try {
            await claimSingleDeviceSession(supabaseClient);
          } catch {
            // Continue hydration
          }
        }
        await hydrateCloudSession(session.user);
      } else {
        setCurrentUser(null);
        setIsDemoSession(false);
        setEmailVerified(true);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabaseClient, loadLocalUserData, pushToast]);

  useEffect(() => {
    if (!supabaseClient || !currentUser || isDemoSession || !emailVerified) return;

    let cancelled = false;
    const verifyDevice = async () => {
      try {
        const ok = await checkServerSessionStillActive(supabaseClient);
        if (!ok && !cancelled) {
          clearDeviceSessionToken();
          await supabaseClient.auth.signOut({ scope: 'local' });
          setCurrentUser(null);
          setAuthError('Your account was signed in on another device. For your security, this session has been ended.');
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const interval = window.setInterval(() => void verifyDevice(), 15_000);
    const onFocus = () => void verifyDevice();
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [supabaseClient, currentUser, isDemoSession, emailVerified]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');

    const throttle = checkLoginThrottle();
    if (!throttle.allowed) {
      setAuthError(`Too many attempts. Please wait ${throttle.waitSeconds} seconds before trying again.`);
      return;
    }

    if (authView === 'signup' && !acceptedLegal) {
      setAuthError('Please agree to the Privacy Policy and Terms of Service to create an account.');
      return;
    }

    if (authView === 'signup' && password.length < 8) {
      setAuthError('Password must be at least 8 characters long.');
      return;
    }

    setAuthLoading(true);
    try {
      if (supabaseClient) {
        if (authView === 'login') {
          const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email.trim(),
            password
          });
          if (error) {
            recordAuthFailure();
            throw error;
          }
          clearAuthFailures();
          if (data.user?.email_confirmed_at) {
            try {
              const res = await claimSingleDeviceSession(supabaseClient);
              if (res.replacedPrevious) {
                pushToast('Signed in. Any previous device session was automatically ended.', 'info');
              } else {
                pushToast('Signed in to PocketPilot!', 'success');
              }
            } catch {
              pushToast('Signed in to PocketPilot!', 'success');
            }
          }
        } else if (authView === 'signup') {
          const { data, error } = await supabaseClient.auth.signUp({
            email: email.trim(),
            password,
            options: {
              emailRedirectTo: window.location.origin,
              data: { full_name: fullName.trim() || email.split('@')[0] }
            }
          });
          if (error) throw error;
          if (data.user && !data.user.email_confirmed_at) {
            setCurrentUser({
              id: data.user.id,
              fullName: fullName.trim() || email.split('@')[0],
              email: email.trim(),
              passwordHash: '',
              createdAt: new Date().toISOString()
            });
            setEmailVerified(false);
          } else {
            pushToast('Account created and verified!', 'success');
          }
        } else if (authView === 'forgot') {
          await supabaseClient.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: window.location.origin
          });
          setAuthNotice('If an account exists for that email address, a password reset link has been sent.');
        }
      } else {
        if (isProductionBuild()) {
          throw new Error('Live backend configuration is missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
        }
        const rawUsers = localStorage.getItem(STORAGE_KEYS.USERS);
        const users: UserAccount[] = rawUsers ? JSON.parse(rawUsers) : [];

        if (authView === 'login') {
          const found = users.find(
            (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.passwordHash === encodePassword(password)
          );
          if (!found) {
            recordAuthFailure();
            throw new Error('Incorrect email or password.');
          }
          clearAuthFailures();
          localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ userId: found.id, isDemo: false }));
          setCurrentUser(found);
          setIsDemoSession(false);
          setEmailVerified(true);
          setStore(loadLocalUserData(found.id, false));
          pushToast(`Welcome back, ${found.fullName}!`, 'success');
        } else if (authView === 'signup') {
          if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
            throw new Error('An account with this email already exists.');
          }
          const newUser: UserAccount = {
            id: generateUUID(),
            fullName: fullName.trim() || email.split('@')[0],
            email: email.trim(),
            passwordHash: encodePassword(password),
            createdAt: new Date().toISOString()
          };
          const updatedUsers = [...users, newUser];
          localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));
          localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ userId: newUser.id, isDemo: false }));
          const empty = createEmptyUserStore('KES');
          localStorage.setItem(`${STORAGE_KEYS.DATA_PREFIX}${newUser.id}`, JSON.stringify(empty));
          setCurrentUser(newUser);
          setIsDemoSession(false);
          setEmailVerified(true);
          setStore(empty);
          pushToast('Account created in Preview Mode!', 'success');
        } else {
          setAuthNotice('If an account exists for that email address, recovery instructions have been sent.');
        }
      }
    } catch (err) {
      setAuthError(toSafeUserError(err, 'Authentication failed. Please check your details and try again.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = () => {
    const demoUser: UserAccount = {
      id: 'demo-workspace-user',
      fullName: 'Demo User (KES)',
      email: 'demo@pocketpilot.app',
      passwordHash: '',
      createdAt: new Date().toISOString()
    };
    if (!isCloudConnected && !isProductionBuild()) {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ userId: demoUser.id, isDemo: true }));
    }
    setCurrentUser(demoUser);
    setIsDemoSession(true);
    setEmailVerified(true);
    setStore(createDemoWorkspaceData());
    setRoute('dashboard');
    pushToast('Entered interactive Demo Workspace.', 'info');
  };

  const handleLogout = async () => {
    if (supabaseClient) {
      try {
        await releaseSingleDeviceSession(supabaseClient);
      } catch {
        clearDeviceSessionToken();
      }
      await supabaseClient.auth.signOut();
    }
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    setCurrentUser(null);
    setIsDemoSession(false);
    setEmailVerified(true);
    setRoute('dashboard');
    pushToast('Signed out and session invalidated.', 'info');
  };

  // Validated CRUD Handlers
  const handleSaveTransaction = async (
    rawData: Omit<Transaction, 'id' | 'userId' | 'createdAt'>,
    existingId?: string
  ) => {
    if (!currentUser) return;
    const data = validateTransactionInput(rawData);

    if (supabaseClient && !isDemoSession) {
      if (existingId) {
        const { error } = await supabaseClient
          .from('transactions')
          .update({
            title: data.title,
            amount: data.amount,
            type: data.type,
            category: data.category,
            date: data.date,
            payment_method: data.paymentMethod,
            description: data.description || null
          })
          .eq('id', existingId)
          .eq('user_id', currentUser.id);
        if (error) throw new Error(toSafeUserError(error));
      } else {
        const { error } = await supabaseClient.from('transactions').insert({
          user_id: currentUser.id,
          title: data.title,
          amount: data.amount,
          type: data.type,
          category: data.category,
          date: data.date,
          payment_method: data.paymentMethod,
          description: data.description || null
        });
        if (error) throw new Error(toSafeUserError(error));
      }
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      const nextTx: Transaction[] = existingId
        ? store.transactions.map((t) => (t.id === existingId ? { ...t, ...data } : t))
        : [
            {
              ...data,
              id: generateUUID(),
              userId: currentUser.id,
              createdAt: new Date().toISOString()
            },
            ...store.transactions
          ];
      persistStore({ ...store, transactions: nextTx });
    }
    pushToast(existingId ? 'Transaction updated.' : 'Transaction saved!', 'success');
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!currentUser) return;
    if (supabaseClient && !isDemoSession) {
      const { error } = await supabaseClient.from('transactions').delete().eq('id', id).eq('user_id', currentUser.id);
      if (error) {
        pushToast(toSafeUserError(error), 'error');
        return;
      }
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      persistStore({ ...store, transactions: store.transactions.filter((t) => t.id !== id) });
    }
    pushToast('Transaction deleted.', 'info');
  };

  const handleSaveBudget = async (
    rawData: { category: string; limitAmount: number; month: string },
    existingId?: string
  ) => {
    if (!currentUser) return;
    const data = validateBudgetInput(rawData);

    if (supabaseClient && !isDemoSession) {
      if (existingId) {
        const { error } = await supabaseClient
          .from('budgets')
          .update({ monthly_limit: data.limitAmount })
          .eq('id', existingId)
          .eq('user_id', currentUser.id);
        if (error) throw new Error(toSafeUserError(error));
      } else {
        const { error } = await supabaseClient.from('budgets').upsert(
          {
            user_id: currentUser.id,
            category: data.category,
            monthly_limit: data.limitAmount,
            month: data.month
          },
          { onConflict: 'user_id,category,month' }
        );
        if (error) throw new Error(toSafeUserError(error));
      }
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      const filtered = store.budgets.filter(
        (b) => b.id !== existingId && !(b.category === data.category && b.month === data.month)
      );
      const item: Budget = {
        id: existingId || generateUUID(),
        userId: currentUser.id,
        category: data.category,
        limitAmount: data.limitAmount,
        month: data.month
      };
      persistStore({ ...store, budgets: [...filtered, item] });
    }
    pushToast('Budget saved!', 'success');
  };

  const handleDeleteBudget = async (id: string) => {
    if (!currentUser) return;
    if (supabaseClient && !isDemoSession) {
      const { error } = await supabaseClient.from('budgets').delete().eq('id', id).eq('user_id', currentUser.id);
      if (error) {
        pushToast(toSafeUserError(error), 'error');
        return;
      }
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      persistStore({ ...store, budgets: store.budgets.filter((b) => b.id !== id) });
    }
    pushToast('Budget removed.', 'info');
  };

  const handleSaveGoal = async (
    rawData: { name: string; targetAmount: number; targetDate: string; category: string },
    existingId?: string
  ) => {
    if (!currentUser) return;
    const data = validateGoalInput(rawData);

    if (supabaseClient && !isDemoSession) {
      if (existingId) {
        const { error } = await supabaseClient
          .from('savings_goals')
          .update({
            name: data.name,
            target_amount: data.targetAmount,
            target_date: data.targetDate
          })
          .eq('id', existingId)
          .eq('user_id', currentUser.id);
        if (error) throw new Error(toSafeUserError(error));
      } else {
        const { error } = await supabaseClient.from('savings_goals').insert({
          user_id: currentUser.id,
          name: data.name,
          target_amount: data.targetAmount,
          current_amount: 0,
          target_date: data.targetDate
        });
        if (error) throw new Error(toSafeUserError(error));
      }
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      const nextGoals: SavingsGoal[] = existingId
        ? store.savingsGoals.map((g) => (g.id === existingId ? { ...g, ...data } : g))
        : [
            {
              id: generateUUID(),
              userId: currentUser.id,
              name: data.name,
              targetAmount: data.targetAmount,
              currentAmount: 0,
              targetDate: data.targetDate,
              category: data.category,
              contributions: [],
              createdAt: new Date().toISOString()
            },
            ...store.savingsGoals
          ];
      persistStore({ ...store, savingsGoals: nextGoals });
    }
    pushToast('Savings goal saved!', 'success');
  };

  const handleDeleteGoal = async (id: string) => {
    if (!currentUser) return;
    if (supabaseClient && !isDemoSession) {
      const { error } = await supabaseClient.from('savings_goals').delete().eq('id', id).eq('user_id', currentUser.id);
      if (error) {
        pushToast(toSafeUserError(error), 'error');
        return;
      }
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      persistStore({ ...store, savingsGoals: store.savingsGoals.filter((g) => g.id !== id) });
    }
    pushToast('Savings goal deleted.', 'info');
  };

  const handleAddContribution = async (goalId: string, amount: number, note?: string) => {
    if (!currentUser) return;
    const goal = store.savingsGoals.find((g) => g.id === goalId);
    if (!goal) return;

    if (supabaseClient && !isDemoSession) {
      const { error: cErr } = await supabaseClient.from('savings_contributions').insert({
        goal_id: goalId,
        user_id: currentUser.id,
        amount,
        note: note || null
      });
      if (cErr) throw new Error(toSafeUserError(cErr));
      const { error: gErr } = await supabaseClient
        .from('savings_goals')
        .update({ current_amount: goal.currentAmount + amount })
        .eq('id', goalId)
        .eq('user_id', currentUser.id);
      if (gErr) throw new Error(toSafeUserError(gErr));
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      const updated = store.savingsGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              currentAmount: g.currentAmount + amount,
              contributions: [
                { id: generateUUID(), goalId, amount, date: getTodayISO(), note },
                ...g.contributions
              ]
            }
          : g
      );
      persistStore({ ...store, savingsGoals: updated });
    }
    pushToast(`Added ${formatCurrency(amount, store.preferences.currency)} to ${goal.name}!`, 'success');
  };

  const handleAddRecurring = async (rawData: Omit<RecurringTransaction, 'id' | 'userId'>) => {
    if (!currentUser) return;
    const data = validateRecurringInput(rawData);

    if (supabaseClient && !isDemoSession) {
      const { error } = await supabaseClient.from('recurring_transactions').insert({
        user_id: currentUser.id,
        name: data.name,
        amount: data.amount,
        type: data.type,
        category: data.category,
        frequency: data.frequency.charAt(0).toUpperCase() + data.frequency.slice(1),
        start_date: data.startDate,
        next_due_date: data.nextDueDate,
        payment_method: data.paymentMethod,
        active: true
      });
      if (error) throw new Error(toSafeUserError(error));
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      persistStore({
        ...store,
        recurring: [{ ...data, id: generateUUID(), userId: currentUser.id }, ...store.recurring]
      });
    }
    pushToast('Recurring schedule added!', 'success');
  };

  const handleRunRecurringNow = async (item: RecurringTransaction) => {
    if (!currentUser) return;
    const nextDate = advanceRecurringDate(item.nextDueDate, item.frequency);
    await handleSaveTransaction({
      title: item.name,
      amount: item.amount,
      type: item.type,
      category: item.category,
      date: getTodayISO(),
      paymentMethod: item.paymentMethod,
      description: `Posted from ${item.frequency} recurring schedule`
    });

    if (supabaseClient && !isDemoSession) {
      await supabaseClient
        .from('recurring_transactions')
        .update({ next_due_date: nextDate })
        .eq('id', item.id)
        .eq('user_id', currentUser.id);
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      persistStore({
        ...store,
        recurring: store.recurring.map((r) => (r.id === item.id ? { ...r, nextDueDate: nextDate } : r))
      });
    }
  };

  const handleDeleteRecurring = async (id: string) => {
    if (!currentUser) return;
    if (supabaseClient && !isDemoSession) {
      const { error } = await supabaseClient.from('recurring_transactions').delete().eq('id', id).eq('user_id', currentUser.id);
      if (error) {
        pushToast(toSafeUserError(error), 'error');
        return;
      }
      setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
    } else {
      persistStore({ ...store, recurring: store.recurring.filter((r) => r.id !== id) });
    }
    pushToast('Schedule removed.', 'info');
  };

  const handleUpdatePreferences = async (patch: Partial<UserFinancialStore['preferences']>) => {
    const nextPrefs = { ...store.preferences, ...patch };
    if (supabaseClient && currentUser && !isDemoSession) {
      const { error } = await supabaseClient.from('user_preferences').upsert({
        user_id: currentUser.id,
        currency: nextPrefs.currency,
        theme: nextPrefs.theme,
        budget_alerts: nextPrefs.budgetAlerts,
        goal_alerts: nextPrefs.goalMilestones,
        recurring_alerts: nextPrefs.recurringReminders
      });
      if (error) {
        pushToast(toSafeUserError(error), 'error');
        return;
      }
    }
    persistStore({ ...store, preferences: nextPrefs });
    pushToast('Preferences updated.', 'success');
  };

  // Phase 2 AI handlers: New/Select/Delete Conversation, Send with Typing Indicator & Action Confirmation
  const handleNewAiConversation = async () => {
    if (!currentUser) return;
    const created = await createConversationRecord(
      supabaseClient,
      currentUser.id,
      isDemoSession,
      'New PocketPilot AI Chat',
      route
    );
    setConversations((prev) => [created, ...prev]);
    setActiveConversationId(created.id);
    setAiMessages([]);
  };

  const handleSelectAiConversation = async (id: string) => {
    if (!currentUser) return;
    setActiveConversationId(id);
    const msgs = await loadConversationMessages(supabaseClient, currentUser.id, id, isDemoSession);
    setAiMessages(msgs);
  };

  const handleDeleteAiConversation = async (id: string) => {
    if (!currentUser) return;
    await deleteConversationRecord(supabaseClient, currentUser.id, id, isDemoSession);
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeConversationId === id) {
      if (remaining.length > 0) {
        setActiveConversationId(remaining[0].id);
        setAiMessages(await loadConversationMessages(supabaseClient, currentUser.id, remaining[0].id, isDemoSession));
      } else {
        setActiveConversationId(null);
        setAiMessages([]);
      }
    }
  };

  const handleSendAiMessage = async (text: string) => {
    if (!currentUser || aiTyping) return;
    setAiTyping(true);
    try {
      let convId = activeConversationId;
      if (!convId) {
        const created = await createConversationRecord(
          supabaseClient,
          currentUser.id,
          isDemoSession,
          text.slice(0, 50),
          route
        );
        convId = created.id;
        setActiveConversationId(convId);
        setConversations((prev) => [created, ...prev]);
      }

      const userMsg: AiChatMessage = {
        id: generateUUID(),
        conversationId: convId,
        role: 'user',
        content: text,
        createdAt: new Date().toISOString()
      };
      setAiMessages((prev) => [...prev, userMsg]);
      await saveConversationMessage(supabaseClient, currentUser.id, userMsg, isDemoSession);

      const { reply, proposedAction } = await generateAiAssistantReply({
        prompt: text,
        store,
        currentRoute: route,
        recentHistory: [...aiMessages, userMsg].map((m) => ({ role: m.role, content: m.content })),
        supabaseClient: isDemoSession ? null : supabaseClient
      });

      const assistantMsg: AiChatMessage = {
        id: generateUUID(),
        conversationId: convId,
        role: 'assistant',
        content: reply,
        proposedAction,
        actionStatus: proposedAction ? 'pending' : undefined,
        createdAt: new Date().toISOString()
      };
      setAiMessages((prev) => [...prev, assistantMsg]);
      await saveConversationMessage(supabaseClient, currentUser.id, assistantMsg, isDemoSession);
    } catch (err) {
      pushToast(toSafeUserError(err, 'PocketPilot AI could not reply right now.'), 'error');
    } finally {
      setAiTyping(false);
    }
  };

  const handleConfirmAiAction = async (messageId: string, action: ProposedAiAction) => {
    if (!currentUser || !activeConversationId) return;
    try {
      if (action.type === 'create_budget') {
        await handleSaveBudget({
          category: String(action.payload.category || 'Transport'),
          limitAmount: Number(action.payload.limitAmount || 0),
          month: String(action.payload.month || getTodayISO().slice(0, 7))
        });
      } else if (action.type === 'create_savings_goal') {
        await handleSaveGoal({
          name: String(action.payload.name || 'Savings Goal'),
          targetAmount: Number(action.payload.targetAmount || 0),
          targetDate: String(action.payload.targetDate || getTodayISO()),
          category: String(action.payload.category || 'Savings Goal')
        });
      } else if (action.type === 'create_reminder') {
        const notif = createReminderNotification(
          String(action.payload.title || 'Reminder'),
          String(action.payload.message || 'Financial reminder'),
          currentUser.id
        );
        if (supabaseClient && !isDemoSession) {
          await supabaseClient.from('notifications').insert({
            user_id: currentUser.id,
            title: notif.title,
            message: notif.message,
            type: 'system',
            is_read: false
          });
          setStore(await fetchCloudUserStore(supabaseClient, currentUser.id));
        } else {
          persistStore({ ...store, notifications: [notif, ...store.notifications] });
        }
        pushToast('Reminder notification added!', 'success');
      }

      setAiMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, actionStatus: 'confirmed' } : m))
      );
      await updateMessageActionStatus(
        supabaseClient,
        currentUser.id,
        activeConversationId,
        messageId,
        'confirmed',
        isDemoSession
      );
    } catch (err) {
      setAiMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, actionStatus: 'failed' } : m))
      );
      pushToast(toSafeUserError(err, 'Failed to apply confirmed AI action.'), 'error');
    }
  };

  const handleCancelAiAction = async (messageId: string) => {
    if (!currentUser || !activeConversationId) return;
    setAiMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, actionStatus: 'cancelled' } : m))
    );
    await updateMessageActionStatus(
      supabaseClient,
      currentUser.id,
      activeConversationId,
      messageId,
      'cancelled',
      isDemoSession
    );
  };

  const unreadCount = useMemo(() => store.notifications.filter((n) => !n.read).length, [store.notifications]);

  const navItems: { id: AppRoute; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'transactions', label: 'Transactions', icon: <Wallet className="w-4 h-4" /> },
    { id: 'budgets', label: 'Budgets', icon: <Target className="w-4 h-4" /> },
    { id: 'savings', label: 'Savings Goals', icon: <PiggyBank className="w-4 h-4" /> },
    { id: 'analytics', label: 'Analytics', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'recurring', label: 'Recurring', icon: <Repeat className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    { id: 'settings', label: 'Settings', icon: <User className="w-4 h-4" /> }
  ];

  // Password Reset Screen
  if (authView === 'reset') {
    return (
      <>
        <PasswordResetScreen
          linkError={linkErrorBanner}
          onUpdatePassword={async (newPassword) => {
            if (!supabaseClient) throw new Error('Backend connection unavailable.');
            const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
            if (error) throw new Error(toSafeUserError(error, 'Recovery link expired or invalid. Request a new one.'));
            await recordAccountActivity(supabaseClient, 'password_changed', 'Account password was reset via recovery link.');
            try {
              await supabaseClient.auth.signOut({ scope: 'others' });
            } catch {
              // Ignore if unsupported
            }
          }}
          onCancelToLogin={() => {
            setLinkErrorBanner('');
            setAuthView('login');
            window.history.replaceState({}, document.title, window.location.pathname);
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Email Verification Gate
  if (currentUser && !isDemoSession && isCloudConnected && !emailVerified) {
    return (
      <>
        <EmailVerificationScreen
          email={currentUser.email}
          linkError={linkErrorBanner}
          onResendEmail={async () => {
            if (!supabaseClient) return;
            const { error } = await supabaseClient.auth.resend({
              type: 'signup',
              email: currentUser.email,
              options: { emailRedirectTo: window.location.origin }
            });
            if (error) throw new Error(toSafeUserError(error));
          }}
          onCheckVerification={async () => {
            if (!supabaseClient) return;
            await supabaseClient.auth.refreshSession();
            const { data } = await supabaseClient.auth.getUser();
            if (data.user?.email_confirmed_at) {
              setEmailVerified(true);
              await claimSingleDeviceSession(supabaseClient);
              await recordAccountActivity(supabaseClient, 'email_verified', 'Email address verified.');
              setStore(await fetchCloudUserStore(supabaseClient, data.user.id));
              pushToast('Email verified! Welcome to PocketPilot.', 'success');
            } else {
              throw new Error('Your email is still unverified. Click the verification link in your inbox first.');
            }
          }}
          onSignOut={handleLogout}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Unauthenticated View
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between">
        {!isCloudConnected && !isProductionBuild() && (
          <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Preview Mode:</strong> Supabase is not connected yet. Sign in locally or explore the interactive demo.
            </span>
            <button
              type="button"
              onClick={() => setSupabaseModalOpen(true)}
              className="font-semibold underline hover:text-amber-700"
            >
              Connect Backend
            </button>
          </div>
        )}

        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 sm:p-8 space-y-6">
            <div className="flex flex-col items-center text-center space-y-2">
              <BrandLogo />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {authView === 'login'
                  ? 'Sign in to manage your cashflow, budgets, and savings.'
                  : authView === 'signup'
                  ? 'Create your PocketPilot account in seconds.'
                  : 'Enter your registered email to receive a password reset link.'}
              </p>
            </div>

            {linkErrorBanner && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                {linkErrorBanner}
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {authError}
              </div>
            )}
            {authNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
                {authNotice}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authView === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Kamau"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>

              {authView !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Password</label>
                    {authView === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthView('forgot');
                          setAuthError('');
                          setAuthNotice('');
                        }}
                        className="text-[11px] font-medium text-emerald-600 hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-slate-400 hover:text-slate-600"
                      style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)' }}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {authView === 'signup' && (
                <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedLegal}
                    onChange={(e) => setAcceptedLegal(e.target.checked)}
                    className="mt-0.5 accent-emerald-600 rounded"
                  />
                  <span>
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={() => setLegalModal({ open: true, tab: 'privacy' })}
                      className="text-emerald-600 underline font-medium"
                    >
                      Privacy Policy
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setLegalModal({ open: true, tab: 'terms' })}
                      className="text-emerald-600 underline font-medium"
                    >
                      Terms of Service
                    </button>
                    .
                  </span>
                </label>
              )}

              <Button type="submit" className="w-full" loading={authLoading}>
                {authView === 'login' ? 'Sign In' : authView === 'signup' ? 'Create Account' : 'Send Reset Link'}
              </Button>
            </form>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-center">
              <Button type="button" variant="outline" className="w-full" onClick={handleDemoLogin}>
                Try Interactive Demo (Sample KES Data)
              </Button>

              <div className="text-xs text-slate-500">
                {authView === 'login' ? (
                  <>
                    New to PocketPilot?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthView('signup');
                        setAuthError('');
                        setAuthNotice('');
                      }}
                      className="font-semibold text-emerald-600 hover:underline"
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthView('login');
                      setAuthError('');
                      setAuthNotice('');
                    }}
                    className="font-semibold text-emerald-600 hover:underline"
                  >
                    Back to Sign In
                  </button>
                )}
              </div>
            </div>
          </Card>
        </div>

        <footer className="py-4 px-6 text-center text-[11px] text-slate-400 flex flex-wrap items-center justify-center gap-4">
          <span>PocketPilot Personal Finance</span>
          <button type="button" onClick={() => setLegalModal({ open: true, tab: 'privacy' })} className="hover:underline">
            Privacy Policy
          </button>
          <button type="button" onClick={() => setLegalModal({ open: true, tab: 'terms' })} className="hover:underline">
            Terms of Service
          </button>
        </footer>

        <SupabaseConnectModal
          open={supabaseModalOpen}
          onClose={() => setSupabaseModalOpen(false)}
          onConnected={() => setConfigVersion((v) => v + 1)}
        />
        <LegalComplianceModal
          open={legalModal.open}
          initialTab={legalModal.tab}
          onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  // Authenticated App Shell
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {!isCloudConnected && !isProductionBuild() && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Preview Mode:</strong> Changes are stored locally in your browser until you connect Supabase.
          </span>
          <button
            type="button"
            onClick={() => setSupabaseModalOpen(true)}
            className="font-semibold underline hover:text-amber-700"
          >
            Connect Backend
          </button>
        </div>
      )}

      <div className="flex-1 flex">
        <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 p-4">
          <div className="space-y-6">
            <BrandLogo />
            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRoute(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {Boolean(item.badge && item.badge > 0) && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          active ? 'bg-white text-emerald-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
              {isCloudConnected && !isDemoSession ? (
                <>
                  <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">Single-Device Session Active</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="truncate">{isDemoSession ? 'Demo Workspace' : 'Local Storage'}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileNavOpen(false)} />
            <div className="relative w-72 max-w-[82vw] bg-white dark:bg-slate-900 h-full p-4 flex flex-col justify-between z-10">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <BrandLogo />
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    className="p-1.5 rounded-lg text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setRoute(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                        route === item.id
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        {item.icon}
                        {item.label}
                      </span>
                      {Boolean(item.badge && item.badge > 0) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout} className="w-full">
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </div>
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="lg:hidden">
                <BrandLogo compact />
              </div>
              <span className="hidden lg:inline-block text-sm font-semibold capitalize text-slate-700 dark:text-slate-200">
                {route === 'savings' ? 'Savings Goals' : route}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setEditingTx(null);
                  setTxModalType('expense');
                  setTxModalOpen(true);
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Transaction</span>
                <span className="sm:hidden">Add</span>
              </Button>

              <button
                type="button"
                onClick={() => setRoute('notifications')}
                className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-600" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleUpdatePreferences({ theme: store.preferences.theme === 'dark' ? 'light' : 'dark' })}
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
              >
                {store.preferences.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            {route === 'dashboard' && (
              <DashboardView
                transactions={store.transactions}
                budgets={store.budgets}
                savingsGoals={store.savingsGoals}
                currency={store.preferences.currency}
                isDemo={isDemoSession}
                onNavigate={setRoute}
                onOpenQuickAdd={(type) => {
                  setEditingTx(null);
                  setTxModalType(type);
                  setTxModalOpen(true);
                }}
              />
            )}

            {route === 'transactions' && (
              <TransactionsView
                transactions={store.transactions}
                currency={store.preferences.currency}
                modalOpen={txModalOpen}
                initialType={txModalType}
                editingTx={editingTx}
                onOpenAdd={(type = 'expense') => {
                  setEditingTx(null);
                  setTxModalType(type);
                  setTxModalOpen(true);
                }}
                onOpenEdit={(tx) => {
                  setEditingTx(tx);
                  setTxModalType(tx.type);
                  setTxModalOpen(true);
                }}
                onCloseModal={() => {
                  setTxModalOpen(false);
                  setEditingTx(null);
                }}
                onSaveTx={handleSaveTransaction}
                onDeleteTx={handleDeleteTransaction}
              />
            )}

            {route === 'budgets' && (
              <BudgetsView
                budgets={store.budgets}
                transactions={store.transactions}
                currency={store.preferences.currency}
                onSaveBudget={handleSaveBudget}
                onDeleteBudget={handleDeleteBudget}
              />
            )}

            {route === 'savings' && (
              <SavingsView
                goals={store.savingsGoals}
                currency={store.preferences.currency}
                onSaveGoal={handleSaveGoal}
                onDeleteGoal={handleDeleteGoal}
                onAddContribution={handleAddContribution}
              />
            )}

            {route === 'analytics' && (
              <AnalyticsView
                transactions={store.transactions}
                currency={store.preferences.currency}
                userName={currentUser.fullName}
                store={store}
                onReportExported={(fileName) => pushToast(`Downloaded ${fileName}`, 'success')}
              />
            )}

            {route === 'recurring' && (
              <RecurringView
                items={store.recurring}
                currency={store.preferences.currency}
                onAddRecurring={handleAddRecurring}
                onRunNow={handleRunRecurringNow}
                onDeleteRecurring={handleDeleteRecurring}
              />
            )}

            {route === 'notifications' && (
              <NotificationsView
                notifications={store.notifications}
                onMarkAllRead={() =>
                  persistStore({
                    ...store,
                    notifications: store.notifications.map((n) => ({ ...n, read: true }))
                  })
                }
                onMarkRead={(id) =>
                  persistStore({
                    ...store,
                    notifications: store.notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
                  })
                }
              />
            )}

            {route === 'settings' && (
              <SettingsView
                user={currentUser}
                store={store}
                isDemo={isDemoSession}
                activities={activities}
                activitiesLoading={activitiesLoading}
                onRefreshActivities={() => void loadActivities()}
                onUpdatePreferences={handleUpdatePreferences}
                onResetDemoData={() => {
                  setStore(createDemoWorkspaceData());
                  pushToast('Demo data restored.', 'success');
                }}
                onOpenSupabaseModal={() => setSupabaseModalOpen(true)}
                onOpenLegalModal={(tab) => setLegalModal({ open: true, tab })}
              />
            )}
          </main>
        </div>
      </div>

      {route !== 'transactions' && (
        <TransactionsView
          transactions={store.transactions}
          currency={store.preferences.currency}
          modalOpen={txModalOpen}
          initialType={txModalType}
          editingTx={editingTx}
          onOpenAdd={(type = 'expense') => {
            setEditingTx(null);
            setTxModalType(type);
            setTxModalOpen(true);
          }}
          onOpenEdit={(tx) => {
            setEditingTx(tx);
            setTxModalType(tx.type);
            setTxModalOpen(true);
          }}
          onCloseModal={() => {
            setTxModalOpen(false);
            setEditingTx(null);
          }}
          onSaveTx={handleSaveTransaction}
          onDeleteTx={handleDeleteTransaction}
        />
      )}

      <FloatingAiAssistant
        conversations={conversations}
        activeConversationId={activeConversationId}
        messages={aiMessages}
        typing={aiTyping}
        onSelectConversation={(id) => void handleSelectAiConversation(id)}
        onNewConversation={() => void handleNewAiConversation()}
        onDeleteConversation={(id) => void handleDeleteAiConversation(id)}
        onSendMessage={handleSendAiMessage}
        onConfirmAction={handleConfirmAiAction}
        onCancelAction={handleCancelAiAction}
      />

      <SupabaseConnectModal
        open={supabaseModalOpen}
        onClose={() => setSupabaseModalOpen(false)}
        onConnected={() => setConfigVersion((v) => v + 1)}
      />

      <LegalComplianceModal
        open={legalModal.open}
        initialTab={legalModal.tab}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
