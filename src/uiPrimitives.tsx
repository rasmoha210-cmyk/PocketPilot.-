// src/uiPrimitives.tsx
// PocketPilot Shared UI Primitives, Modals & Toasts (Part 1)

import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Shield, Wallet } from 'lucide-react';
import { ToastMessage } from './typesAndData';
import { clearSavedSupabaseConfig, getSavedSupabaseConfig, saveSupabaseConfig } from './supabaseService';

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="flex items-center gap-2.5 select-none">
    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
      <Wallet className="w-4 h-4" />
    </div>
    {!compact && (
      <div className="leading-tight">
        <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">PocketPilot</span>
      </div>
    )}
  </div>
);

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs ${
      onClick ? 'cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors' : ''
    } ${className}`}
  >
    {children}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'emerald' | 'rose' | 'amber' | 'sky' | 'slate';
}> = ({ children, tone = 'slate' }) => {
  const tones: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200/70 dark:border-rose-800',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/70 dark:border-amber-800',
    sky: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200/70 dark:border-sky-800',
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200/70 dark:border-slate-700'
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${tones[tone]}`}>
      {children}
    </span>
  );
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'outline' | 'ghost' | 'danger';
    size?: 'sm' | 'md';
    loading?: boolean;
  }
> = ({ children, variant = 'primary', size = 'md', loading = false, className = '', disabled, ...rest }) => {
  const sizes = size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-4 py-2.5 text-sm rounded-xl';
  const variants: Record<string, string> = {
    primary: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs disabled:opacity-60',
    outline:
      'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60',
    ghost: 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-60'
  };
  return (
    <button
      type={rest.type || 'button'}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 font-semibold transition-colors ${sizes} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading ? 'Working...' : children}
    </button>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="py-10 px-4 text-center flex flex-col items-center justify-center space-y-3">
    <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
      {icon}
    </div>
    <div className="space-y-1 max-w-sm">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
    </div>
    {actionLabel && onAction && (
      <Button size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-2xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
  // PocketPilot Shared UI Primitives, Modals & Toasts (Part 2)

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-sky-500 shrink-0" />
          );
        return (
          <div
            key={t.id}
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg text-xs text-slate-800 dark:text-slate-100"
          >
            <div className="flex items-center gap-2.5">
              {icon}
              <span>{t.text}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const SupabaseConnectModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onConnected: () => void;
}> = ({ open, onClose, onConnected }) => {
  const existing = getSavedSupabaseConfig();
  const [url, setUrl] = useState(existing?.url || '');
  const [anonKey, setAnonKey] = useState(existing?.anonKey || '');
  const [error, setError] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!url.trim().startsWith('https://') || anonKey.trim().length < 20) {
      setError('Enter a valid https:// Supabase Project URL and anon key.');
      return;
    }
    saveSupabaseConfig(url.trim(), anonKey.trim());
    onConnected();
    onClose();
  };

  const handleDisconnect = () => {
    clearSavedSupabaseConfig();
    setUrl('');
    setAnonKey('');
    onConnected();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Connect Supabase Backend">
      <form onSubmit={handleSave} className="space-y-4">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          In production on Vercel, set <code className="text-emerald-600">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-emerald-600">VITE_SUPABASE_ANON_KEY</code> in Environment Variables. For local testing, you can also enter them here.
        </p>
        {error && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Supabase Project URL</label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://xxxx.supabase.co"
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Supabase Anon Key</label>
          <input
            type="password"
            value={anonKey}
            onChange={(e) => setAnonKey(e.target.value)}
            placeholder="eyJ..."
            className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>
        <div className="flex items-center justify-between pt-2">
          {existing ? (
            <Button type="button" variant="ghost" size="sm" onClick={handleDisconnect}>
              Clear Local Config
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Connection
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export const LegalComplianceModal: React.FC<{
  open: boolean;
  initialTab: 'privacy' | 'terms';
  onClose: () => void;
}> = ({ open, initialTab, onClose }) => {
  const [tab, setTab] = useState<'privacy' | 'terms'>(initialTab);

  return (
    <Modal open={open} onClose={onClose} title="Privacy & Terms">
      <div className="flex gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {(['privacy', 'terms'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize ${
              tab === t ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
          </button>
        ))}
      </div>

      {tab === 'privacy' ? (
        <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-emerald-600" />
            Data Ownership & Access Control
          </p>
          <p>
            PocketPilot stores your financial records under your account. When connected to Supabase, Row Level Security policies scope queries to your authenticated user ID, and AI requests use server-side secrets rather than exposing API keys in browser code.
          </p>
          <p>You can export your personal data anytime from Settings.</p>
        </div>
      ) : (
        <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p className="font-semibold text-slate-900 dark:text-white">Personal Finance Tracking & Informational AI</p>
          <p>
            PocketPilot helps you track income, expenses, budgets, savings goals, recurring items, and reports. Summaries and AI insights are informational based on the entries you record and do not constitute regulated financial, tax, or investment advice.
          </p>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <Button size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
};
