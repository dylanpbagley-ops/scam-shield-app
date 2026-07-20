'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';
import { buildSmsLink } from '@/lib/sms';
import { toRiskLevel } from '@/lib/risk';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextField } from '@/app/components/ui/TextField';
import VerdictBadge from '@/app/components/ui/VerdictBadge';

type Contact = {
  id: number;
  name: string;
  relationship: string | null;
  email: string | null;
  phone: string | null;
  preferred_method: string;
};

type OpinionRequest = {
  id: number;
  token: string;
  message_text: string;
  question: string | null;
  status: string;
  contact_reply: string | null;
  outcome: string | null;
  created_at: string;
  contact_name: string;
  contact_phone: string | null;
  email_sent: number;
};

type CheckRecord = {
  id: number;
  message_text: string;
  verdict: string;
  risk_level: string;
  outcome: string | null;
  created_at: string;
};

type Stats = { scenariosCompleted: number; checksCompleted: number };

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [requests, setRequests] = useState<OpinionRequest[]>([]);
  const [checks, setChecks] = useState<CheckRecord[]>([]);
  const [stats, setStats] = useState<Stats>({ scenariosCompleted: 0, checksCompleted: 0 });
  const [showAddForm, setShowAddForm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredMethod, setPreferredMethod] = useState<'email' | 'text' | 'both'>('email');

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    let active = true;
    (async () => {
      try {
        const [contactsRes, requestsRes, checksRes, statsRes] = await Promise.all([
          fetch('/api/contacts'),
          fetch('/api/second-opinion'),
          fetch('/api/history'),
          fetch('/api/stats'),
        ]);
        const contactsData = await contactsRes.json();
        const requestsData = await requestsRes.json();
        const checksData = await checksRes.json();
        const statsData = await statsRes.json();
        if (!active) return;
        if (contactsRes.ok) setContacts(contactsData.contacts || []);
        if (requestsRes.ok) setRequests(requestsData.requests || []);
        if (checksRes.ok) setChecks(checksData.checks || []);
        if (statsRes.ok && statsData.stats) setStats(statsData.stats);
      } catch {
        if (active) setErrorMsg('Something went wrong loading your account. Please refresh the page.');
      }
    })();
    return () => {
      active = false;
    };
  }, [user, loading, router]);

  const addContact = async () => {
    setErrorMsg('');
    if (!name.trim()) {
      setErrorMsg("Please enter the person's name.");
      return;
    }
    if (!email.trim() && !phone.trim()) {
      setErrorMsg('Please add an email or phone number so we can reach them.');
      return;
    }
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, relationship, email, phone, preferredMethod }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save that contact.');
      setContacts((prev) => [...prev, data.contact]);
      setName(''); setRelationship(''); setEmail(''); setPhone(''); setPreferredMethod('email');
      setShowAddForm(false);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Could not save that contact.');
    }
  };

  const removeContact = async (id: number) => {
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
      if (res.ok) setContacts((prev) => prev.filter((c) => c.id !== id));
    } catch {
      setErrorMsg('Could not remove that contact. Please try again.');
    }
  };

  const resolveRequest = async (token: string, outcome: string | null) => {
    try {
      const res = await fetch(`/api/second-opinion/${token}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outcome }),
      });
      if (res.ok) {
        setRequests((prev) => prev.map((r) => (r.token === token ? { ...r, status: 'resolved', outcome } : r)));
      }
    } catch {
      setErrorMsg('Could not update that request. Please try again.');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await fetch('/api/account/delete', { method: 'POST' });
      await logout(); // clears client-side auth state too — the API call above already cleared the server cookie, but this is slightly redundant and harmless.
      router.push('/');
    } catch {
      setErrorMsg('Could not delete your account. Please try again.');
      setShowDeleteConfirm(false);
    }
  };

  if (loading || !user) {
    return <main className="max-w-3xl mx-auto px-6 py-12 text-lg text-muted-strong">Loading…</main>;
  }

  return (
    <main className="max-w-3xl mx-auto px-4 md:px-6 py-8 space-y-8">
      <header className="animate-reveal-up flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-medium">Hello, {user.name}</h1>
          <p className="text-md text-muted-strong">{user.email}</p>
        </div>
        <Button onClick={async () => { await logout(); router.push('/'); }} variant="secondary">
          Log Out
        </Button>
      </header>

      {errorMsg && <div className="bg-danger-bg text-danger-ink p-4 rounded-sm text-md font-bold">{errorMsg}</div>}

      {/* Progress snapshot */}
      <Card className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
        <Stat label="Practice sessions" value={String(stats.scenariosCompleted)} />
        <Stat label="Messages checked" value={String(stats.checksCompleted)} />
      </Card>

      {/* Checked-message history — so "noted in your history" (shown right
          after a check) actually has somewhere to be looked up again. */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Messages you&rsquo;ve checked</h2>
        {checks.length === 0 ? (
          <p className="text-md text-muted">You haven&rsquo;t checked any messages yet.</p>
        ) : (
          <div className="space-y-3">
            {checks.map((c) => (
              <div key={c.id} className="p-4 border-2 border-border-subtle rounded-md space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <VerdictBadge level={toRiskLevel(c.risk_level)} />
                  <span className="text-sm text-muted">{formatDate(c.created_at)}</span>
                </div>
                <p className="text-md font-bold">{c.verdict}</p>
                <p className="text-md text-muted-strong">&ldquo;{truncate(c.message_text, 140)}&rdquo;</p>
                {c.outcome && (
                  <p className="text-sm font-bold text-muted">Outcome: {outcomeLabel(c.outcome)}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Trusted contacts */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">People you trust for a second opinion</h2>
          {!showAddForm && (
            <Button onClick={() => setShowAddForm(true)}>+ Add Someone</Button>
          )}
        </div>
        <p className="text-md text-muted-strong">
          Choose one or more people you&rsquo;d trust to help you think through a suspicious request.
          We only contact them when you ask us to.
        </p>

        {contacts.length === 0 && !showAddForm && (
          <p className="text-md text-muted">You haven&rsquo;t added anyone yet.</p>
        )}

        <div className="space-y-3">
          {contacts.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-4 p-4 border-2 border-border-subtle rounded-md">
              <div>
                <p className="text-lg font-bold">{c.name}{c.relationship ? ` (${c.relationship})` : ''}</p>
                <p className="text-md text-muted-strong">{c.email || c.phone}</p>
              </div>
              <button
                onClick={() => removeContact(c.id)}
                className="text-md font-bold text-danger hover:brightness-90 underline decoration-2 underline-offset-4 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        {showAddForm && (
          <div className="space-y-3 border-t border-border-subtle pt-5">
            <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Susan" />
            <TextField label="Relationship (optional)" value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="e.g. Daughter" />
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. susan@example.com" />
            <TextField label="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. (555) 123-4567" />
            <label className="block">
              <span className="text-md font-semibold block mb-1.5">How should we reach them?</span>
              <select
                value={preferredMethod}
                onChange={(e) => setPreferredMethod(e.target.value as 'email' | 'text' | 'both')}
                className="w-full p-3 text-lg border-2 border-border rounded-sm focus:border-primary outline-none bg-surface-raised transition-colors duration-200"
              >
                <option value="email">Email</option>
                <option value="text">Text message</option>
                <option value="both">Either</option>
              </select>
            </label>
            <div className="flex gap-3">
              <Button onClick={addContact} className="flex-1">Save</Button>
              <Button onClick={() => { setShowAddForm(false); setErrorMsg(''); }} variant="secondary">Cancel</Button>
            </div>
          </div>
        )}
      </Card>

      {/* Second opinion history */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Second opinions you&rsquo;ve requested</h2>
        {requests.length === 0 ? (
          <p className="text-md text-muted">You haven&rsquo;t asked anyone for a second opinion yet.</p>
        ) : (
          <div className="space-y-4">
            {requests.map((r) => {
              const pendingManualSms = r.status === 'sent' && !r.email_sent && !!r.contact_phone;
              return (
              <div key={r.id} className="p-4 border-2 border-border-subtle rounded-md space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-md font-bold">{pendingManualSms ? 'Second opinion for' : 'Sent to'} {r.contact_name}</p>
                  <StatusPill status={r.status} pendingManualSms={pendingManualSms} />
                </div>
                <p className="text-md text-muted-strong">&ldquo;{truncate(r.message_text, 140)}&rdquo;</p>
                {r.contact_reply && (
                  <div className="bg-safe-bg border border-safe rounded-md p-3">
                    <p className="text-sm font-bold text-safe-ink">{r.contact_name} replied:</p>
                    <p className="text-md text-safe-ink">{r.contact_reply}</p>
                  </div>
                )}
                {r.status !== 'resolved' && r.contact_phone && (
                  <div className={pendingManualSms ? 'bg-caution-bg border border-caution rounded-md p-3 space-y-1' : undefined}>
                    {pendingManualSms && (
                      <p className="text-sm font-bold text-caution-ink">
                        This hasn&rsquo;t been sent yet. Tap below, then tap Send in your messaging app.
                      </p>
                    )}
                    <a
                      href={buildSmsLink(
                        r.contact_phone,
                        user.name,
                        `${window.location.origin}/second-opinion/${r.token}`
                      )}
                      className="inline-block text-sm font-bold text-primary underline decoration-2 underline-offset-4"
                    >
                      Text this link to {r.contact_name}
                    </a>
                  </div>
                )}
                {r.status !== 'resolved' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button onClick={() => resolveRequest(r.token, 'scam')} className="text-sm font-bold bg-surface hover:bg-primary-tint border border-border px-4 py-2 rounded-full transition-colors duration-200 cursor-pointer">It was a scam</button>
                    <button onClick={() => resolveRequest(r.token, 'legitimate')} className="text-sm font-bold bg-surface hover:bg-primary-tint border border-border px-4 py-2 rounded-full transition-colors duration-200 cursor-pointer">It was legitimate</button>
                    <button onClick={() => resolveRequest(r.token, null)} className="text-sm font-bold bg-surface hover:bg-primary-tint border border-border px-4 py-2 rounded-full transition-colors duration-200 cursor-pointer">I&rsquo;m all set now</button>
                  </div>
                )}
                {r.status === 'resolved' && r.outcome && (
                  <p className="text-sm font-bold text-muted">Outcome: {outcomeLabel(r.outcome)}</p>
                )}
              </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Privacy — communicates the app's values, not just legal boilerplate */}
      <Card tone="tint" className="space-y-2">
        <h2 className="text-lg font-bold">Your privacy</h2>
        <ul className="text-md text-muted-strong space-y-1">
          <li>✓ You decide when a message is shared. Nothing is sent automatically.</li>
          <li>✓ Your contacts never receive alerts unless you ask.</li>
          <li>✓ Your contacts cannot see your history or previous checks.</li>
          <li>✓ You can remove a trusted contact at any time.</li>
        </ul>
      </Card>

      {/* Data export / account deletion */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Your data</h2>
        <div>
          <p className="text-md text-muted-strong mb-2">Download everything saved to your account, as a single file.</p>
          <a
            href="/api/account/export"
            download
            className="inline-block bg-surface hover:bg-primary-tint border-2 border-border text-md font-bold px-5 py-3 rounded-full transition-colors duration-200"
          >
            Download My Data
          </a>
        </div>
        <div className="border-t border-border-subtle pt-4">
          <p className="text-md text-muted-strong mb-2">
            This permanently deletes your account, your trusted contacts, and your login. This can&rsquo;t be undone.
          </p>
          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-md font-bold text-danger hover:brightness-90 underline decoration-2 underline-offset-4 cursor-pointer"
            >
              Delete My Account
            </button>
          ) : (
            <div className="space-y-3 bg-danger-bg border-2 border-danger rounded-md p-4">
              <p className="text-md font-bold text-danger-ink">Are you sure? This can&rsquo;t be undone.</p>
              <div className="flex gap-3">
                <Button onClick={handleDeleteAccount} variant="danger">Yes, Delete My Account</Button>
                <Button onClick={() => setShowDeleteConfirm(false)} variant="secondary">Cancel</Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-2xl font-bold text-primary">{value}</p>
      <p className="text-md text-muted-strong">{label}</p>
    </div>
  );
}

function StatusPill({ status, pendingManualSms }: { status: string; pendingManualSms?: boolean }) {
  if (status === 'sent' && pendingManualSms) {
    return <span className="text-sm font-bold px-3 py-1 rounded-full bg-caution-bg text-caution-ink">Not sent yet</span>;
  }
  const map: Record<string, { label: string; className: string }> = {
    sent: { label: 'Waiting for reply', className: 'bg-caution-bg text-caution-ink' },
    replied: { label: 'They replied', className: 'bg-safe-bg text-safe-ink' },
    resolved: { label: 'Resolved', className: 'bg-unsure-bg text-unsure-ink' },
  };
  const entry = map[status] || map.sent;
  return <span className={`text-sm font-bold px-3 py-1 rounded-full ${entry.className}`}>{entry.label}</span>;
}

function outcomeLabel(outcome: string): string {
  if (outcome === 'scam') return 'It was a scam';
  if (outcome === 'legitimate') return 'It was legitimate';
  return 'Resolved';
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function formatDate(isoString: string): string {
  const date = new Date(isoString.replace(' ', 'T') + 'Z');
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
