'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';
import { buildSmsLink } from '@/lib/sms';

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

type Stats = { scenariosCompleted: number; checksCompleted: number };

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [requests, setRequests] = useState<OpinionRequest[]>([]);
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
        const [contactsRes, requestsRes, statsRes] = await Promise.all([
          fetch('/api/contacts'),
          fetch('/api/second-opinion'),
          fetch('/api/stats'),
        ]);
        const contactsData = await contactsRes.json();
        const requestsData = await requestsRes.json();
        const statsData = await statsRes.json();
        if (!active) return;
        if (contactsRes.ok) setContacts(contactsData.contacts || []);
        if (requestsRes.ok) setRequests(requestsData.requests || []);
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
    return <main className="max-w-3xl mx-auto px-6 py-12 text-xl text-slate-600">Loading…</main>;
  }

  return (
    <main className="max-w-3xl mx-auto px-4 md:px-6 py-8 space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Hello, {user.name}</h1>
          <p className="text-xl text-slate-600">{user.email}</p>
        </div>
        <button
          onClick={async () => { await logout(); router.push('/'); }}
          className="bg-slate-200 hover:bg-slate-300 text-slate-900 text-lg font-bold px-5 py-3 rounded-lg"
        >
          Log Out
        </button>
      </header>

      {errorMsg && <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>}

      {/* Progress snapshot */}
      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
        <Stat label="Practice sessions" value={String(stats.scenariosCompleted)} />
        <Stat label="Messages checked" value={String(stats.checksCompleted)} />
      </section>

      {/* Trusted contacts */}
      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">People you trust for a second opinion</h2>
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-blue-700 hover:bg-blue-800 text-white text-lg font-bold px-5 py-3 rounded-lg"
            >
              + Add Someone
            </button>
          )}
        </div>
        <p className="text-lg text-slate-600">
          Choose one or more people you&rsquo;d trust to help you think through a suspicious request.
          We only contact them when you ask us to.
        </p>

        {contacts.length === 0 && !showAddForm && (
          <p className="text-lg text-slate-500">You haven&rsquo;t added anyone yet.</p>
        )}

        <div className="space-y-3">
          {contacts.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-4 p-4 border-2 border-slate-200 rounded-lg">
              <div>
                <p className="text-xl font-bold">{c.name}{c.relationship ? ` — ${c.relationship}` : ''}</p>
                <p className="text-lg text-slate-600">{c.email || c.phone}</p>
              </div>
              <button
                onClick={() => removeContact(c.id)}
                className="text-lg font-bold text-red-700 hover:text-red-900 underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        {showAddForm && (
          <div className="space-y-3 border-t-2 border-slate-100 pt-5">
            <FormField label="Name" value={name} onChange={setName} placeholder="e.g. Susan" />
            <FormField label="Relationship (optional)" value={relationship} onChange={setRelationship} placeholder="e.g. Daughter" />
            <FormField label="Email" value={email} onChange={setEmail} placeholder="e.g. susan@example.com" type="email" />
            <FormField label="Phone (optional)" value={phone} onChange={setPhone} placeholder="e.g. (555) 123-4567" />
            <label className="block">
              <span className="text-lg font-bold block mb-1">How should we reach them?</span>
              <select
                value={preferredMethod}
                onChange={(e) => setPreferredMethod(e.target.value as 'email' | 'text' | 'both')}
                className="w-full p-3 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none bg-white"
              >
                <option value="email">Email</option>
                <option value="text">Text message</option>
                <option value="both">Either</option>
              </select>
            </label>
            <div className="flex gap-3">
              <button onClick={addContact} className="flex-1 bg-blue-700 hover:bg-blue-800 text-white text-xl font-bold py-4 rounded-lg">
                Save
              </button>
              <button
                onClick={() => { setShowAddForm(false); setErrorMsg(''); }}
                className="bg-slate-200 hover:bg-slate-300 text-slate-900 text-xl font-bold px-6 py-4 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Second opinion history */}
      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-4">
        <h2 className="text-2xl font-bold">Second opinions you&rsquo;ve requested</h2>
        {requests.length === 0 ? (
          <p className="text-lg text-slate-500">You haven&rsquo;t asked anyone for a second opinion yet.</p>
        ) : (
          <div className="space-y-4">
            {requests.map((r) => {
              const pendingManualSms = r.status === 'sent' && !r.email_sent && !!r.contact_phone;
              return (
              <div key={r.id} className="p-4 border-2 border-slate-200 rounded-lg space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-lg font-bold">{pendingManualSms ? 'Second opinion for' : 'Sent to'} {r.contact_name}</p>
                  <StatusPill status={r.status} pendingManualSms={pendingManualSms} />
                </div>
                <p className="text-lg text-slate-700">&ldquo;{truncate(r.message_text, 140)}&rdquo;</p>
                {r.contact_reply && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-base font-bold text-green-800">{r.contact_name} replied:</p>
                    <p className="text-lg text-slate-800">{r.contact_reply}</p>
                  </div>
                )}
                {r.status !== 'resolved' && r.contact_phone && (
                  <div className={pendingManualSms ? 'bg-orange-50 border border-orange-200 rounded-lg p-3 space-y-1' : undefined}>
                    {pendingManualSms && (
                      <p className="text-base font-bold text-orange-900">
                        This hasn&rsquo;t been sent yet — tap below, then tap Send in your messaging app.
                      </p>
                    )}
                    <a
                      href={buildSmsLink(
                        r.contact_phone,
                        user.name,
                        `${window.location.origin}/second-opinion/${r.token}`
                      )}
                      className="inline-block text-base font-bold text-blue-800 underline"
                    >
                      Text this link to {r.contact_name}
                    </a>
                  </div>
                )}
                {r.status !== 'resolved' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button onClick={() => resolveRequest(r.token, 'scam')} className="text-base font-bold bg-slate-100 hover:bg-slate-200 border border-slate-300 px-4 py-2 rounded-lg">It was a scam</button>
                    <button onClick={() => resolveRequest(r.token, 'legitimate')} className="text-base font-bold bg-slate-100 hover:bg-slate-200 border border-slate-300 px-4 py-2 rounded-lg">It was legitimate</button>
                    <button onClick={() => resolveRequest(r.token, null)} className="text-base font-bold bg-slate-100 hover:bg-slate-200 border border-slate-300 px-4 py-2 rounded-lg">I&rsquo;m all set now</button>
                  </div>
                )}
                {r.status === 'resolved' && r.outcome && (
                  <p className="text-base font-bold text-slate-600">Outcome: {outcomeLabel(r.outcome)}</p>
                )}
              </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Privacy — communicates the app's values, not just legal boilerplate */}
      <section className="bg-blue-50 p-6 rounded-2xl border border-blue-100 space-y-2">
        <h2 className="text-2xl font-bold">Your privacy</h2>
        <ul className="text-lg text-slate-700 space-y-1">
          <li>✓ You decide when a message is shared — nothing is sent automatically.</li>
          <li>✓ Your contacts never receive alerts unless you ask.</li>
          <li>✓ Your contacts cannot see your history or previous checks.</li>
          <li>✓ You can remove a trusted contact at any time.</li>
        </ul>
      </section>

      {/* Data export / account deletion */}
      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-4">
        <h2 className="text-2xl font-bold">Your data</h2>
        <div>
          <p className="text-lg text-slate-600 mb-2">Download everything saved to your account, as a single file.</p>
          <a
            href="/api/account/export"
            download
            className="inline-block bg-slate-200 hover:bg-slate-300 text-slate-900 text-lg font-bold px-5 py-3 rounded-lg"
          >
            Download My Data
          </a>
        </div>
        <div className="border-t-2 border-slate-100 pt-4">
          <p className="text-lg text-slate-600 mb-2">
            This permanently deletes your account, your trusted contacts, and your login. This can&rsquo;t be undone.
          </p>
          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-lg font-bold text-red-700 hover:text-red-900 underline"
            >
              Delete My Account
            </button>
          ) : (
            <div className="space-y-3 bg-red-50 border-2 border-red-200 rounded-lg p-4">
              <p className="text-lg font-bold text-red-800">Are you sure? This can&rsquo;t be undone.</p>
              <div className="flex gap-3">
                <button
                  onClick={handleDeleteAccount}
                  className="bg-red-700 hover:bg-red-800 text-white text-lg font-bold px-5 py-3 rounded-lg"
                >
                  Yes, Delete My Account
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-900 text-lg font-bold px-5 py-3 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-4xl font-black text-blue-700">{value}</p>
      <p className="text-lg text-slate-600">{label}</p>
    </div>
  );
}

function FormField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; type?: string }) {
  return (
    <label className="block">
      <span className="text-lg font-bold block mb-1">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full p-3 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
        placeholder={placeholder}
      />
    </label>
  );
}

function StatusPill({ status, pendingManualSms }: { status: string; pendingManualSms?: boolean }) {
  if (status === 'sent' && pendingManualSms) {
    return <span className="text-base font-bold px-3 py-1 rounded-full bg-orange-100 text-orange-900">Not sent yet</span>;
  }
  const map: Record<string, { label: string; className: string }> = {
    sent: { label: 'Waiting for reply', className: 'bg-yellow-100 text-yellow-900' },
    replied: { label: 'They replied', className: 'bg-green-100 text-green-900' },
    resolved: { label: 'Resolved', className: 'bg-slate-200 text-slate-700' },
  };
  const entry = map[status] || map.sent;
  return <span className={`text-base font-bold px-3 py-1 rounded-full ${entry.className}`}>{entry.label}</span>;
}

function outcomeLabel(outcome: string): string {
  if (outcome === 'scam') return 'It was a scam';
  if (outcome === 'legitimate') return 'It was legitimate';
  return 'Resolved';
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
