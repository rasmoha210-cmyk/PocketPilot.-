// src/analyticsAndRecurringViews.tsx
// PocketPilot Analytics & Recurring Views

import React, { useMemo, useState } from 'react';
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
import { Play, Plus, Repeat, Trash2, TrendingUp } from 'lucide-react';
import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getTodayISO,
  INCOME_CATEGORIES,
  PaymentMethod,
  RecurringFrequency,
  RecurringTransaction,
  Transaction,
  TransactionType,
  UserFinancialStore
} from './typesAndData';
import { PdfReportExportCard } from './pdfReportExport';
import { Badge, Button, Card, EmptyState, Modal } from './uiPrimitives';

export const AnalyticsView: React.FC<{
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

export const RecurringView: React.FC<{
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
                                             
