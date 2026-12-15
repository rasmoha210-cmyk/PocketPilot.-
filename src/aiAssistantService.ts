// src/aiAssistantService.ts
// PocketPilot AI context builder, action proposer, provider gateway & Supabase conversation store

import { SupabaseClient } from '@supabase/supabase-js';
import {
  AppNotification,
  AppRoute,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  formatCurrency,
  getTodayISO,
  UserFinancialStore
} from './typesAndData';
import { generateUUID } from './typesAndData';

export type ProposedAiActionType = 'create_budget' | 'create_savings_goal' | 'create_reminder';

export interface ProposedAiAction {
  id: string;
  type: ProposedAiActionType;
  summary: string;
  payload: Record<string, string | number>;
}

export interface AiChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  proposedAction?: ProposedAiAction;
  actionStatus?: 'pending' | 'confirmed' | 'cancelled' | 'failed';
  createdAt: string;
}

export interface AiConversation {
  id: string;
  title: string;
  contextRoute: AppRoute;
  updatedAt: string;
}

export interface ScopedFinancialContext {
  currentRoute: AppRoute;
  currency: CurrencyCode;
  totals: {
    income: number;
    expenses: number;
    netSavings: number;
    transactionCount: number;
    budgetCount: number;
    savingsGoalCount: number;
    totalSaved: number;
    totalTarget: number;
  };
  topSpendingCategories: { category: string; amount: number }[];
  budgetStatuses: { category: string; limit: number; spent: number; ratioPct: number }[];
  recentSummary: { date: string; type: string; category: string; amount: number }[];
}

const LOCAL_CONV_KEY = 'pocketpilot_ai_conversations_v1';
const LOCAL_MSG_KEY = 'pocketpilot_ai_messages_v1';
const LAST_AI_CALL_KEY = 'pocketpilot_ai_last_call_ms';

export const SUGGESTED_AI_QUESTIONS: string[] = [
  'Analyze my spending and budget performance this month',
  'How do I create a budget and generate a PDF report?',
  'Create a monthly transport budget of 5,000',
  'Create a savings goal for Emergency Fund of 50,000'
];

export const buildScopedFinancialContext = (
  store: UserFinancialStore,
  currentRoute: AppRoute
): ScopedFinancialContext => {
  const income = store.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const expenses = store.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const catMap = new Map<string, number>();
  store.transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount));

  const topSpendingCategories = Array.from(catMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const currentMonth = getTodayISO().slice(0, 7);
  const budgetStatuses = store.budgets.map((b) => {
    const spent = store.transactions
      .filter((t) => t.type === 'expense' && t.category === b.category && t.date.startsWith(b.month || currentMonth))
      .reduce((s, t) => s + t.amount, 0);
    const ratioPct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
    return { category: b.category, limit: b.limitAmount, spent, ratioPct };
  });

  const totalSaved = store.savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = store.savingsGoals.reduce((s, g) => s + g.targetAmount, 0);

  // Only pass sanitized summary rows (no free-text notes/descriptions sent to external AI)
  const recentSummary = store.transactions.slice(0, 8).map((t) => ({
    date: t.date,
    type: t.type,
    category: t.category,
    amount: t.amount
  }));

  return {
    currentRoute,
    currency: store.preferences.currency,
    totals: {
      income,
      expenses,
      netSavings: income - expenses,
      transactionCount: store.transactions.length,
      budgetCount: store.budgets.length,
      savingsGoalCount: store.savingsGoals.length,
      totalSaved,
      totalTarget
    },
    topSpendingCategories,
    budgetStatuses,
    recentSummary
  };
};

const parseNumberFromText = (text: string): number | null => {
  const cleaned = text.replace(/,/g, '');
  const match = cleaned.match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const val = Number(match[1]);
  return Number.isFinite(val) && val > 0 ? val : null;
};

const detectProposedAction = (prompt: string, currency: CurrencyCode): ProposedAiAction | undefined => {
  const lower = prompt.toLowerCase();

  // 1. Create budget proposal
  if (lower.includes('budget') && (lower.includes('create') || lower.includes('set') || lower.includes('add'))) {
    const amount = parseNumberFromText(prompt);
    if (amount) {
      const matchedCategory =
        EXPENSE_CATEGORIES.find((c) => lower.includes(c.toLowerCase())) ||
        (lower.includes('transport') || lower.includes('matatu') || lower.includes('fare')
          ? 'Transport'
          : lower.includes('food') || lower.includes('grocer')
          ? 'Food & Dining'
          : 'Other Expense');
      const month = getTodayISO().slice(0, 7);
      return {
        id: generateUUID(),
        type: 'create_budget',
        summary: `Create ${month} budget for "${matchedCategory}" with limit ${formatCurrency(amount, currency)}.`,
        payload: { category: matchedCategory, limitAmount: amount, month }
      };
    }
  }

  // 2. Create savings goal proposal
  if ((lower.includes('goal') || lower.includes('saving')) && (lower.includes('create') || lower.includes('add') || lower.includes('start'))) {
    const amount = parseNumberFromText(prompt);
    if (amount) {
      const nameMatch = prompt.match(/(?:for|named|called)\s+([a-zA-Z0-9\s-]{2,40}?)(?:\s+(?:of|with|target|by)\b|$)/i);
      const goalName = nameMatch?.[1]?.trim() || 'New Savings Goal';
      const nextYear = new Date();
      nextYear.setMonth(nextYear.getMonth() + 6);
      const targetDate = nextYear.toISOString().split('T')[0];
      return {
        id: generateUUID(),
        type: 'create_savings_goal',
        summary: `Create savings goal "${goalName}" with target ${formatCurrency(amount, currency)} by ${targetDate}.`,
        payload: { name: goalName, targetAmount: amount, targetDate, category: 'Savings Goal' }
      };
    }
  }

  // 3. Create reminder proposal
  if (lower.includes('remind') || lower.includes('reminder')) {
    const title = prompt.replace(/^(please\s+)?(create|set|add)\s+(a\s+)?reminder\s*(to|for)?\s*/i, '').trim() || 'Financial Check-in Reminder';
    return {
      id: generateUUID(),
      type: 'create_reminder',
      summary: `Add reminder notification: "${title.slice(0, 120)}".`,
      payload: { title: title.slice(0, 120), message: `PocketPilot AI reminder: ${title.slice(0, 180)}` }
    };
  }

  return undefined;
};

const buildFeatureGuidance = (lower: string, route: AppRoute): string | null => {
  if (lower.includes('how do i create a budget') || lower.includes('how to create a budget') || lower.includes('spending limit')) {
    return `To set a budget on **Budgets** (current page: **${route}**):\n1. Open **Budgets** from the navigation menu.\n2. Click **Add Budget**, select a category, enter your monthly limit, and choose the target month.\n3. Track live progress bars as expenses are recorded.`;
  }
  if (lower.includes('how do i add a transaction') || lower.includes('add transaction')) {
    return `To record income or expenses:\n1. Click **Add Transaction** in the top bar (or open **Transactions**).\n2. Choose **Expense** or **Income**, enter title, amount, category, date, and payment method (e.g., M-Pesa, Cash, Bank).\n3. Save to update balances, budgets, and charts immediately.`;
  }
  if (lower.includes('where can i see my savings') || lower.includes('savings goal')) {
    return `Open **Savings Goals** from the sidebar or mobile menu to view target amounts, progress bars, target dates, and deposit history, or add a new deposit directly to any goal.`;
  }
  if (lower.includes('report') || lower.includes('pdf')) {
    return `You can generate branded PDF reports from **Analytics** (or the **Export PDF** report controls): choose **Complete Financial Report** or an individual **Transactions / Budgets / Savings / Analytics** report, pick a date range, preview, and download.`;
  }
  return null;
};

export const generateAiAssistantReply = async (params: {
  prompt: string;
  store: UserFinancialStore;
  currentRoute: AppRoute;
  recentHistory: { role: 'user' | 'assistant'; content: string }[];
  supabaseClient: SupabaseClient | null;
}): Promise<{ reply: string; proposedAction?: ProposedAiAction }> => {
  const { prompt, store, currentRoute, recentHistory, supabaseClient } = params;
  const now = Date.now();
  const lastCall = Number(sessionStorage.getItem(LAST_AI_CALL_KEY) || '0');
  if (now - lastCall < 1200) {
    throw new Error('Please wait a moment before sending another message.');
  }
  sessionStorage.setItem(LAST_AI_CALL_KEY, String(now));

  const ctx = buildScopedFinancialContext(store, currentRoute);
  const proposedAction = detectProposedAction(prompt, ctx.currency);

  if (proposedAction) {
    return {
      reply: `I have prepared the following action for your confirmation:\n\n**${proposedAction.summary}**\n\nPlease confirm below if you want me to apply this change to your PocketPilot account, or cancel if you prefer not to.`,
      proposedAction
    };
  }

  // Attempt server-side Edge Function if Supabase is configured
  if (supabaseClient) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 14_000);
    try {
      const { data, error } = await supabaseClient.functions.invoke('pocketpilot-ai', {
        body: {
          message: prompt,
          context: ctx,
          history: recentHistory.slice(-6)
        }
      });
      window.clearTimeout(timer);
      if (!error && data && typeof (data as { reply?: unknown }).reply === 'string') {
        return { reply: String((data as { reply: string }).reply) };
      }
    } catch {
      window.clearTimeout(timer);
      // Fall through to grounded local analysis so the user still gets a factual answer
    }
  }

  const lower = prompt.toLowerCase();
  const guide = buildFeatureGuidance(lower, currentRoute);
  if (guide) {
    return { reply: guide };
  }

  const { income, expenses, netSavings, totalSaved, totalTarget } = ctx.totals;
  const topCatText =
    ctx.topSpendingCategories.length > 0
      ? ctx.topSpendingCategories
          .map((c) => `${c.category} (${formatCurrency(c.amount, ctx.currency)})`)
          .join(', ')
      : 'No expense transactions recorded yet';

  const budgetAlerts = ctx.budgetStatuses.filter((b) => b.ratioPct >= 75);
  const budgetNote =
    budgetAlerts.length > 0
      ? `Budgets at or above 75% usage: ${budgetAlerts
          .map((b) => `${b.category} at ${b.ratioPct}% (${formatCurrency(b.spent, ctx.currency)} / ${formatCurrency(b.limit, ctx.currency)})`)
          .join('; ')}.`
      : ctx.budgetStatuses.length > 0
      ? 'All recorded budgets are currently below 75% usage.'
      : 'No monthly budgets configured yet.';

  return {
    reply:
      `Based on your recorded PocketPilot data (on **${currentRoute}**):\n` +
      `• **Recorded Income:** ${formatCurrency(income, ctx.currency)} | **Recorded Expenses:** ${formatCurrency(expenses, ctx.currency)} | **Net Cashflow:** ${formatCurrency(netSavings, ctx.currency)}\n` +
      `• **Top Expense Categories:** ${topCatText}\n` +
      `• **Budget Status:** ${budgetNote}\n` +
      `• **Savings Progress:** ${formatCurrency(totalSaved, ctx.currency)} saved toward ${formatCurrency(totalTarget, ctx.currency)} total goal targets.\n\n` +
      `*Note: These figures reflect recorded entries only and are not financial or investment guarantees.*`
  };
};

// Persistence helpers (Supabase when available, with local fallback for preview/demo)
export const loadConversationsList = async (
  client: SupabaseClient | null,
  userId: string,
  isDemo: boolean
): Promise<AiConversation[]> => {
  if (client && !isDemo) {
    const { data, error } = await client
      .from('ai_conversations')
      .select('id, title, context_route, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(25);
    if (!error && data) {
      return data.map((r) => ({
        id: r.id,
        title: r.title,
        contextRoute: (r.context_route || 'dashboard') as AppRoute,
        updatedAt: r.updated_at
      }));
    }
  }
  try {
    const raw = localStorage.getItem(`${LOCAL_CONV_KEY}_${userId}`);
    return raw ? (JSON.parse(raw) as AiConversation[]) : [];
  } catch {
    return [];
  }
};

export const createConversationRecord = async (
  client: SupabaseClient | null,
  userId: string,
  isDemo: boolean,
  title: string,
  contextRoute: AppRoute
): Promise<AiConversation> => {
  const conv: AiConversation = {
    id: generateUUID(),
    title: title.slice(0, 80) || 'New PocketPilot AI Chat',
    contextRoute,
    updatedAt: new Date().toISOString()
  };
  if (client && !isDemo) {
    const { error } = await client.from('ai_conversations').insert({
      id: conv.id,
      user_id: userId,
      title: conv.title,
      context_route: conv.contextRoute
    });
    if (error) throw error;
  } else {
    const list = await loadConversationsList(null, userId, true);
    localStorage.setItem(`${LOCAL_CONV_KEY}_${userId}`, JSON.stringify([conv, ...list]));
  }
  return conv;
};

export const loadConversationMessages = async (
  client: SupabaseClient | null,
  userId: string,
  conversationId: string,
  isDemo: boolean
): Promise<AiChatMessage[]> => {
  if (client && !isDemo) {
    const { data, error } = await client
      .from('ai_messages')
      .select('id, conversation_id, role, content, proposed_action, action_status, created_at')
      .eq('conversation_id', conversationId)
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (!error && data) {
      return data
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({
          id: m.id,
          conversationId: m.conversation_id,
          role: m.role as 'user' | 'assistant',
          content: m.content,
          proposedAction: (m.proposed_action as ProposedAiAction | null) || undefined,
          actionStatus: (m.action_status as AiChatMessage['actionStatus']) || undefined,
          createdAt: m.created_at
        }));
    }
  }
  try {
    const raw = localStorage.getItem(`${LOCAL_MSG_KEY}_${conversationId}`);
    return raw ? (JSON.parse(raw) as AiChatMessage[]) : [];
  } catch {
    return [];
  }
};

export const saveConversationMessage = async (
  client: SupabaseClient | null,
  userId: string,
  msg: AiChatMessage,
  isDemo: boolean
): Promise<void> => {
  if (client && !isDemo) {
    const { error } = await client.from('ai_messages').insert({
      id: msg.id,
      conversation_id: msg.conversationId,
      user_id: userId,
      role: msg.role,
      content: msg.content,
      proposed_action: msg.proposedAction || null,
      action_status: msg.actionStatus || null
    });
    if (error) throw error;
    await client
      .from('ai_conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', msg.conversationId)
      .eq('user_id', userId);
  } else {
    const existing = await loadConversationMessages(null, userId, msg.conversationId, true);
    localStorage.setItem(`${LOCAL_MSG_KEY}_${msg.conversationId}`, JSON.stringify([...existing, msg]));
  }
};

export const updateMessageActionStatus = async (
  client: SupabaseClient | null,
  userId: string,
  conversationId: string,
  messageId: string,
  status: NonNullable<AiChatMessage['actionStatus']>,
  isDemo: boolean
): Promise<void> => {
  if (client && !isDemo) {
    await client
      .from('ai_messages')
      .update({ action_status: status })
      .eq('id', messageId)
      .eq('user_id', userId);
  } else {
    const existing = await loadConversationMessages(null, userId, conversationId, true);
    const updated = existing.map((m) => (m.id === messageId ? { ...m, actionStatus: status } : m));
    localStorage.setItem(`${LOCAL_MSG_KEY}_${conversationId}`, JSON.stringify(updated));
  }
};

export const deleteConversationRecord = async (
  client: SupabaseClient | null,
  userId: string,
  conversationId: string,
  isDemo: boolean
): Promise<void> => {
  if (client && !isDemo) {
    const { error } = await client
      .from('ai_conversations')
      .delete()
      .eq('id', conversationId)
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const list = await loadConversationsList(null, userId, true);
    localStorage.setItem(
      `${LOCAL_CONV_KEY}_${userId}`,
      JSON.stringify(list.filter((c) => c.id !== conversationId))
    );
    localStorage.removeItem(`${LOCAL_MSG_KEY}_${conversationId}`);
  }
};

export const createReminderNotification = (title: string, message: string, userId: string): AppNotification => ({
  id: generateUUID(),
  userId,
  title,
  message,
  category: 'general',
  severity: 'info',
  read: false,
  createdAt: new Date().toISOString()
});
      
