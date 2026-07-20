'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextField } from '@/app/components/ui/TextField';

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setErrorMsg('');
    if (password !== confirmPassword) {
      setErrorMsg("Those passwords don't match. Please try again.");
      return;
    }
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
      <Card className="animate-reveal-up space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-display text-2xl font-medium">Create your free account</h1>
          <p className="text-md text-muted-strong">It keeps your progress and trusted contacts in one place, on any device.</p>
        </div>

        {errorMsg && <div className="bg-danger-bg text-danger-ink p-4 rounded-sm text-md font-bold">{errorMsg}</div>}

        <TextField label="Your name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mary" autoComplete="name" />

        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
        />

        <TextField
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          hint="Use at least 8 characters."
        />

        <TextField
          label="Confirm password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="Type it again"
          autoComplete="new-password"
        />

        <Button
          onClick={handleSubmit}
          disabled={submitting || !name.trim() || !email.trim() || !password || !confirmPassword}
          size="lg"
          className="w-full"
        >
          {submitting ? 'Creating your account…' : 'Create Account'}
        </Button>

        <p className="text-center text-md text-muted-strong">
          Already have an account?{' '}
          <Link href="/login" transitionTypes={['nav']} className="text-primary font-bold underline decoration-2 underline-offset-4">
            Log in
          </Link>
        </p>
      </Card>
    </main>
  );
}
