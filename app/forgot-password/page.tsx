'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/app/providers/AuthProvider';

type Step = 'email' | 'code';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { refresh } = useAuth();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [devResetCode, setDevResetCode] = useState('');
  const [resent, setResent] = useState(false);

  const sendCode = async () => {
    if (!email.trim()) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      setDevResetCode(data.devResetCode || '');
      setStep('code');
    } catch {
      setErrorMsg('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resendCode = async () => {
    setResent(false);
    await sendCode();
    setResent(true);
  };

  const submitReset = async () => {
    setErrorMsg('');
    if (password !== confirmPassword) {
      setErrorMsg("Those passwords don't match. Please try again.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: code.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Something went wrong. Please try again.');
        return;
      }
      await refresh();
      router.push('/check');
    } catch {
      setErrorMsg('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto px-6 py-12">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-md space-y-6">
        {step === 'email' ? (
          <>
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-bold">Reset your password</h1>
              <p className="text-lg text-slate-600">Enter the email on your account and we&rsquo;ll send you a code to reset your password.</p>
            </div>

            {errorMsg && <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>}

            <label className="block">
              <span className="text-xl font-bold block mb-1">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendCode()}
                className="w-full p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            <button
              onClick={sendCode}
              disabled={submitting || !email.trim()}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-2xl font-bold py-4 rounded-lg"
            >
              {submitting ? 'Sending…' : 'Send Reset Code'}
            </button>

            <p className="text-center text-xl text-slate-600">
              Remembered it after all?{' '}
              <Link href="/login" className="text-blue-800 font-bold underline">
                Log in
              </Link>
            </p>
          </>
        ) : (
          <>
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-bold">Enter your code</h1>
              <p className="text-lg text-slate-600">
                If {email} has an account, we&rsquo;ve sent a 6-digit code to that inbox. It works for 15 minutes.
              </p>
            </div>

            {errorMsg && <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>}
            {devResetCode && (
              <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
                <p className="text-base font-bold text-yellow-900">
                  Dev mode: no email was actually sent (SMTP isn&rsquo;t configured). Your code is: {devResetCode}
                </p>
              </div>
            )}

            <label className="block">
              <span className="text-xl font-bold block mb-1">6-digit code</span>
              <input
                type="text"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none tracking-widest"
                placeholder="123456"
                autoComplete="one-time-code"
              />
            </label>

            <label className="block">
              <span className="text-xl font-bold block mb-1">New password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
              <span className="text-base text-slate-500 block mt-1">Use at least 8 characters.</span>
            </label>

            <label className="block">
              <span className="text-xl font-bold block mb-1">Confirm new password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitReset()}
                className="w-full p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                placeholder="Type it again"
                autoComplete="new-password"
              />
            </label>

            <button
              onClick={submitReset}
              disabled={submitting || !code.trim() || !password || !confirmPassword}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-2xl font-bold py-4 rounded-lg"
            >
              {submitting ? 'Saving…' : 'Reset Password'}
            </button>

            <p className="text-center text-lg text-slate-600">
              Didn&rsquo;t get a code?{' '}
              <button onClick={resendCode} disabled={submitting} className="text-blue-800 font-bold underline">
                Send it again
              </button>
              {resent && <span className="text-green-700 font-bold"> — sent!</span>}
            </p>
          </>
        )}
      </div>
    </main>
  );
}
