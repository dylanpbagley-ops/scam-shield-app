'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/app/providers/AuthProvider';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextField } from '@/app/components/ui/TextField';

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
      <Card className="animate-reveal-up space-y-6">
        {step === 'email' ? (
          <>
            <div className="text-center space-y-2">
              <h1 className="font-display text-2xl font-medium">Reset your password</h1>
              <p className="text-md text-muted-strong">Enter the email on your account and we&rsquo;ll send you a code to reset your password.</p>
            </div>

            {errorMsg && <div className="bg-danger-bg text-danger-ink p-4 rounded-sm text-md font-bold">{errorMsg}</div>}

            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendCode()}
              placeholder="you@example.com"
              autoComplete="email"
            />

            <Button onClick={sendCode} disabled={submitting || !email.trim()} size="lg" className="w-full">
              {submitting ? 'Sending…' : 'Send Reset Code'}
            </Button>

            <p className="text-center text-md text-muted-strong">
              Remembered it after all?{' '}
              <Link href="/login" transitionTypes={['nav']} className="text-primary font-bold underline decoration-2 underline-offset-4">
                Log in
              </Link>
            </p>
          </>
        ) : (
          <>
            <div className="text-center space-y-2">
              <h1 className="font-display text-2xl font-medium">Enter your code</h1>
              <p className="text-md text-muted-strong">
                If {email} has an account, we&rsquo;ve sent a 6-digit code to that inbox. It works for 15 minutes.
              </p>
            </div>

            {errorMsg && <div className="bg-danger-bg text-danger-ink p-4 rounded-sm text-md font-bold">{errorMsg}</div>}
            {devResetCode && (
              <div className="bg-caution-bg border border-caution rounded-sm p-4">
                <p className="text-sm font-bold text-caution-ink">
                  Dev mode: no email was actually sent (SMTP isn&rsquo;t configured). Your code is: {devResetCode}
                </p>
              </div>
            )}

            <TextField
              label="6-digit code"
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="tracking-widest"
              placeholder="123456"
              autoComplete="one-time-code"
            />

            <TextField
              label="New password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              hint="Use at least 8 characters."
            />

            <TextField
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submitReset()}
              placeholder="Type it again"
              autoComplete="new-password"
            />

            <Button onClick={submitReset} disabled={submitting || !code.trim() || !password || !confirmPassword} size="lg" className="w-full">
              {submitting ? 'Saving…' : 'Reset Password'}
            </Button>

            <p className="text-center text-md text-muted-strong">
              Didn&rsquo;t get a code?{' '}
              <button onClick={resendCode} disabled={submitting} className="text-primary font-bold underline decoration-2 underline-offset-4 cursor-pointer">
                Send it again
              </button>
              {resent && <span className="text-safe-ink font-bold"> Sent!</span>}
            </p>
          </>
        )}
      </Card>
    </main>
  );
}
