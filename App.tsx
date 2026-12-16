// src/App.tsx
// Clean, Self-Contained PocketPilot Application Shell (Zero Missing Imports)

import React, { useEffect, useMemo, useState } from 'react';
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
  Bot,
  LayoutDashboard,
  LogOut,
  Moon,
  PiggyBank,
  Plus,
  Send,
  Sparkles,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
  X
} from 'lucide-react';
import {
  AiMessage,
  askPocketAi,
  BudgetItem,
  FinancialItem,
  SavingsItem
} from './pocketAi';
import { PdfReportCard } from './pdfExport';

type TabRoute = 'dashboard' | 'transactions' | 'budgets' | 'savings' | 'analytics';

const CATEGORIES = [
  'Salary',
  'Business',
  'Housing & Rent',
  'Food & Dining',
  'Transport',
  'Utilities',
  'Healthcare',
  'Savings',
  'Other'
];

const INITIAL_TX: FinancialItem[] = [
  {
    id: '1',
    title: 'Monthly Salary',
    amount: 95000,
    type: 'income',
    category: 'Salary',
    date: new Date().toISOString().slice(0, 7) + '-01'
  },
  {
    id: '2',
    title: 'Apartment Rent',
    amount: 28000,
    type: 'expense',
    category: 'Housing & Rent',
    date: new Date().toISOString().slice(0, 7) + '-03'
  },
  {
    id: '3',
    title: 'Groceries & Market',
    amount: 9500,
    type: 'expense',
    category: 'Food & Dining',
    date: new Date().toISOString().slice(0, 7) + '-06'
  },
  {
    id: '4',
    title: 'Fuel & Commute',
    amount: 4500,
    type: 'expense',
    category: 'Transport',
    date: new Date().toISOString().slice(0, 7) + '-08'
  }
];

const INITIAL_BUDGETS: BudgetItem[] = [
  { id: 'b1', category: 'Food & Dining', limit: 15000 },
  { id: 'b2', category: 'Transport', limit: 8000 }
];

const INITIAL_SAVINGS: SavingsItem[] = [
  { id: 's1', name: 'Emergency Reserve', current: 45000, target: 120000 }
];

export function App() {
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');

  const [currency, setCurrency] = useState('KES');
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState<TabRoute>('dashboard');

  const [transactions, setTransactions] = useState<FinancialItem[]>(INITIAL_TX);
  const [budgets, setBudgets] = useState<BudgetItem[]>(INITIAL_BUDGETS);
  const [savings, setSavings] = useState<SavingsItem[]>(INITIAL_SAVINGS);

  // Quick Add Transaction State
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState('Food & Dining');

  // Budget Form State
  const [budgetCat, setBudgetCat] = useState('Transport');
  const [budgetLimit, setBudgetLimit] = useState('');

  // Savings Form State
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');

  // Floating Pocket AI State
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<AiMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Hi! Ask me about your spending, budgets, or savings goals anytime.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const totals = useMemo(() => {
    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return { income, expenses, net: income - expenses };
  }, [transactions]);

  const categoryChartData = useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return Object.entries(map).map(([category, amount]) => ({ category, amount }));
  }, [transactions]);

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(txAmount);
    if (!txTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
    setTransactions((prev) => [
      {
        id: String(Date.now()),
        title: txTitle.trim(),
        amount: amt,
        type: txType,
        category: txCategory,
        date: new Date().toISOString().slice(0, 10)
      },
      ...prev
    ]);
    setTxTitle('');
    setTxAmount('');
  };

  const handleAddBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const lim = Number(budgetLimit);
    if (!Number.isFinite(lim) || lim <= 0) return;
    setBudgets((prev) => [
      ...prev.filter((b) => b.category !== budgetCat),
      { id: String(Date.now()), category: budgetCat, limit: lim }
    ]);
    setBudgetLimit('');
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const tgt = Number(goalTarget);
    if (!goalName.trim() || !Number.isFinite(tgt) || tgt <= 0) return;
    setSavings((prev) => [
      ...prev,
      { id: String(Date.now()), name: goalName.trim(), current: 0, target: tgt }
    ]);
    setGoalName('');
    setGoalTarget('');
  };

  const handleSendAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = aiInput.trim();
    if (!text || aiLoading) return;

    const userMsg: AiMessage = {
      id: String(Date.now()),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setAiMessages((prev) => [...prev, userMsg]);
    setAiInput('');
    setAiLoading(true);

    const reply = await askPocketAi(
      text,
      { currency, transactions, budgets, savings },
      [...aiMessages, userMsg]
    );

    setAiMessages((prev) => [
      ...prev,
      {
        id: String(Date.now() + 1),
        role: 'assistant',
        content: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setAiLoading(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">PocketPilot</h1>
              <p className="text-xs text-slate-500">Personal Finance & AI Copilot</p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setUser({
                name: nameInput.trim() || 'Alex Kamau',
                email: emailInput.trim() || 'alex@pocketpilot.app'
              });
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Your Name
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Alex Kamau"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email
              </label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
            >
              Open Workspace
            </button>
          </form>

          <button
            type="button"
            onClick={() => setUser({ name: 'Demo User', email: 'demo@pocketpilot.app' })}
            className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Launch Instant Demo (KES)
          </button>
        </div>
      </div>
    );
  }

  const navItems: { id: TabRoute; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'transactions', label: 'Transactions', icon: <Wallet className="w-4 h-4" /> },
    { id: 'budgets', label: 'Budgets', icon: <Target className="w-4 h-4" /> },
    { id: 'savings', label: 'Savings', icon: <PiggyBank className="w-4 h-4" /> },
    { id: 'analytics', label: 'Reports & PDF', icon: <TrendingUp className="w-4 h-4" /> }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <Wallet className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm sm:text-base">PocketPilot</span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="KES">KES</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>

          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setUser(null)}
            className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex gap-2 overflow-x-auto py-2.5">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === item.id
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6 pb-24">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <span className="text-xs text-slate-500">Total Income</span>
            <p className="text-xl font-bold text-emerald-600 mt-1">
              {currency} {totals.income.toLocaleString()}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <span className="text-xs text-slate-500">Total Expenses</span>
            <p className="text-xl font-bold text-rose-600 mt-1">
              {currency} {totals.expenses.toLocaleString()}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <span className="text-xs text-slate-500">Net Balance</span>
            <p className="text-xl font-bold mt-1">
              {currency} {totals.net.toLocaleString()}
            </p>
          </div>
        </div>

        {(tab === 'dashboard' || tab === 'transactions') && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddTx}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input
                type="text"
                required
                value={txTitle}
                onChange={(e) => setTxTitle(e.target.value)}
                placeholder="Title (e.g. Lunch)"
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                required
                min="1"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Amount"
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
              <select
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.map((t) => (
                <div key={t.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      {t.category} • {t.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-bold ${
                        t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '-'}
                      {currency} {t.amount.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setTransactions((prev) => prev.filter((item) => item.id !== t.id))
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'budgets' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddBudget}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3"
            >
              <select
                value={budgetCat}
                onChange={(e) => setBudgetCat(e.target.value)}
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min="1"
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(e.target.value)}
                placeholder="Monthly Limit"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Save Budget
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {budgets.map((b) => {
                const spent = transactions
                  .filter((t) => t.type === 'expense' && t.category === b.category)
                  .reduce((s, t) => s + t.amount, 0);
                const pct = Math.min(100, Math.round((spent / b.limit) * 100));
                return (
                  <div
                    key={b.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2"
                  >
                    <div className="flex justify-between text-sm font-bold">
                      <span>{b.category}</span>
                      <span>
                        {currency} {spent.toLocaleString()} / {b.limit.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${pct >= 90 ? 'bg-rose-600' : 'bg-emerald-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'savings' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddGoal}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                required
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="Goal Name (e.g. Emergency Fund)"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                required
                min="1"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="Target Amount"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Create Goal
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savings.map((g) => {
                const pct = Math.min(100, Math.round((g.current / g.target) * 100));
                return (
                  <div
                    key={g.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm">{g.name}</span>
                      <span className="text-xs font-semibold text-emerald-600">{pct}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {currency} {g.current.toLocaleString()} / {g.target.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSavings((prev) =>
                            prev.map((item) =>
                              item.id === g.id ? { ...item, current: item.current + 5000 } : item
                            )
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold"
                      >
                        +5,000 Deposit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'analytics' && (
          <div className="space-y-5">
            <PdfReportCard
              userName={user.name}
              currency={currency}
              transactions={transactions}
              budgets={budgets}
              savings={savings}
            />

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h2 className="text-sm font-bold mb-4">Expenses by Category</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="amount" fill="#059669" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Pocket AI Assistant */}
      <div className="fixed bottom-4 right-4 z-40">
        {aiOpen ? (
          <div className="w-[92vw] max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-emerald-600 text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-bold">PocketPilot AI</span>
              </div>
              <button type="button" onClick={() => setAiOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 h-72 overflow-y-auto space-y-2.5 text-xs">
              {aiMessages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-emerald-600 text-white ml-8'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 mr-6'
                  }`}
                >
                  {m.content}
                </div>
              ))}
              {aiLoading && (
                <div className="text-slate-400 text-[11px] px-2">Thinking...</div>
              )}
            </div>

            <form
              onSubmit={handleSendAi}
              className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex gap-2"
            >
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ask PocketPilot AI..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="px-3 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg"
          >
            <Bot className="w-4 h-4" />
            Pocket AI
          </button>
        )}
      </div>
    </div>
  );
}

export default App;
