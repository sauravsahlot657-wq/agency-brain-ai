'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAtom } from 'jotai';
import { activeOperatorAtom, systemToastAtom } from '@/store/workspace-atoms';

export default function IndustrialLoginPage() {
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
      setErrorBanner('ZOD_SCHEMA_VIOLATION :: Valid corporate email and >= 4 char token required.');
      return;
    }

    if (password === 'invalid' || password === 'wrong') {
      const next = failedAttempts + 1;
      setFailedAttempts(next);
      if (next >= 5) {
        setLockoutSeconds(15 * 60);
        setErrorBanner(
          'SECURITY_LOCKOUT_ENGAGED :: 5 consecutive failed attempts. 15-minute cooldown initiated.'
        );
      } else {
        setErrorBanner(
          `AUTH_REJECTED :: Invalid credential signature (${next}/5 attempts before 15m lockout).`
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
        : 'Alex Mercer',
      role: email.startsWith('elena') || email.startsWith('marcus') ? 'manager' : 'founder',
    }));
    setToast({
      type: 'success',
      message: `Authenticated session token issued for ${email}.`,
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
    <div className="min-h-full flex items-center justify-center p-6 bg-matrix-grid font-mono">
      <div className="w-full max-w-md border border-slate-300 bg-slate-900 p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        {/* Top Matrix Header */}
        <div className="flex items-center justify-between pb-3 mb-5 border-b border-slate-800">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
              // SECTION 3.A :: INDUSTRIAL AUTH PORTAL
            </div>
            <h1 className="text-lg font-extrabold text-white tracking-tight mt-0.5">
              AGENCY_BRAIN // GATEWAY
            </h1>
          </div>
          <span className="px-2 py-1 text-[10px] font-bold bg-emerald-950 border border-emerald-500 text-emerald-400">
            TLS_1.3 // JWT
          </span>
        </div>

        {/* Validation / Lockout Alert Block */}
        {errorBanner && (
          <div className="mb-4 p-3 border border-rose-500 bg-rose-950/70 text-xs text-rose-200 space-y-1">
            <div className="font-bold text-rose-400">[!] AUTHENTICATION ALERT</div>
            <div>{errorBanner}</div>
            {lockoutSeconds > 0 && (
              <div className="pt-1 font-extrabold text-sm text-amber-300">
                COOLDOWN TIMER: [{formatTimer(lockoutSeconds)}]
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              OPERATOR EMAIL IDENTIFIER
            </label>
            <input
              type="email"
              value={email}
              disabled={lockoutSeconds > 0}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@agencybrain.ai"
              className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500 disabled:opacity-50"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold uppercase text-slate-300">
                CRYPTOGRAPHIC PASSKEY
              </label>
              <span className="text-[10px] text-slate-500">
                (Tip: type &quot;invalid&quot; 5x to test lockout)
              </span>
            </div>
            <div className="flex border border-slate-700 bg-slate-950 focus-within:border-indigo-500">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                disabled={lockoutSeconds > 0}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 bg-transparent px-3 py-2 text-xs text-white outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="px-2.5 text-[10px] font-bold border-l border-slate-800 text-indigo-400 hover:text-white"
              >
                [{showPassword ? 'HIDE' : 'SHOW'}]
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(e) => setRememberSession(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>PERSIST_REFRESH_TOKEN (7D)</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setFailedAttempts(5);
                setLockoutSeconds(900);
                setErrorBanner('SIMULATED_LOCKOUT :: 5 consecutive failed attempts.');
              }}
              className="text-[10px] text-amber-400 underline hover:text-amber-300"
            >
              [Test 5-Fail Lockout]
            </button>
          </div>

          <button
            type="submit"
            disabled={lockoutSeconds > 0}
            className="w-full py-2.5 bg-indigo-600 border border-indigo-400 text-xs font-extrabold uppercase tracking-wider text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-indigo-500 disabled:opacity-40"
          >
            {lockoutSeconds > 0
              ? `LOCKED [${formatTimer(lockoutSeconds)}]`
              : 'INITIALIZE AUTHENTICATED SESSION ->'}
          </button>
        </form>

        {/* SSO & Founder Wizard Footer */}
        <div className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => router.push('/console')}
              className="py-1.5 border border-slate-700 bg-slate-950 text-[11px] text-slate-300 hover:border-indigo-500"
            >
              [SSO // GOOGLE_WORKSPACE]
            </button>
            <button
              type="button"
              onClick={() => router.push('/console')}
              className="py-1.5 border border-slate-700 bg-slate-950 text-[11px] text-slate-300 hover:border-indigo-500"
            >
              [SSO // GITHUB_ENTERPRISE]
            </button>
          </div>
          <div className="flex items-center justify-between pt-2 text-[11px] text-slate-400">
            <span>New Agency Workspace?</span>
            <Link href="/auth/signup" className="text-emerald-400 font-bold underline">
              [LAUNCH FOUNDER WIZARD -&gt;]
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
