// src/authRecoveryViews.tsx
// Mobile-first Email Verification Screen, Reset Password Screen & Account Activity History Section

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MailCheck,
  MonitorSmartphone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import { AccountActivityItem } from './sessionAndActivity';
import { Badge, BrandLogo, Button, Card, EmptyState } from './uiPrimitives';

export const EmailVerificationScreen: React.FC<{
  email: string;
  linkError?: string;
  onResendEmail: () => Promise<void>;
  onCheckVerification: () => Promise<void>;
  onSignOut: () => Promise<void>;
}> = ({ email, linkError, onResendEmail, onCheckVerification, onSignOut }) => {
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleResend = async () => {
    setResending(true);
    setFeedback(null);
    try {
      await onResendEmail();
      setCooldown(60);
      setFeedback({ type: 'success', text: `Verification email sent to ${email}. Check your inbox and spam folder.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not resend verification email. Please try again.'
      });
    } finally {
      setResending(false);
    }
  };

  const handleConfirm = async () => {
    setChecking(true);
    setFeedback(null);
    try {
      await onCheckVerification();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Your email is not verified yet. Please click the link in your inbox.'
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <BrandLogo />
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Verify Your Email Address</h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            We sent a verification link to <strong className="text-slate-900 dark:text-white">{email}</strong>. Verify your email before accessing financial records.
          </p>
        </div>

        {linkError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{linkError}</span>
          </div>
        )}

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="space-y-3">
          <Button className="w-full" onClick={handleConfirm} loading={checking}>
            <ShieldCheck className="w-4 h-4" />
            I Have Verified My Email
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleResend}
            loading={resending}
            disabled={cooldown > 0}
          >
            <RefreshCw className="w-4 h-4" />
            {cooldown > 0 ? `Resend Available in ${cooldown}s` : 'Resend Verification Email'}
          </Button>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>Wrong email address?</span>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </Card>
    </div>
  );
};

export const PasswordResetScreen: React.FC<{
  linkError?: string;
  onUpdatePassword: (newPassword: string) => Promise<void>;
  onCancelToLogin: () => void;
}> = ({ linkError, onUpdatePassword, onCancelToLogin }) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(linkError || '');
  const [done, setDone] = useState(false);

  const validateStrongPassword = (pwd: string): string | null => {
    if (pwd.length < 8) return 'Password must be at least 8 characters long.';
    if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd) || !/[0-9]/.test(pwd)) {
      return 'Include at least one uppercase letter, one lowercase letter, and one number.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const ruleErr = validateStrongPassword(newPassword);
    if (ruleErr) {
      setError(ruleErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await onUpdatePassword(newPassword);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password. Request a new reset link.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo />
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Set New Password</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a strong password (8+ characters, uppercase, lowercase, and number).
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {done ? (
          <div className="space-y-4 text-center">
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
              Password updated and other device sessions have been signed out.
            </div>
            <Button className="w-full" onClick={onCancelToLogin}>
              Continue to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="text-slate-400 hover:text-slate-600"
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)' }}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Confirm New Password
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <Button type="submit" className="w-full" loading={saving}>
              Update Password
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={onCancelToLogin}>
              Back to Sign In
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
};

export const AccountActivitySection: React.FC<{
  activities: AccountActivityItem[];
  loading: boolean;
  onRefresh: () => void;
}> = ({ activities, loading, onRefresh }) => {
  const badgeForType = (type: AccountActivityItem['eventType']) => {
    switch (type) {
      case 'session_revoked':
      case 'login_failed':
        return <Badge tone="rose">{type.replace(/_/g, ' ')}</Badge>;
      case 'new_device_login':
      case 'password_recovery_requested':
        return <Badge tone="amber">{type.replace(/_/g, ' ')}</Badge>;
      case 'email_verified':
      case 'password_changed':
      case 'login_success':
        return <Badge tone="emerald">{type.replace(/_/g, ' ')}</Badge>;
      default:
        return <Badge tone="slate">{type.replace(/_/g, ' ')}</Badge>;
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-600" />
            Account Activity & Security Log
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable audit trail of sign-ins, password changes, verifications, and device revocations.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={onRefresh} loading={loading}>
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </div>

      {activities.length === 0 ? (
        <EmptyState
          icon={<Clock className="w-5 h-5" />}
          title="No recorded security events yet"
          description="Sign-ins, password resets, and device session events appear here automatically."
        />
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
          {activities.map((item) => (
            <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {badgeForType(item.eventType)}
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">{item.description}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <MonitorSmartphone className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.deviceInfo}</span>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                {new Date(item.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
            
