'use client';

import { useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/app/providers/AuthProvider';

export default function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const { refresh } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [expired, setExpired] = useState(false);

  const handleSubmit = async () => {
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
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error && data.error.includes('invalid or has expired')) {
          setExpired(true);
        } else {
          setErrorMsg(data.error || 'Something went wrong. Please try again.');
        }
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

  if (expired) {
    return (
      <main className="max-w-xl mx-auto px-6 py-12">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-md text-center space-y-4">
          <h1 className="text-3xl font-bold">This link has expired</h1>
          <p className="text-xl text-slate-700">
            Reset links only work for an hour, and this one&rsquo;s no longer valid. No trouble — you can request a new one.
          </p>
          <Link href="/forgot-password" className="inline-block bg-blue-700 hover:bg-blue-800 text-white text-xl font-bold px-8 py-4 rounded-lg">
            Request a New Link
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-xl mx-auto px-6 py-12">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-md space-y-6">
        <h1 className="text-4xl font-bold text-center">Choose a new password</h1>

        {errorMsg && <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>}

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
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            className="w-full p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
            placeholder="Type it again"
            autoComplete="new-password"
          />
        </label>

        <button
          onClick={handleSubmit}
          disabled={submitting || !password || !confirmPassword}
          className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-2xl font-bold py-4 rounded-lg"
        >
          {submitting ? 'Saving…' : 'Save New Password'}
        </button>
      </div>
    </main>
  );
}
