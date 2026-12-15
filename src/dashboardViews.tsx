// src/dashboardViews.tsx
// Dashboard, Transactions (+ Add/Edit Modal), Budgets, and Savings Goals views for PocketPilot

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  Target,
  Trash2,
  Wallet
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  AppRoute,
  Budget,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getTodayISO,
  INCOME_CATEGORIES,
  PaymentMethod,
  SavingsGoal,
  Transaction,
  TransactionType
} from './typesAndData';
import { Badge, Button, Card, EmptyState, Modal } from './uiPrimitives';

const PAYMENT_METHODS: PaymentMethod[] = ['M-Pesa', 'Bank', 'Cash', 'Card'];

export const DashboardView: React.FC<{
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  currency: CurrencyCode;
  isDemo?: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenQuickAdd: (type: TransactionType) => void;
}> = ({
  transactions,
  budgets,
  savingsGoals,
  currency,
  isDemo = false,
  onNavigate,
  onOpenQuickAdd
}) => {
  const totals = useMemo(() => {
    const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const saved = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
    const balance = income - expenses;
    return { income, expenses, saved, balance };
  }, [transactions, savingsGoals]);

  const cashflowChartData = useMemo(() => {
    const map = new Map<string, { month: string; label: string; income: number; expense: number }>();
    transactions.forEach((t) => {
      const m = t.date.slice(0, 7);
      const cur = map.get(m) || { month: m, label: formatMonthLabel(m), income: 0, expense: 0 };
      if (t.type === 'income') cur.income += t.amount;
      else cur.expense += t.amount;
      map.set(m, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [transactions]);

  const currentMonth = getTodayISO().slice(0, 7);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
            {isDemo && <Badge tone="amber">Demo Data</Badge>}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Overview of your recorded cashflow, monthly budgets, and savings progress.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => onOpenQuickAdd('income')}>
            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
            Add Income
          </Button>
          <Button size="sm" onClick={() => onOpenQuickAdd('expense')}>
            <ArrowUpRight className="w-3.5 h-3.5" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500">Net Cashflow</span>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {formatCurrency(totals.balance, currency)}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500">Total Income</span>
          <p className="text-xl font-bold text-emerald-600 mt-1">
            {formatCurrency(totals.income, currency)}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500">Total Expenses</span>
          <p className="text-xl font-bold text-rose-600 mt-1">
            {formatCurrency(totals.expenses, currency)}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-xs font-medium text-slate-500">Total Saved</span>
          <p className="text-xl font-bold text-sky-600 mt-1">
            {formatCurrency(totals.saved, currency)}
          </p>
        </Card>
      </div>

      {/* Cashflow Chart + Budgets & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Income vs. Expenses</h2>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-emerald-600 hover:underline"
            >
              View Analytics
            </button>
          </div>
          {cashflowChartData.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-5 h-5" />}
              title="No cashflow records yet"
              description="Record income or expense transactions to visualize monthly cashflow."
              actionLabel="Add Transaction"
              onAction={() => onOpenQuickAdd('expense')}
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashflowChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => formatCurrency(Number(v), currency, true)}
                  />
                  <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                  <Bar dataKey="income" name="Income" fill="#059669" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#e11d48" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Monthly Budgets</h2>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-xs font-semibold text-emerald-600 hover:underline"
            >
              Manage
            </button>
          </div>

          {budgets.length === 0 ? (
            <EmptyState
              icon={<Target className="w-5 h-5" />}
              title="No budgets set"
              description="Set category limits to monitor monthly spending."
              actionLabel="Set Budget"
              onAction={() => onNavigate('budgets')}
            />
          ) : (
            <div className="space-y-3.5">
              {budgets.slice(0, 4).map((b) => {
                const spent = transactions
                  .filter(
                    (t) =>
                      t.type === 'expense' &&
                      t.category === b.category &&
                      t.date.startsWith(b.month || currentMonth)
                  )
                  .reduce((s, t) => s + t.amount, 0);
                const pct = b.limitAmount > 0 ? Math.min(100, Math.round((spent / b.limitAmount) * 100)) : 0;

                return (
                  <div key={b.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{b.category}</span>
                      <span className="text-slate-500">
                        {formatCurrency(spent, currency)} / {formatCurrency(b.limitAmount, currency)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 90 ? 'bg-rose-600' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Transactions</h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-emerald-600 hover:underline"
          >
            See All
          </button>
        </div>

        {transactions.length === 0 ? (
          <EmptyState
            icon={<Wallet className="w-5 h-5" />}
            title="No transactions recorded"
            description="Add your first income or expense entry to begin tracking."
            actionLabel="Add Transaction"
            onAction={() => onOpenQuickAdd('expense')}
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {transactions.slice(0, 5).map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {tx.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {tx.category} • {tx.paymentMethod} • {formatDisplayDate(tx.date)}
                  </p>
                </div>
                <span
                  className={`text-xs sm:text-sm font-bold shrink-0 ${
                    tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatCurrency(tx.amount, currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export const TransactionsView: React.FC<{
  transactions: Transaction[];
  currency: CurrencyCode;
  modalOpen: boolean;
  initialType: TransactionType;
  editingTx: Transaction | null;
  onOpenAdd: (type?: TransactionType) => void;
  onOpenEdit: (tx: Transaction) => void;
  onCloseModal: () => void;
  onSaveTx: (
    data: Omit<Transaction, 'id' | 'userId' | 'createdAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteTx: (id: string) => Promise<void>;
}> = ({
  transactions,
  currency,
  modalOpen,
  initialType,
  editingTx,
  onOpenAdd,
  onOpenEdit,
  onCloseModal,
  onSaveTx,
  onDeleteTx
}) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');

  const [type, setType] = useState<TransactionType>(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('M-Pesa');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    setFormError('');
    if (editingTx) {
      setType(editingTx.type);
      setTitle(editingTx.title);
      setAmount(String(editingTx.amount));
      setCategory(editingTx.category);
      setDate(editingTx.date);
      setPaymentMethod(editingTx.paymentMethod);
      setDescription(editingTx.description || '');
    } else {
      setType(initialType);
      setTitle('');
      setAmount('');
      setCategory(initialType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
      setDate(getTodayISO());
      setPaymentMethod('M-Pesa');
      setDescription('');
    }
  }, [modalOpen, editingTx, initialType]);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [transactions, filterType, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const num = Number(amount);
    if (!title.trim() || !Number.isFinite(num) || num <= 0) {
      setFormError('Please enter a valid title and positive amount.');
      return;
    }

    setSaving(true);
    try {
      await onSaveTx(
        {
          title: title.trim(),
          amount: num,
          type,
          category,
          date,
          paymentMethod,
          description: description.trim() || undefined
        },
        editingTx?.id
      );
      onCloseModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Transactions</h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Search, filter, edit, or record income and expense entries.
            </p>
          </div>
          <Button size="sm" onClick={() => onOpenAdd('expense')}>
            <Plus className="w-3.5 h-3.5" />
            Add Transaction
          </Button>
        </div>

        <Card className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, category, or notes..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {(['all', 'income', 'expense'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                  filterType === t
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </Card>

        {filtered.length === 0 ? (
          <Card className="p-6">
            <EmptyState
              icon={<Wallet className="w-5 h-5" />}
              title="No matching transactions"
              description="Adjust your search filter or add a new transaction."
              actionLabel="Add Transaction"
              onAction={() => onOpenAdd('expense')}
            />
          </Card>
        ) : (
          <Card className="divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{tx.title}</span>
                    <Badge tone={tx.type === 'income' ? 'emerald' : 'slate'}>{tx.category}</Badge>
                    <Badge tone="sky">{tx.paymentMethod}</Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {formatDisplayDate(tx.date)}
                    {tx.description ? ` — ${tx.description}` : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <span
                    className={`text-sm font-bold ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenEdit(tx)}
                      aria-label="Edit transaction"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteTx(tx.id)}
                      aria-label="Delete transaction"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={onCloseModal}
        title={editingTx ? 'Edit Transaction' : 'Add Transaction'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setCategory(t === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
                }}
                className={`py-2 rounded-lg text-xs font-semibold capitalize ${
                  type === t ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'income' ? 'e.g., Client Retainer' : 'e.g., Supermarket Groceries'}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Amount ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note or reference"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onCloseModal}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {editingTx ? 'Save Changes' : 'Save Transaction'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export const BudgetsView: React.FC<{
  budgets: Budget[];
  transactions: Transaction[];
  currency: CurrencyCode;
  onSaveBudget: (
    data: { category: string; limitAmount: number; month: string },
    existingId?: string
  ) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
}> = ({ budgets, transactions, currency, onSaveBudget, onDeleteBudget }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [limitAmount, setLimitAmount] = useState('');
  const [month, setMonth] = useState(getTodayISO().slice(0, 7));
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditingBudget(null);
    setCategory(EXPENSE_CATEGORIES[0]);
    setLimitAmount('');
    setMonth(getTodayISO().slice(0, 7));
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditingBudget(b);
    setCategory(b.category);
    setLimitAmount(String(b.limitAmount));
    setMonth(b.month);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(limitAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    setSaving(true);
    try {
      await onSaveBudget({ category, limitAmount: num, month }, editingBudget?.id);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Budgets</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Set monthly spending limits by category and track real-time usage.
          </p>
        </div>
        <Button size="sm" onClick={openNew}>
          <Plus className="w-3.5 h-3.5" />
          Add Budget
        </Button>
      </div>

      {budgets.length === 0 ? (
        <EmptyState
          icon={<Target className="w-5 h-5" />}
          title="No budgets configured"
          description="Create monthly category budgets to stay ahead of overspending."
          actionLabel="Add Budget"
          onAction={openNew}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((b) => {
            const spent = transactions
              .filter((t) => t.type === 'expense' && t.category === b.category && t.date.startsWith(b.month))
              .reduce((s, t) => s + t.amount, 0);
            const pct = b.limitAmount > 0 ? Math.min(100, Math.round((spent / b.limitAmount) * 100)) : 0;
            const remaining = b.limitAmount - spent;

            return (
              <Card key={b.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{b.category}</h3>
                    <p className="text-xs text-slate-500">{formatMonthLabel(b.month)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      aria-label="Edit budget"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteBudget(b.id)}
                      aria-label="Delete budget"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    Spent: <strong>{formatCurrency(spent, currency)}</strong> of {formatCurrency(b.limitAmount, currency)}
                  </span>
                  <Badge tone={remaining < 0 ? 'rose' : pct >= 75 ? 'amber' : 'emerald'}>{pct}%</Badge>
                </div>

                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      remaining < 0 ? 'bg-rose-600' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="text-[11px] text-slate-500">
                  {remaining >= 0
                    ? `${formatCurrency(remaining, currency)} remaining`
                    : `${formatCurrency(Math.abs(remaining), currency)} over limit`}
                </p>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBudget ? 'Edit Budget' : 'Add Monthly Budget'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
            <select
              disabled={Boolean(editingBudget)}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Monthly Limit ({currency})
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={limitAmount}
                onChange={(e) => setLimitAmount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Month</label>
              <input
                type="month"
                disabled={Boolean(editingBudget)}
                required
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Save Budget
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const SavingsView: React.FC<{
  goals: SavingsGoal[];
  currency: CurrencyCode;
  onSaveGoal: (
    data: { name: string; targetAmount: number; targetDate: string; category: string },
    existingId?: string
  ) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onAddContribution: (goalId: string, amount: number, note?: string) => Promise<void>;
}> = ({ goals, currency, onSaveGoal, onDeleteGoal, onAddContribution }) => {
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState(getTodayISO());
  const [category, setCategory] = useState('Emergency Fund');
  const [savingGoal, setSavingGoal] = useState(false);

  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositNote, setDepositNote] = useState('');
  const [savingDeposit, setSavingDeposit] = useState(false);

  const openCreate = () => {
    setEditingGoal(null);
    setName('');
    setTargetAmount('');
    setTargetDate(getTodayISO());
    setCategory('Emergency Fund');
    setGoalModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditingGoal(g);
    setName(g.name);
    setTargetAmount(String(g.targetAmount));
    setTargetDate(g.targetDate);
    setCategory(g.category || 'Savings Goal');
    setGoalModalOpen(true);
  };

  const handleGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(targetAmount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) return;
    setSavingGoal(true);
    try {
      await onSaveGoal(
        {
          name: name.trim(),
          targetAmount: num,
          targetDate,
          category: category.trim() || 'Savings Goal'
        },
        editingGoal?.id
      );
      setGoalModalOpen(false);
    } finally {
      setSavingGoal(false);
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoal) return;
    const num = Number(depositAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    setSavingDeposit(true);
    try {
      await onAddContribution(depositGoal.id, num, depositNote.trim() || undefined);
      setDepositGoal(null);
      setDepositAmount('');
      setDepositNote('');
    } finally {
      setSavingDeposit(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Savings Goals</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Track milestones, add contributions, and monitor progress toward targets.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="w-3.5 h-3.5" />
          New Goal
        </Button>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="w-5 h-5" />}
          title="No savings goals yet"
          description="Create a savings goal for emergencies, travel, equipment, or future plans."
          actionLabel="Create Goal"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const pct =
              g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;

            return (
              <Card key={g.id} className="p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge tone="emerald">{g.category || 'Savings Goal'}</Badge>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">{g.name}</h3>
                    <p className="text-xs text-slate-500">Target date: {formatDisplayDate(g.targetDate)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(g)}
                      aria-label="Edit goal"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteGoal(g.id)}
                      aria-label="Delete goal"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatCurrency(g.currentAmount, currency)} / {formatCurrency(g.targetAmount, currency)}
                  </span>
                  <span className="font-bold text-emerald-600">{pct}%</span>
                </div>

                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
                </div>

                <div className="pt-1 flex justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDepositGoal(g);
                      setDepositAmount('');
                      setDepositNote('');
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Deposit
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
      >
        <form onSubmit={handleGoalSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Goal Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Emergency Fund"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Amount ({currency})
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Target Date</label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={savingGoal}>
              Save Goal
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(depositGoal)}
        onClose={() => setDepositGoal(null)}
        title={depositGoal ? `Add Deposit — ${depositGoal.name}` : 'Add Deposit'}
      >
        <form onSubmit={handleDepositSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Deposit Amount ({currency})
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Note (Optional)
            </label>
            <input
              type="text"
              value={depositNote}
              onChange={(e) => setDepositNote(e.target.value)}
              placeholder="e.g., Monthly transfer"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDepositGoal(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={savingDeposit}>
              Add Deposit
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
