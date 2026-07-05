'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');

  const handleSubmit = async () => {
    if (!email.trim()) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) throw new Error('Something went wrong. Please try again.');
      const data = await res.json();
      setDevResetUrl(data.devResetUrl || '');
      setSubmitted(true);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto px-6 py-12">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-md space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold">Reset your password</h1>
          <p className="text-lg text-slate-600">Enter the email on your account and we&rsquo;ll send you a link to choose a new password.</p>
        </div>

        {submitted ? (
          <div className="text-center space-y-4">
            <p className="text-xl text-slate-800">
              If that email has an account, we&rsquo;ve sent a link to reset your password. It&rsquo;ll work for the next hour.
            </p>
            <p className="text-lg text-slate-600">
              Don&rsquo;t see it in a few minutes? Check your spam or junk mail folder — it sometimes ends up there.
            </p>
            {devResetUrl && (
              <div className="text-left bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4 space-y-2">
                <p className="text-base font-bold text-yellow-900">
                  Dev mode: no email was actually sent (SMTP isn&rsquo;t configured), so here&rsquo;s the link directly:
                </p>
                <a href={devResetUrl} className="text-base text-blue-800 underline break-all">
                  {devResetUrl}
                </a>
              </div>
            )}
            <Link href="/login" className="inline-block text-xl font-bold text-blue-800 underline">
              Back to Log In
            </Link>
          </div>
        ) : (
          <>
            {errorMsg && <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>}

            <label className="block">
              <span className="text-xl font-bold block mb-1">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                className="w-full p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            <button
              onClick={handleSubmit}
              disabled={submitting || !email.trim()}
              className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-2xl font-bold py-4 rounded-lg"
            >
              {submitting ? 'Sending…' : 'Send Reset Link'}
            </button>

            <p className="text-center text-xl text-slate-600">
              Remembered it after all?{' '}
              <Link href="/login" className="text-blue-800 font-bold underline">
                Log in
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
