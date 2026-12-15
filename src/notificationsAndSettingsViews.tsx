// src/notificationsAndSettingsViews.tsx
// PocketPilot Notifications & Settings Views

import React from 'react';
import { Bell, CheckCheck, Database, Download, Moon, RefreshCw, ShieldCheck, Sun, User } from 'lucide-react';
import {
  AppNotification,
  CURRENCIES,
  CurrencyCode,
  formatDisplayDate,
  UserAccount,
  UserFinancialStore
} from './typesAndData';
import { getSavedSupabaseConfig, isProductionBuild } from './supabaseService';
import { exportFullPersonalDataJSON } from './securityGuard';
import { AccountActivityItem } from './sessionAndActivity';
import { AccountActivitySection } from './authRecoveryViews';
import { Badge, Button, Card, EmptyState } from './uiPrimitives';

export const NotificationsView: React.FC<{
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

export const SettingsView: React.FC<{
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
  
