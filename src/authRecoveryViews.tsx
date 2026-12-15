// src/authRecoveryViews.tsx
// Password recovery screen, email verification gate, and account activity audit component

import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, LogOut, MailCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { BrandLogo, Button, Card } from './uiPrimitives';
import { formatDisplayDate } from './typesAndData';

export interface AccountActivityItem {
  id: string;
  eventType: string;
  description: string;
  createdAt: string;
}

export const PasswordResetScreen: React.FC<{
  linkError?: string;
  onUpdatePassword: (newPassword: string) => Promise<void>;
  onCancelToLogin: () => void;
}> = ({ linkError, onUpdatePassword, onCancelToLogin }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await onUpdatePassword(password);
      setCompleted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-5">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo />
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-base font-bold text-slate-900 dark:text-white">Reset Your Password</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a strong password of at least 8 characters to secure your PocketPilot account.
          </p>
        </div>

        {linkError && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            {linkError}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {completed ? (
          <div className="space-y-4 text-center">
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Your password has been updated. Sign in with your new password.</span>
            </div>
            <Button className="w-full" onClick={onCancelToLogin}>
              Return to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                New Password
              </label>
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
                  aria-label="Toggle password visibility"
                  className="text-slate-400 hover:text-slate-600"
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)' }}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Confirm New Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <Button type="submit" className="w-full" loading={loading}>
              Update Password
            </Button>

            <button
              type="button"
              onClick={onCancelToLogin}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Back to Sign In
            </button>
          </form>
        )}
      </Card>
    </div>
  );
};

export const EmailVerificationScreen: React.FC<{
  email: string;
  linkError?: string;
  onResendEmail: () => Promise<void>;
  onCheckVerification: () => Promise<void>;
  onSignOut: () => void;
}> = ({ email, linkError, onResendEmail, onCheckVerification, onSignOut }) => {
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleResend = async () => {
    setResending(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      await onResendEmail();
      setStatusMsg(`Verification link sent to ${email}. Check your inbox and spam folder.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyCheck = async () => {
    setChecking(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      await onCheckVerification();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Email not verified yet.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-5 text-center">
        <div className="flex flex-col items-center space-y-2">
          <BrandLogo />
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
            <MailCheck className="w-5 h-5" />
          </div>
          <h1 className="text-base font-bold text-slate-900 dark:text-white">Verify Your Email</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            We sent a verification link to <strong className="text-slate-800 dark:text-slate-200">{email}</strong>. Verify your email address to access your workspace.
          </p>
        </div>

        {linkError && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            {linkError}
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
            {statusMsg}
          </div>
        )}

        <div className="space-y-2.5">
          <Button className="w-full" onClick={handleVerifyCheck} loading={checking}>
            I Have Verified My Email
          </Button>
          <Button variant="outline" className="w-full" onClick={handleResend} loading={resending}>
            Resend Verification Link
          </Button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full pt-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </Card>
    </div>
  );
};

export const AccountActivitySection: React.FC<{
  activities: AccountActivityItem[];
  loading: boolean;
  onRefresh: () => void;
}> = ({ activities, loading, onRefresh }) => (
  <Card className="p-5 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-emerald-600" />
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Account Security Activity</h2>
      </div>
      <Button size="sm" variant="ghost" onClick={onRefresh} loading={loading}>
        <RefreshCw className="w-3.5 h-3.5" />
        Refresh
      </Button>
    </div>

    {activities.length === 0 ? (
      <p className="text-xs text-slate-500 py-2">
        {loading ? 'Loading security activity...' : 'No recent account security events recorded.'}
      </p>
    ) : (
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {activities.slice(0, 8).map((act) => (
          <div key={act.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">{act.description}</p>
              <span className="text-[11px] text-slate-400">{act.eventType}</span>
            </div>
            <span className="text-[11px] text-slate-400 shrink-0">
              {formatDisplayDate(act.createdAt.split('T')[0])}
            </span>
          </div>
        ))}
      </div>
    )}
  </Card>
);
        
