// src/useAppState.ts
// PocketPilot Core State, Auth Lifecycle, CRUD & AI Action Handlers

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  advanceRecurringDate,
  AppRoute,
  AuthView,
  Budget,
  formatCurrency,
  generateUUID,
  getTodayISO,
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
  getSupabaseClient,
  isProductionBuild
} from './supabaseService';
import {
  checkLoginThrottle,
  clearAuthFailures,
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
  releaseSingleDeviceSession
} from './sessionAndActivity';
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

export function useAppState() {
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

  return {
    supabaseClient,
    isCloudConnected,
    supabaseModalOpen,
    setSupabaseModalOpen,
    legalModal,
    setLegalModal,
    setConfigVersion,
    currentUser,
    emailVerified,
    setEmailVerified,
    isDemoSession,
    authView,
    setAuthView,
    authLoading,
    authError,
    setAuthError,
    authNotice,
    setAuthNotice,
    linkErrorBanner,
    setLinkErrorBanner,
    showPassword,
    setShowPassword,
    fullName,
    setFullName,
    email,
    setEmail,
    password,
    setPassword,
    acceptedLegal,
    setAcceptedLegal,
    store,
    setStore,
    persistStore,
    activities,
    activitiesLoading,
    loadActivities,
    route,
    setRoute,
    mobileNavOpen,
    setMobileNavOpen,
    toasts,
    pushToast,
    dismissToast,
    conversations,
    activeConversationId,
    aiMessages,
    aiTyping,
    txModalOpen,
    setTxModalOpen,
    txModalType,
    setTxModalType,
    editingTx,
    setEditingTx,
    handleAuthSubmit,
    handleDemoLogin,
    handleLogout,
    handleSaveTransaction,
    handleDeleteTransaction,
    handleSaveBudget,
    handleDeleteBudget,
    handleSaveGoal,
    handleDeleteGoal,
    handleAddContribution,
    handleAddRecurring,
    handleRunRecurringNow,
    handleDeleteRecurring,
    handleUpdatePreferences,
    handleNewAiConversation,
    handleSelectAiConversation,
    handleDeleteAiConversation,
    handleSendAiMessage,
    handleConfirmAiAction,
    handleCancelAiAction
  };
    }
          
