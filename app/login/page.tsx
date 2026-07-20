'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextField } from '@/app/components/ui/TextField';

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
      <Card className="animate-reveal-up space-y-6">
        <h1 className="font-display text-2xl font-medium text-center">Welcome back</h1>

        {errorMsg && <div className="bg-danger-bg text-danger-ink p-4 rounded-sm text-md font-bold">{errorMsg}</div>}

        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="you@example.com"
          autoComplete="email"
        />

        <div>
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            placeholder="Your password"
            autoComplete="current-password"
          />
          <Link href="/forgot-password" transitionTypes={['nav']} className="text-md font-semibold text-primary underline decoration-2 underline-offset-4 block mt-2">
            Forgot your password?
          </Link>
        </div>

        <Button onClick={handleSubmit} disabled={submitting || !email.trim() || !password} size="lg" className="w-full">
          {submitting ? 'Logging in…' : 'Log In'}
        </Button>

        <p className="text-center text-md text-muted-strong">
          Don&rsquo;t have an account yet?{' '}
          <Link href="/signup" transitionTypes={['nav']} className="text-primary font-bold underline decoration-2 underline-offset-4">
            Create one
          </Link>
        </p>
      </Card>
    </main>
  );
}
