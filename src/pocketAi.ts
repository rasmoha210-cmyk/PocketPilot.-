// src/pocketAi.ts
// Self-contained PocketPilot AI Assistant Service (Supabase Edge Function + Direct Gemini Fallback)

import { createClient } from '@supabase/supabase-js';

export interface FinancialItem {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
}

export interface BudgetItem {
  id: string;
  category: string;
  limit: number;
}

export interface SavingsItem {
  id: string;
  name: string;
  current: number;
  target: number;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface PocketContext {
  currency: string;
  transactions: FinancialItem[];
  budgets: BudgetItem[];
  savings: SavingsItem[];
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;

const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

export function buildLocalSummary(ctx: PocketContext): string {
  const income = ctx.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const expenses = ctx.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const net = income - expenses;

  const byCat: Record<string, number> = {};
  ctx.transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    });

  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const totalSaved = ctx.savings.reduce((s, g) => s + g.current, 0);
  const totalTarget = ctx.savings.reduce((s, g) => s + g.target, 0);

  return [
    `Here is your current PocketPilot snapshot (${ctx.currency}):`,
    `• Income: ${ctx.currency} ${income.toLocaleString()} | Expenses: ${ctx.currency} ${expenses.toLocaleString()} | Net: ${ctx.currency} ${net.toLocaleString()}`,
    topCat
      ? `• Highest Expense Category: ${topCat[0]} (${ctx.currency} ${topCat[1].toLocaleString()})`
      : `• No expense categories recorded yet.`,
    `• Savings Progress: ${ctx.currency} ${totalSaved.toLocaleString()} of ${ctx.currency} ${totalTarget.toLocaleString()} target.`
  ].join('\n');
}

export async function askPocketAi(
  prompt: string,
  ctx: PocketContext,
  history: AiMessage[]
): Promise<string> {
  const systemPrompt = `You are PocketPilot AI, a concise, practical personal finance assistant.
User Currency: ${ctx.currency}
Summary Context:
${buildLocalSummary(ctx)}
Keep answers short, actionable, and grounded strictly in the user's numbers.`;

  // 1. Try Supabase Edge Function ('pocketpilot-ai') first if configured
  if (supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('pocketpilot-ai', {
        body: {
          message: prompt,
          context: ctx,
          history: history.slice(-6).map((m) => ({ role: m.role, content: m.content }))
        }
      });
      if (!error && data && typeof data.reply === 'string' && data.reply.trim()) {
        return data.reply.trim();
      }
    } catch {
      // Fall through to direct Gemini or local fallback
    }
  }

  // 2. Try direct Gemini REST API if VITE_GEMINI_API_KEY is present
  if (GEMINI_KEY && GEMINI_KEY.trim().length > 10) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          GEMINI_KEY.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemPrompt}\n\nUser Question: ${prompt}` }]
              }
            ]
          })
        }
      );
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === 'string' && text.trim()) {
          return text.trim();
        }
      }
    } catch {
      // Fall through to local deterministic summary
    }
  }

  // 3. Zero-failure deterministic fallback
  return `${buildLocalSummary(ctx)}\n\nTip: Connect your Supabase Edge Function (GEMINI_API_KEY) for deeper conversational AI insights.`;
  }
    
