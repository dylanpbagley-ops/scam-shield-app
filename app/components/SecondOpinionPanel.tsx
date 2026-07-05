'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/app/providers/AuthProvider';
import type { ManipulationProfile, RiskLevel } from '@/lib/risk';
import { buildSmsLink } from '@/lib/sms';

type TrustedContact = {
  id: number;
  name: string;
  relationship: string | null;
  email: string | null;
  phone: string | null;
  preferred_method: string;
};

type PanelState = 'closed' | 'loading' | 'add_contact' | 'pick_contact' | 'sending' | 'sent';

export default function SecondOpinionPanel({
  messageText,
  verdict,
  riskLevel,
  whyThisMatters,
  manipulationProfile,
}: {
  messageText: string;
  verdict: string;
  riskLevel: RiskLevel;
  whyThisMatters?: string | null;
  manipulationProfile: ManipulationProfile;
}) {
  const { user } = useAuth();
  const [state, setState] = useState<PanelState>('closed');
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<number | null>(null);
  const [question, setQuestion] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [sentPhone, setSentPhone] = useState<string | null>(null);
  const [sentShareUrl, setSentShareUrl] = useState('');
  const [sentEmailSent, setSentEmailSent] = useState(false);
  const [smsLinkClicked, setSmsLinkClicked] = useState(false);

  // New-contact mini form
  const [newName, setNewName] = useState('');
  const [newRelationship, setNewRelationship] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const open = async () => {
    if (!user) return; // handled by the signed-out view below
    setState('loading');
    setErrorMsg('');
    try {
      const res = await fetch('/api/contacts');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load your trusted contacts.');
      setContacts(data.contacts || []);
      if (!data.contacts || data.contacts.length === 0) {
        setState('add_contact');
      } else {
        setSelectedContactId(data.contacts[0].id);
        setState('pick_contact');
      }
    } catch (error) {
      console.error('Load contacts error:', error);
      setErrorMsg('Something went wrong loading your trusted contacts. Please try again.');
      setState('closed');
    }
  };

  const saveContact = async () => {
    if (!newName.trim()) {
      setErrorMsg("Please enter the person's name.");
      return;
    }
    if (!newEmail.trim() && !newPhone.trim()) {
      setErrorMsg('Please add an email or phone number so we can reach them.');
      return;
    }
    setErrorMsg('');
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName, relationship: newRelationship, email: newEmail, phone: newPhone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save that contact.');
      setContacts([data.contact]);
      setSelectedContactId(data.contact.id);
      setState('pick_contact');
    } catch (error) {
      console.error('Save contact error:', error);
      setErrorMsg(error instanceof Error ? error.message : 'Could not save that contact. Please try again.');
    }
  };

  const send = async () => {
    if (!selectedContactId) return;
    setState('sending');
    setErrorMsg('');
    try {
      const res = await fetch('/api/second-opinion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactId: selectedContactId,
          messageText,
          question,
          verdict,
          riskLevel,
          whyThisMatters,
          manipulationProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send that request.');
      setSentTo(data.contactName || 'your contact');
      setSentPhone(data.contactPhone || null);
      setSentShareUrl(data.shareUrl || '');
      setSentEmailSent(!!data.emailSent);
      setSmsLinkClicked(false);
      setState('sent');
    } catch (error) {
      console.error('Send second opinion error:', error);
      setErrorMsg(error instanceof Error ? error.message : 'Could not send that request. Please try again.');
      setState('pick_contact');
    }
  };

  if (state === 'closed') {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center space-y-3">
        <p className="text-2xl font-bold">Still unsure?</p>
        {user ? (
          <button
            onClick={open}
            className="bg-blue-800 hover:bg-blue-900 text-white text-xl font-bold px-8 py-4 rounded-lg shadow-sm transition-colors"
          >
            Get a Second Opinion
          </button>
        ) : (
          <div className="space-y-2">
            <p className="text-lg text-slate-600">
              Create a free account to set up trusted contacts you can loop in with one tap.
            </p>
            <Link
              href="/signup"
              className="inline-block bg-blue-800 hover:bg-blue-900 text-white text-xl font-bold px-8 py-4 rounded-lg shadow-sm transition-colors"
            >
              Set Up a Trusted Contact
            </Link>
          </div>
        )}
        {errorMsg && <p className="text-red-700 font-bold">{errorMsg}</p>}
      </div>
    );
  }

  if (state === 'loading') {
    return <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center text-xl text-slate-600">Loading your trusted contacts…</div>;
  }

  if (state === 'sent') {
    // Nothing was actually delivered automatically in this case — the
    // contact only has a phone on file (or prefers text), so the message
    // only reaches them once the user taps the button below AND then taps
    // Send inside their own messaging app. No website can press that Send
    // button on the user's behalf — that's a deliberate OS restriction, so
    // no site can silently text people on your behalf — so the UI has to
    // be explicit that this step is still required rather than implying
    // it's already handled.
    if (sentPhone && !sentEmailSent) {
      return (
        <div className="bg-yellow-50 p-6 rounded-2xl border-2 border-yellow-400 text-center space-y-3">
          <p className="text-2xl font-bold">One More Step</p>
          <p className="text-xl text-slate-700">
            {smsLinkClicked ? (
              <>We opened your messaging app with the text ready for {sentTo}. Don&rsquo;t forget to tap <strong>Send</strong> there to actually deliver it.</>
            ) : (
              <>This hasn&rsquo;t been sent yet. Tap the button below to open your messaging app with the text ready — then tap <strong>Send</strong> there to deliver it to {sentTo}.</>
            )}
          </p>
          <a
            href={buildSmsLink(sentPhone, user?.name || 'A Scam Shield user', sentShareUrl)}
            onClick={() => setSmsLinkClicked(true)}
            className="inline-block bg-blue-800 hover:bg-blue-900 text-white text-lg font-bold px-6 py-3 rounded-lg shadow-sm transition-colors"
          >
            {smsLinkClicked ? 'Open Messaging App Again' : `Text This Link to ${sentTo}`}
          </a>
          <p className="text-lg text-slate-500">
            <Link href="/account" className="underline text-blue-800">
              View in My Account
            </Link>
          </p>
        </div>
      );
    }

    return (
      <div className="bg-green-50 p-6 rounded-2xl border-2 border-green-400 text-center space-y-3">
        <p className="text-2xl font-bold">Second Opinion Sent</p>
        <p className="text-xl text-slate-700">We emailed {sentTo}.</p>
        <p className="text-base text-slate-600">
          If {sentTo} doesn&rsquo;t see the email soon, ask them to check their spam or junk folder.
        </p>
        {sentPhone && (
          <a
            href={buildSmsLink(sentPhone, user?.name || 'A Scam Shield user', sentShareUrl)}
            className="inline-block bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-900 text-lg font-bold px-6 py-3 rounded-lg transition-colors"
          >
            Also Text This Link to {sentTo}
          </a>
        )}
        <p className="text-lg text-slate-500">
          Sent just now ·{' '}
          <Link href="/account" className="underline text-blue-800">
            View in My Account
          </Link>
        </p>
      </div>
    );
  }

  if (state === 'add_contact') {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div>
          <p className="text-2xl font-bold">Who would you like to ask?</p>
          <p className="text-lg text-slate-600 mt-1">
            You stay in control — we only reach out to this person when you choose to. No one can see your messages otherwise.
          </p>
        </div>
        {errorMsg && <p className="text-red-700 font-bold">{errorMsg}</p>}
        <div className="space-y-3">
          <label className="block">
            <span className="text-lg font-bold block mb-1">Name</span>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full p-3 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
              placeholder="e.g. Susan"
            />
          </label>
          <label className="block">
            <span className="text-lg font-bold block mb-1">Relationship (optional)</span>
            <input
              value={newRelationship}
              onChange={(e) => setNewRelationship(e.target.value)}
              className="w-full p-3 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
              placeholder="e.g. Daughter"
            />
          </label>
          <label className="block">
            <span className="text-lg font-bold block mb-1">Email</span>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full p-3 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
              placeholder="e.g. susan@example.com"
            />
          </label>
          <label className="block">
            <span className="text-lg font-bold block mb-1">Phone (optional)</span>
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="w-full p-3 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
              placeholder="e.g. (555) 123-4567"
            />
          </label>
        </div>
        <button
          onClick={saveContact}
          className="w-full bg-blue-700 hover:bg-blue-800 text-white text-xl font-bold py-4 rounded-lg transition-colors"
        >
          Save and Continue
        </button>
      </div>
    );
  }

  // pick_contact / sending
  const selected = contacts.find((c) => c.id === selectedContactId);
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
      <p className="text-2xl font-bold">Would you like to share this with {selected?.name || 'someone you trust'}?</p>
      {errorMsg && <p className="text-red-700 font-bold">{errorMsg}</p>}

      {contacts.length > 1 && (
        <div className="space-y-2">
          {contacts.map((c) => (
            <label key={c.id} className="flex items-center gap-3 text-xl p-3 border-2 border-slate-200 rounded-lg cursor-pointer">
              <input
                type="radio"
                name="contact"
                checked={selectedContactId === c.id}
                onChange={() => setSelectedContactId(c.id)}
                className="w-5 h-5"
              />
              {c.name}{c.relationship ? ` — ${c.relationship}` : ''}
            </label>
          ))}
        </div>
      )}

      <label className="block">
        <span className="text-lg font-bold block mb-1">Add a question (optional)</span>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={500}
          className="w-full h-24 p-3 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
          placeholder="I'm not sure if this is real. Can you take a look?"
        />
      </label>

      <button
        onClick={send}
        disabled={state === 'sending' || !selectedContactId}
        className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xl font-bold py-4 rounded-lg transition-colors"
      >
        {state === 'sending' ? 'Sending…' : `Send to ${selected?.name || 'Contact'}`}
      </button>
    </div>
  );
}
