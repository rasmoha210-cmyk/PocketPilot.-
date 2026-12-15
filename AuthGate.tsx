// src/AuthGate.tsx
// PocketPilot Auth, Verification & Password Recovery Gate

import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AuthView, ToastMessage, UserAccount, UserFinancialStore } from './typesAndData';
import { fetchCloudUserStore, isProductionBuild } from './supabaseService';
import { toSafeUserError } from './securityGuard';
import { claimSingleDeviceSession, recordAccountActivity } from './sessionAndActivity';
import { EmailVerificationScreen, PasswordResetScreen } from './authRecoveryViews';
import {
  BrandLogo,
  Button,
  Card,
  LegalComplianceModal,
  SupabaseConnectModal,
  ToastContainer
} from './uiPrimitives';

interface AuthGateProps {
  supabaseClient: ReturnType<typeof import('./supabaseService').getSupabaseClient>;
  isCloudConnected: boolean;
  currentUser: UserAccount | null;
  emailVerified: boolean;
  setEmailVerified: React.Dispatch<React.SetStateAction<boolean>>;
  isDemoSession: boolean;
  authView: AuthView;
  setAuthView: React.Dispatch<React.SetStateAction<AuthView>>;
  authLoading: boolean;
  authError: string;
  setAuthError: React.Dispatch<React.SetStateAction<string>>;
  authNotice: string;
  setAuthNotice: React.Dispatch<React.SetStateAction<string>>;
  linkErrorBanner: string;
  setLinkErrorBanner: React.Dispatch<React.SetStateAction<string>>;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
  fullName: string;
  setFullName: React.Dispatch<React.SetStateAction<string>>;
  email: string;
  setEmail: React.Dispatch<React.SetStateAction<string>>;
  password: string;
  setPassword: React.Dispatch<React.SetStateAction<string>>;
  acceptedLegal: boolean;
  setAcceptedLegal: React.Dispatch<React.SetStateAction<boolean>>;
  supabaseModalOpen: boolean;
  setSupabaseModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  legalModal: { open: boolean; tab: 'privacy' | 'terms' };
  setLegalModal: React.Dispatch<React.SetStateAction<{ open: boolean; tab: 'privacy' | 'terms' }>>;
  setConfigVersion: React.Dispatch<React.SetStateAction<number>>;
  setStore: React.Dispatch<React.SetStateAction<UserFinancialStore>>;
  toasts: ToastMessage[];
  pushToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  handleAuthSubmit: (e: React.FormEvent) => Promise<void>;
  handleDemoLogin: () => void;
  handleLogout: () => Promise<void>;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  supabaseClient,
  isCloudConnected,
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
  supabaseModalOpen,
  setSupabaseModalOpen,
  legalModal,
  setLegalModal,
  setConfigVersion,
  setStore,
  toasts,
  pushToast,
  dismissToast,
  handleAuthSubmit,
  handleDemoLogin,
  handleLogout
}) => {
  if (authView === 'reset') {
    return (
      <>
        <PasswordResetScreen
          linkError={linkErrorBanner}
          onUpdatePassword={async (newPassword) => {
            if (!supabaseClient) throw new Error('Backend connection unavailable.');
            const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
            if (error) throw new Error(toSafeUserError(error, 'Recovery link expired or invalid. Request a new one.'));
            await recordAccountActivity(supabaseClient, 'password_changed', 'Account password was reset via recovery link.');
            try {
              await supabaseClient.auth.signOut({ scope: 'others' });
            } catch {
              // Ignore if unsupported
            }
          }}
          onCancelToLogin={() => {
            setLinkErrorBanner('');
            setAuthView('login');
            window.history.replaceState({}, document.title, window.location.pathname);
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (currentUser && !isDemoSession && isCloudConnected && !emailVerified) {
    return (
      <>
        <EmailVerificationScreen
          email={currentUser.email}
          linkError={linkErrorBanner}
          onResendEmail={async () => {
            if (!supabaseClient) return;
            const { error } = await supabaseClient.auth.resend({
              type: 'signup',
              email: currentUser.email,
              options: { emailRedirectTo: window.location.origin }
            });
            if (error) throw new Error(toSafeUserError(error));
          }}
          onCheckVerification={async () => {
            if (!supabaseClient) return;
            await supabaseClient.auth.refreshSession();
            const { data } = await supabaseClient.auth.getUser();
            if (data.user?.email_confirmed_at) {
              setEmailVerified(true);
              await claimSingleDeviceSession(supabaseClient);
              await recordAccountActivity(supabaseClient, 'email_verified', 'Email address verified.');
              setStore(await fetchCloudUserStore(supabaseClient, data.user.id));
              pushToast('Email verified! Welcome to PocketPilot.', 'success');
            } else {
              throw new Error('Your email is still unverified. Click the verification link in your inbox first.');
            }
          }}
          onSignOut={handleLogout}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between">
      {!isCloudConnected && !isProductionBuild() && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Preview Mode:</strong> Supabase is not connected yet. Sign in locally or explore the interactive demo.
          </span>
          <button
            type="button"
            onClick={() => setSupabaseModalOpen(true)}
            className="font-semibold underline hover:text-amber-700"
          >
            Connect Backend
          </button>
        </div>
      )}

      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-6 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <BrandLogo />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {authView === 'login'
                ? 'Sign in to manage your cashflow, budgets, and savings.'
                : authView === 'signup'
                ? 'Create your PocketPilot account in seconds.'
                : 'Enter your registered email to receive a password reset link.'}
            </p>
          </div>

          {linkErrorBanner && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
              {linkErrorBanner}
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}
          {authNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
              {authNotice}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authView === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Kamau"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            {authView !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Password</label>
                  {authView === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthView('forgot');
                        setAuthError('');
                        setAuthNotice('');
                      }}
                      className="text-[11px] font-medium text-emerald-600 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-slate-400 hover:text-slate-600"
                    style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)' }}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {authView === 'signup' && (
              <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedLegal}
                  onChange={(e) => setAcceptedLegal(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 rounded"
                />
                <span>
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal({ open: true, tab: 'privacy' })}
                    className="text-emerald-600 underline font-medium"
                  >
                    Privacy Policy
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal({ open: true, tab: 'terms' })}
                    className="text-emerald-600 underline font-medium"
                  >
                    Terms of Service
                  </button>
                  .
                </span>
              </label>
            )}

            <Button type="submit" className="w-full" loading={authLoading}>
              {authView === 'login' ? 'Sign In' : authView === 'signup' ? 'Create Account' : 'Send Reset Link'}
            </Button>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-center">
            <Button type="button" variant="outline" className="w-full" onClick={handleDemoLogin}>
              Launch Demo (Sample KES Data)
            </Button>

            <div className="text-xs text-slate-500">
              {authView === 'login' ? (
                <>
                  New to PocketPilot?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthView('signup');
                      setAuthError('');
                      setAuthNotice('');
                    }}
                    className="font-semibold text-emerald-600 hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthView('login');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className="font-semibold text-emerald-600 hover:underline"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          </div>
        </Card>
      </div>

      <footer className="py-4 px-6 text-center text-[11px] text-slate-400 flex flex-wrap items-center justify-center gap-4">
        <span>PocketPilot Personal Finance</span>
        <button type="button" onClick={() => setLegalModal({ open: true, tab: 'privacy' })} className="hover:underline">
          Privacy Policy
        </button>
        <button type="button" onClick={() => setLegalModal({ open: true, tab: 'terms' })} className="hover:underline">
          Terms of Service
        </button>
      </footer>

      <SupabaseConnectModal
        open={supabaseModalOpen}
        onClose={() => setSupabaseModalOpen(false)}
        onConnected={() => setConfigVersion((v) => v + 1)}
      />
      <LegalComplianceModal
        open={legalModal.open}
        initialTab={legalModal.tab}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
                  
