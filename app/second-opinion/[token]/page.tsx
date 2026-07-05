'use client';

import { useState, useEffect, use } from 'react';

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
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-md">
          <h1 className="text-3xl font-bold mb-3">Link unavailable</h1>
          <p className="text-xl text-slate-700">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!data) {
    return <main className="max-w-2xl mx-auto px-6 py-16 text-xl text-slate-600">Loading…</main>;
  }

  return (
    <main className="max-w-2xl mx-auto px-4 md:px-6 py-10 space-y-6">
      <header className="text-center space-y-2">
        <h1 className="text-3xl md:text-4xl font-bold">
          {data.requesterName} asked for your help
        </h1>
        <p className="text-xl text-slate-600">
          They wanted a second opinion before responding to this message. You don&rsquo;t need an account — just take a look and reply.
        </p>
      </header>

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-4">
        <div>
          <h2 className="text-xl font-bold mb-1">The message they received</h2>
          <p className="text-lg text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-4 whitespace-pre-wrap">{data.messageText}</p>
        </div>

        {data.whyThisMatters && (
          <div>
            <h2 className="text-xl font-bold mb-1">Why Scam Shield flagged this</h2>
            <p className="text-lg text-slate-800">{data.whyThisMatters}</p>
          </div>
        )}

        {data.tactics.length > 0 && (
          <div>
            <h2 className="text-xl font-bold mb-1">Tactics flagged</h2>
            <p className="text-lg text-slate-800">{data.tactics.join(', ')}</p>
          </div>
        )}

        {data.question && (
          <div>
            <h2 className="text-xl font-bold mb-1">{data.requesterName}&rsquo;s question</h2>
            <p className="text-lg text-slate-800">&ldquo;{data.question}&rdquo;</p>
          </div>
        )}
      </section>

      {submitted ? (
        <section className="bg-green-50 p-6 rounded-2xl border-2 border-green-400 shadow-sm text-center space-y-2">
          <h2 className="text-2xl font-bold">Reply sent</h2>
          <p className="text-lg text-slate-700">
            Thanks for helping {data.requesterName} out. They&rsquo;ll see your reply in their Scam Shield account.
          </p>
          {data.contactReply && (
            <p className="text-lg text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-4 mt-2">
              &ldquo;{data.contactReply}&rdquo;
            </p>
          )}
        </section>
      ) : (
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-4">
          <h2 className="text-2xl font-bold">Your reply to {data.requesterName}</h2>
          {replyError && <div className="bg-red-100 text-red-800 p-3 rounded-lg font-bold">{replyError}</div>}
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            className="w-full h-32 p-4 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
            placeholder="e.g. This looks like a scam — please don't reply to it. I'll call you in a few minutes."
          />
          <button
            onClick={submitReply}
            disabled={submitting || !reply.trim()}
            className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xl font-bold py-4 rounded-lg"
          >
            {submitting ? 'Sending…' : 'Send Reply'}
          </button>
          <p className="text-base text-slate-500 text-center">
            Prefer to talk it through? You can always just call {data.requesterName} directly.
          </p>
        </section>
      )}
    </main>
  );
}
