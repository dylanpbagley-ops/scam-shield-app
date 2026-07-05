'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setErrorMsg('');
    setSubmitting(true);
    const result = await login(email.trim(), password);
    setSubmitting(false);
    if (result.ok) {
      router.push('/check');
    } else {
      setErrorMsg(result.error || 'Something went wrong. Please try again.');
    }
  };

  return (
    <main className="max-w-xl mx-auto px-6 py-12">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-md space-y-6">
        <h1 className="text-4xl font-bold text-center">Welcome back</h1>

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

        <label className="block">
          <span className="text-xl font-bold block mb-1">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            className="w-full p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
            placeholder="Your password"
            autoComplete="current-password"
          />
          <Link href="/forgot-password" className="text-lg font-bold text-blue-800 underline block mt-1">
            Forgot your password?
          </Link>
        </label>

        <button
          onClick={handleSubmit}
          disabled={submitting || !email.trim() || !password}
          className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-2xl font-bold py-4 rounded-lg"
        >
          {submitting ? 'Logging in…' : 'Log In'}
        </button>

        <p className="text-center text-xl text-slate-600">
          Don&rsquo;t have an account yet?{' '}
          <Link href="/signup" className="text-blue-800 font-bold underline">
            Create one
          </Link>
        </p>
      </div>
    </main>
  );
}
