'use client';

import { useState, useEffect, use } from 'react';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextArea } from '@/app/components/ui/TextField';

type OpinionView = {
  requesterName: string;
  contactName: string;
  messageText: string;
  question: string | null;
  status: string;
  contactReply: string | null;
  verdict: string | null;
  riskLevel: string | null;
  whyThisMatters: string | null;
  tactics: string[];
  createdAt: string;
};

export default function SecondOpinionReplyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<OpinionView | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reply, setReply] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [replyError, setReplyError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/second-opinion/${token}`);
        const json = await res.json();
        if (!res.ok) {
          setLoadError(json.error || 'This link is invalid or has expired.');
          return;
        }
        setData(json);
        if (json.contactReply) setSubmitted(true);
      } catch {
        setLoadError('Something went wrong opening this link. Please try again.');
      }
    })();
  }, [token]);

  const submitReply = async () => {
    if (!reply.trim()) {
      setReplyError('Please enter a reply before sending.');
      return;
    }
    setSubmitting(true);
    setReplyError('');
    try {
      const res = await fetch(`/api/second-opinion/${token}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not send your reply.');
      setSubmitted(true);
    } catch (error) {
      setReplyError(error instanceof Error ? error.message : 'Could not send your reply. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-16 text-center">
        <Card>
          <h1 className="font-display text-xl font-medium mb-3">Link unavailable</h1>
          <p className="text-lg text-muted-strong">{loadError}</p>
        </Card>
      </main>
    );
  }

  if (!data) {
    return <main className="max-w-2xl mx-auto px-6 py-16 text-lg text-muted-strong">Loading…</main>;
  }

  return (
    <main className="max-w-2xl mx-auto px-4 md:px-6 py-10 space-y-6">
      <header className="animate-reveal-up text-center space-y-2">
        <h1 className="font-display text-xl md:text-2xl font-medium">
          {data.requesterName} asked for your help
        </h1>
        <p className="text-md text-muted-strong">
          They wanted a second opinion before responding to this message. You don&rsquo;t need an account, just take a look and reply.
        </p>
      </header>

      <Card className="space-y-4">
        <div>
          <h2 className="text-md font-bold mb-1">The message they received</h2>
          <p className="text-md text-ink bg-surface border border-border-subtle rounded-sm p-4 whitespace-pre-wrap">{data.messageText}</p>
        </div>

        {data.whyThisMatters && (
          <div>
            <h2 className="text-md font-bold mb-1">Why Scam Shield flagged this</h2>
            <p className="text-md text-muted-strong">{data.whyThisMatters}</p>
          </div>
        )}

        {data.tactics.length > 0 && (
          <div>
            <h2 className="text-md font-bold mb-1">Tactics flagged</h2>
            <p className="text-md text-muted-strong">{data.tactics.join(', ')}</p>
          </div>
        )}

        {data.question && (
          <div>
            <h2 className="text-md font-bold mb-1">{data.requesterName}&rsquo;s question</h2>
            <p className="text-md text-muted-strong">&ldquo;{data.question}&rdquo;</p>
          </div>
        )}
      </Card>

      {submitted ? (
        <div className="animate-reveal-scale bg-safe-bg p-6 rounded-lg border-2 border-safe text-center space-y-2">
          <h2 className="text-lg font-bold text-safe-ink">Reply sent</h2>
          <p className="text-md text-safe-ink">
            Thanks for helping {data.requesterName} out. They&rsquo;ll see your reply in their Scam Shield account.
          </p>
          {data.contactReply && (
            <p className="text-md text-ink bg-surface-raised border border-border-subtle rounded-sm p-4 mt-2">
              &ldquo;{data.contactReply}&rdquo;
            </p>
          )}
        </div>
      ) : (
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Your reply to {data.requesterName}</h2>
          {replyError && <div className="bg-danger-bg text-danger-ink p-3 rounded-sm font-bold text-md">{replyError}</div>}
          <TextArea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            className="h-32"
            placeholder="e.g. This looks like a scam, please don't reply to it. I'll call you in a few minutes."
          />
          <Button onClick={submitReply} disabled={submitting || !reply.trim()} className="w-full">
            {submitting ? 'Sending…' : 'Send Reply'}
          </Button>
          <p className="text-sm text-muted text-center">
            Prefer to talk it through? You can always just call {data.requesterName} directly.
          </p>
        </Card>
      )}
    </main>
  );
}
