// src/App.tsx
// PocketPilot Top-Level Application Shell

import React, { useMemo } from 'react';
import {
  Bell,
  Cloud,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Plus,
  Repeat,
  Sun,
  Target,
  TrendingUp,
  User,
  Wallet,
  X
} from 'lucide-react';
import { AppRoute, createDemoWorkspaceData } from './typesAndData';
import { isProductionBuild } from './supabaseService';
import { FloatingAiAssistant } from './floatingAiPanel';
import {
  BrandLogo,
  Button,
  LegalComplianceModal,
  SupabaseConnectModal,
  ToastContainer
} from './uiPrimitives';
import { BudgetsView, DashboardView, SavingsView, TransactionsView } from './dashboardViews';
import { AnalyticsView, RecurringView } from './analyticsAndRecurringViews';
import { NotificationsView, SettingsView } from './notificationsAndSettingsViews';
import { useAppState } from './useAppState';
import { AuthGate } from './AuthGate';

export function App() {
  const app = useAppState();
  const { store } = app;

  const unreadCount = useMemo(
    () => store.notifications.filter((n) => !n.read).length,
    [store.notifications]
  );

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

  const needsAuthGate =
    !app.currentUser ||
    app.authView === 'reset' ||
    (!app.isDemoSession && app.isCloudConnected && !app.emailVerified);

  if (needsAuthGate) {
    return <AuthGate {...app} />;
  }

  const activeUser = app.currentUser!;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {!app.isCloudConnected && !isProductionBuild() && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Preview Mode:</strong> Changes are stored locally in your browser until you connect Supabase.
          </span>
          <button
            type="button"
            onClick={() => app.setSupabaseModalOpen(true)}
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
                const active = app.route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => app.setRoute(item.id)}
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
              {app.isCloudConnected && !app.isDemoSession ? (
                <>
                  <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">Single-Device Session Active</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="truncate">{app.isDemoSession ? 'Demo Workspace' : 'Local Storage'}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={app.handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {app.mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/50" onClick={() => app.setMobileNavOpen(false)} />
            <div className="relative w-72 max-w-[82vw] bg-white dark:bg-slate-900 h-full p-4 flex flex-col justify-between z-10">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <BrandLogo />
                  <button
                    type="button"
                    onClick={() => app.setMobileNavOpen(false)}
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
                        app.setRoute(item.id);
                        app.setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                        app.route === item.id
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
              <Button variant="outline" size="sm" onClick={app.handleLogout} className="w-full">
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
                onClick={() => app.setMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="lg:hidden">
                <BrandLogo compact />
              </div>
              <span className="hidden lg:inline-block text-sm font-semibold capitalize text-slate-700 dark:text-slate-200">
                {app.route === 'savings' ? 'Savings Goals' : app.route}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  app.setEditingTx(null);
                  app.setTxModalType('expense');
                  app.setTxModalOpen(true);
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Transaction</span>
                <span className="sm:hidden">Add</span>
              </Button>

              <button
                type="button"
                onClick={() => app.setRoute('notifications')}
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
                onClick={() =>
                  app.handleUpdatePreferences({ theme: store.preferences.theme === 'dark' ? 'light' : 'dark' })
                }
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
              >
                {store.preferences.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            {app.route === 'dashboard' && (
              <DashboardView
                transactions={store.transactions}
                budgets={store.budgets}
                savingsGoals={store.savingsGoals}
                currency={store.preferences.currency}
                isDemo={app.isDemoSession}
                onNavigate={app.setRoute}
                onOpenQuickAdd={(type) => {
                  app.setEditingTx(null);
                  app.setTxModalType(type);
                  app.setTxModalOpen(true);
                }}
              />
            )}

            {app.route === 'transactions' && (
              <TransactionsView
                transactions={store.transactions}
                currency={store.preferences.currency}
                modalOpen={app.txModalOpen}
                initialType={app.txModalType}
                editingTx={app.editingTx}
                onOpenAdd={(type = 'expense') => {
                  app.setEditingTx(null);
                  app.setTxModalType(type);
                  app.setTxModalOpen(true);
                }}
                onOpenEdit={(tx) => {
                  app.setEditingTx(tx);
                  app.setTxModalType(tx.type);
                  app.setTxModalOpen(true);
                }}
                onCloseModal={() => {
                  app.setTxModalOpen(false);
                  app.setEditingTx(null);
                }}
                onSaveTx={app.handleSaveTransaction}
                onDeleteTx={app.handleDeleteTransaction}
              />
            )}

            {app.route === 'budgets' && (
              <BudgetsView
                budgets={store.budgets}
                transactions={store.transactions}
                currency={store.preferences.currency}
                onSaveBudget={app.handleSaveBudget}
                onDeleteBudget={app.handleDeleteBudget}
              />
            )}

            {app.route === 'savings' && (
              <SavingsView
                goals={store.savingsGoals}
                currency={store.preferences.currency}
                onSaveGoal={app.handleSaveGoal}
                onDeleteGoal={app.handleDeleteGoal}
                onAddContribution={app.handleAddContribution}
              />
            )}

            {app.route === 'analytics' && (
              <AnalyticsView
                transactions={store.transactions}
                currency={store.preferences.currency}
                userName={activeUser.fullName}
                store={store}
                onReportExported={(fileName) => app.pushToast(`Downloaded ${fileName}`, 'success')}
              />
            )}

            {app.route === 'recurring' && (
              <RecurringView
                items={store.recurring}
                currency={store.preferences.currency}
                onAddRecurring={app.handleAddRecurring}
                onRunNow={app.handleRunRecurringNow}
                onDeleteRecurring={app.handleDeleteRecurring}
              />
            )}

            {app.route === 'notifications' && (
              <NotificationsView
                notifications={store.notifications}
                onMarkAllRead={() =>
                  app.persistStore({
                    ...store,
                    notifications: store.notifications.map((n) => ({ ...n, read: true }))
                  })
                }
                onMarkRead={(id) =>
                  app.persistStore({
                    ...store,
                    notifications: store.notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
                  })
                }
              />
            )}

            {app.route === 'settings' && (
              <SettingsView
                user={activeUser}
                store={store}
                isDemo={app.isDemoSession}
                activities={app.activities}
                activitiesLoading={app.activitiesLoading}
                onRefreshActivities={() => void app.loadActivities()}
                onUpdatePreferences={app.handleUpdatePreferences}
                onResetDemoData={() => {
                  app.setStore(createDemoWorkspaceData());
                  app.pushToast('Demo data restored.', 'success');
                }}
                onOpenSupabaseModal={() => app.setSupabaseModalOpen(true)}
                onOpenLegalModal={(tab) => app.setLegalModal({ open: true, tab })}
              />
            )}
          </main>
        </div>
      </div>

      {app.route !== 'transactions' && (
        <TransactionsView
          transactions={store.transactions}
          currency={store.preferences.currency}
          modalOpen={app.txModalOpen}
          initialType={app.txModalType}
          editingTx={app.editingTx}
          onOpenAdd={(type = 'expense') => {
            app.setEditingTx(null);
            app.setTxModalType(type);
            app.setTxModalOpen(true);
          }}
          onOpenEdit={(tx) => {
            app.setEditingTx(tx);
            app.setTxModalType(tx.type);
            app.setTxModalOpen(true);
          }}
          onCloseModal={() => {
            app.setTxModalOpen(false);
            app.setEditingTx(null);
          }}
          onSaveTx={app.handleSaveTransaction}
          onDeleteTx={app.handleDeleteTransaction}
        />
      )}

      <FloatingAiAssistant
        conversations={app.conversations}
        activeConversationId={app.activeConversationId}
        messages={app.aiMessages}
        typing={app.aiTyping}
        onSelectConversation={(id) => void app.handleSelectAiConversation(id)}
        onNewConversation={() => void app.handleNewAiConversation()}
        onDeleteConversation={(id) => void app.handleDeleteAiConversation(id)}
        onSendMessage={app.handleSendAiMessage}
        onConfirmAction={app.handleConfirmAiAction}
        onCancelAction={app.handleCancelAiAction}
      />

      <SupabaseConnectModal
        open={app.supabaseModalOpen}
        onClose={() => app.setSupabaseModalOpen(false)}
        onConnected={() => app.setConfigVersion((v) => v + 1)}
      />

      <LegalComplianceModal
        open={app.legalModal.open}
        initialTab={app.legalModal.tab}
        onClose={() => app.setLegalModal((prev) => ({ ...prev, open: false }))}
      />

      <ToastContainer toasts={app.toasts} onDismiss={app.dismissToast} />
    </div>
  );
}

export default App;
                    
