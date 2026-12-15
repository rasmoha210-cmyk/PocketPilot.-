// supabase/functions/pocketpilot-ai/index.ts
// Server-side Supabase Edge Function for PocketPilot AI (Gemini API via env secret + strict CORS)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DEFAULT_ALLOWED_ORIGIN = 'https://pocketpilot.vercel.app';

function getAllowedOrigins(): string[] {
  const raw = Deno.env.get('ALLOWED_ORIGIN') || DEFAULT_ALLOWED_ORIGIN;
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function buildCorsHeaders(req: Request): Record<string, string> {
  const requestOrigin = req.headers.get('Origin') || '';
  const allowedOrigins = getAllowedOrigins();
  const matchedOrigin = allowedOrigins.includes(requestOrigin)
    ? requestOrigin
    : allowedOrigins[0] || DEFAULT_ALLOWED_ORIGIN;

  return {
    'Access-Control-Allow-Origin': matchedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-device-session',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}

// Lightweight per-isolate rate limiter (resets per cold start)
const recentRequestsByUser = new Map<string, number[]>();
const RATE_LIMIT_MAX = 15;
const RATE_LIMIT_WINDOW_MS = 60_000;

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const timestamps = (recentRequestsByUser.get(userId) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX) {
    recentRequestsByUser.set(userId, timestamps);
    return true;
  }
  timestamps.push(now);
  recentRequestsByUser.set(userId, timestamps);
  return false;
}

function jsonResponse(
  corsHeaders: Record<string, string>,
  body: Record<string, unknown>,
  status = 200
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json'
    }
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  const corsHeaders = buildCorsHeaders(req);
  const requestOrigin = req.headers.get('Origin');
  const allowedOrigins = getAllowedOrigins();

  // Reject browser requests from unapproved origins
  if (requestOrigin && !allowedOrigins.includes(requestOrigin)) {
    return jsonResponse(corsHeaders, { error: 'Origin not allowed by CORS policy.' }, 403);
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse(corsHeaders, { error: 'Method not allowed.' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    const geminiModel = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse(corsHeaders, { error: 'Supabase backend environment is not configured.' }, 500);
    }

    if (!geminiApiKey) {
      return jsonResponse(corsHeaders, { error: 'AI service key is not configured on the server.' }, 503);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
      return jsonResponse(corsHeaders, { error: 'Missing or invalid authorization token.' }, 401);
    }

    // Verify authenticated user using caller's JWT
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader }
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return jsonResponse(corsHeaders, { error: 'Unauthorized session.' }, 401);
    }

    const userId = userData.user.id;
    if (!userData.user.email_confirmed_at) {
      return jsonResponse(corsHeaders, { error: 'Email verification is required before using PocketPilot AI.' }, 403);
    }

    if (isRateLimited(userId)) {
      return jsonResponse(corsHeaders, { error: 'Too many AI requests. Please wait a minute and try again.' }, 429);
    }

    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody.message !== 'string' || !rawBody.message.trim()) {
      return jsonResponse(corsHeaders, { error: 'A valid message prompt is required.' }, 400);
    }

    const message = rawBody.message.trim().slice(0, 1500);
    const scopedContext = rawBody.context ?? {};
    const history = Array.isArray(rawBody.history) ? rawBody.history.slice(-6) : [];

    const systemInstruction = [
      'You are PocketPilot AI, a helpful personal finance assistant inside the PocketPilot web app.',
      'Rules:',
      '1. Base financial analysis ONLY on the provided scoped summary context. Never invent balances, transactions, or figures.',
      '2. Distinguish recorded facts from estimates; never present financial predictions as guarantees or give unsupported investment advice.',
      '3. Guide users accurately across existing PocketPilot features (Dashboard, Transactions, Budgets, Savings Goals, Analytics, Recurring, Notifications, Settings, PDF Reports) without claiming unbuilt features are live.',
      '4. Never execute changes directly; if a user asks to create a budget, savings goal, or reminder, explain what details would be proposed and ask for explicit confirmation.'
    ].join('\n');

    const contents = [
      ...history
        .filter(
          (item: unknown): item is { role: string; content: string } =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as { role?: unknown }).role === 'string' &&
            typeof (item as { content?: unknown }).content === 'string'
        )
        .map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.content.slice(0, 1500) }]
        })),
      {
        role: 'user',
        parts: [
          {
            text: `Scoped User Financial Context (JSON):\n${JSON.stringify(scopedContext)}\n\nUser Question:\n${message}`
          }
        ]
      }
    ];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12_000);

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      geminiModel
    )}:generateContent`;

    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }]
        },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 700
        }
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!geminiRes.ok) {
      return jsonResponse(
        corsHeaders,
        { error: 'PocketPilot AI is temporarily unavailable. Please try again shortly.' },
        502
      );
    }

    const geminiJson = await geminiRes.json();
    const replyText =
      geminiJson?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: unknown }) => (typeof p?.text === 'string' ? p.text : ''))
        .join('')
        .trim() || '';

    if (!replyText) {
      return jsonResponse(corsHeaders, { error: 'Empty response received from AI provider.' }, 502);
    }

    return jsonResponse(corsHeaders, { reply: replyText }, 200);
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return jsonResponse(
      corsHeaders,
      {
        error: isAbort
          ? 'AI request timed out. Please try again.'
          : 'Unable to complete AI request right now.'
      },
      isAbort ? 504 : 500
    );
  }
});
                  
