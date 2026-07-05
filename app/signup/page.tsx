'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setErrorMsg('');
    setSubmitting(true);
    const result = await signup(name.trim(), email.trim(), password);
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
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold">Create your free account</h1>
          <p className="text-lg text-slate-600">It keeps your progress and trusted contacts in one place, on any device.</p>
        </div>

        {errorMsg && <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>}

        <label className="block">
          <span className="text-xl font-bold block mb-1">Your name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
            placeholder="e.g. Mary"
            autoComplete="name"
          />
        </label>

        <label className="block">
          <span className="text-xl font-bold block mb-1">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            placeholder="At least 8 characters"
            autoComplete="new-password"
          />
          <span className="text-base text-slate-500 block mt-1">Use at least 8 characters.</span>
        </label>

        <button
          onClick={handleSubmit}
          disabled={submitting || !name.trim() || !email.trim() || !password}
          className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-2xl font-bold py-4 rounded-lg"
        >
          {submitting ? 'Creating your account…' : 'Create Account'}
        </button>

        <p className="text-center text-xl text-slate-600">
          Already have an account?{' '}
          <Link href="/login" className="text-blue-800 font-bold underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
