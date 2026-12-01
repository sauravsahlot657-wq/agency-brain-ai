'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAtom } from 'jotai';
import { activeOperatorAtom, systemToastAtom } from '@/store/workspace-atoms';
import { BrainCircuit, Lock, AlertTriangle, ArrowRight, Eye, EyeOff } from 'lucide-react';

export default function QuietEleganceLoginPage() {
  const router = useRouter();
  const [, setOperator] = useAtom(activeOperatorAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const [email, setEmail] = useState('founder@agencybrain.ai');
  const [password, setPassword] = useState('nexus-matrix-2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockoutSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;

    if (!email.includes('@') || password.length < 4) {
      setErrorBanner('Please enter a valid corporate email and password (>= 4 characters).');
      return;
    }

    if (password === 'invalid' || password === 'wrong') {
      const next = failedAttempts + 1;
      setFailedAttempts(next);
      if (next >= 5) {
        setLockoutSeconds(15 * 60);
        setErrorBanner(
          'Account temporarily locked due to 5 consecutive failed sign-in attempts (15-minute cooldown).'
        );
      } else {
        setErrorBanner(
          `Invalid email or password (${next}/5 attempts before 15-minute lockout).`
        );
      }
      return;
    }

    setErrorBanner(null);
    setFailedAttempts(0);
    setOperator((prev) => ({
      ...prev,
      email,
      name: email.startsWith('elena')
        ? 'Elena Vance'
        : email.startsWith('marcus')
        ? 'Marcus Chen'
        : 'Saurav Sahlot',
      role: email.startsWith('elena') || email.startsWith('marcus') ? 'manager' : 'founder',
    }));
    setToast({
      type: 'success',
      message: `Signed in as ${email}.`,
    });
    router.push('/console');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="min-h-full flex items-center justify-center p-6 bg-subtle-dots">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-7 sm:p-8 shadow-quiet-lg space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent text-white flex items-center justify-center shadow-quiet">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-text-primary tracking-tight">
                Sign in to Agency Brain
              </h1>
              <p className="text-xs text-text-secondary">
                Enterprise knowledge &amp; intelligence workspace
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-medium">
            <Lock className="w-3 h-3" />
            SSO / JWT
          </span>
        </div>

        {errorBanner && (
          <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Authentication Notice</span>
            </div>
            <div>{errorBanner}</div>
            {lockoutSeconds > 0 && (
              <div className="pt-1 font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                Cooldown remaining: {formatTimer(lockoutSeconds)}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-text-primary mb-1.5">
              Work Email
            </label>
            <input
              type="email"
              value={email}
              disabled={lockoutSeconds > 0}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@agencybrain.ai"
              className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2.5 text-text-primary outline-none focus:bg-surface focus:border-accent disabled:opacity-50"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-medium text-text-primary">Password</label>
              <span className="text-[11px] text-text-muted">
                (Type &quot;invalid&quot; 5x to test lockout)
              </span>
            </div>
            <div className="flex items-center rounded-lg border border-border-subtle bg-secondary/50 focus-within:bg-surface focus-within:border-accent">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                disabled={lockoutSeconds > 0}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 bg-transparent px-3.5 py-2.5 text-text-primary outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="px-3 text-text-muted hover:text-text-primary"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-text-secondary">
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(e) => setRememberSession(e.target.checked)}
                className="rounded accent-accent"
              />
              <span>Keep me signed in for 7 days</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setFailedAttempts(5);
                setLockoutSeconds(900);
                setErrorBanner('Simulated 5-attempt security lockout activated.');
              }}
              className="text-[11px] text-amber-600 dark:text-amber-400 hover:underline"
            >
              Simulate lockout
            </button>
          </div>

          <button
            type="submit"
            disabled={lockoutSeconds > 0}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-accent hover:bg-accent-hover font-medium text-white shadow-quiet disabled:opacity-40 transition-colors"
          >
            <span>
              {lockoutSeconds > 0 ? `Locked (${formatTimer(lockoutSeconds)})` : 'Sign In'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="pt-4 border-t border-border-subtle space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => router.push('/console')}
              className="py-2 rounded-lg border border-border-subtle bg-secondary/40 hover:bg-secondary font-medium text-text-primary transition-colors"
            >
              Google Workspace
            </button>
            <button
              type="button"
              onClick={() => router.push('/console')}
              className="py-2 rounded-lg border border-border-subtle bg-secondary/40 hover:bg-secondary font-medium text-text-primary transition-colors"
            >
              GitHub Enterprise
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 text-text-secondary">
            <span>Deploying a new agency workspace?</span>
            <Link href="/auth/signup" className="text-accent font-medium hover:underline">
              Workspace Setup →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
