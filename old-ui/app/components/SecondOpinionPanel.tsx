'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/app/providers/AuthProvider';
import type { ManipulationProfile, RiskLevel } from '@/lib/risk';
import { buildSmsLink } from '@/lib/sms';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextField, TextArea } from '@/app/components/ui/TextField';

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
      <Card className="text-center space-y-3">
        <p className="text-lg font-bold">Still unsure?</p>
        {user ? (
          <Button onClick={open} variant="accent" size="lg">Get a Second Opinion</Button>
        ) : (
          <div className="space-y-2">
            <p className="text-md text-muted-strong">
              Create a free account to set up trusted contacts you can loop in with one tap.
            </p>
            <Button href="/signup" variant="accent" size="lg">Set Up a Trusted Contact</Button>
          </div>
        )}
        {errorMsg && <p className="text-danger font-bold">{errorMsg}</p>}
      </Card>
    );
  }

  if (state === 'loading') {
    return <Card className="text-center text-lg text-muted-strong">Loading your trusted contacts…</Card>;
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
        <div className="animate-reveal-scale bg-caution-bg p-6 rounded-lg border-2 border-caution text-center space-y-3">
          <p className="text-lg font-bold text-caution-ink">One More Step</p>
          <p className="text-md text-caution-ink">
            {smsLinkClicked ? (
              <>We opened your messaging app with the text ready for {sentTo}. Don&rsquo;t forget to tap <strong>Send</strong> there to actually deliver it.</>
            ) : (
              <>This hasn&rsquo;t been sent yet. Tap the button below to open your messaging app with the text ready, then tap <strong>Send</strong> there to deliver it to {sentTo}.</>
            )}
          </p>
          <Button
            href={buildSmsLink(sentPhone, user?.name || 'A Scam Shield user', sentShareUrl)}
            onClick={() => setSmsLinkClicked(true)}
          >
            {smsLinkClicked ? 'Open Messaging App Again' : `Text This Link to ${sentTo}`}
          </Button>
          <p className="text-md text-muted">
            <Link href="/account" transitionTypes={['nav']} className="underline decoration-2 underline-offset-4 text-primary">
              View in My Account
            </Link>
          </p>
        </div>
      );
    }

    return (
      <div className="animate-reveal-scale bg-safe-bg p-6 rounded-lg border-2 border-safe text-center space-y-3">
        <p className="text-lg font-bold text-safe-ink">Second Opinion Sent</p>
        <p className="text-md text-safe-ink">We emailed {sentTo}.</p>
        <p className="text-sm text-safe-ink opacity-90">
          If {sentTo} doesn&rsquo;t see the email soon, ask them to check their spam or junk folder.
        </p>
        {sentPhone && (
          <Button
            href={buildSmsLink(sentPhone, user?.name || 'A Scam Shield user', sentShareUrl)}
            variant="secondary"
          >
            Also Text This Link to {sentTo}
          </Button>
        )}
        <p className="text-md text-safe-ink">
          Sent just now ·{' '}
          <Link href="/account" transitionTypes={['nav']} className="underline decoration-2 underline-offset-4">
            View in My Account
          </Link>
        </p>
      </div>
    );
  }

  if (state === 'add_contact') {
    return (
      <Card className="space-y-4">
        <div>
          <p className="text-lg font-bold">Who would you like to ask?</p>
          <p className="text-md text-muted-strong mt-1">
            You stay in control. We only reach out to this person when you choose to, and no one else can see your messages.
          </p>
        </div>
        {errorMsg && <p className="text-danger font-bold">{errorMsg}</p>}
        <div className="space-y-3">
          <TextField label="Name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Susan" />
          <TextField label="Relationship (optional)" value={newRelationship} onChange={(e) => setNewRelationship(e.target.value)} placeholder="e.g. Daughter" />
          <TextField label="Email" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="e.g. susan@example.com" />
          <TextField label="Phone (optional)" type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="e.g. (555) 123-4567" />
        </div>
        <Button onClick={saveContact} className="w-full">Save and Continue</Button>
      </Card>
    );
  }

  // pick_contact / sending
  const selected = contacts.find((c) => c.id === selectedContactId);
  return (
    <Card className="space-y-4">
      <p className="text-lg font-bold">Would you like to share this with {selected?.name || 'someone you trust'}?</p>
      {errorMsg && <p className="text-danger font-bold">{errorMsg}</p>}

      {contacts.length > 1 && (
        <div className="space-y-2">
          {contacts.map((c) => (
            <label key={c.id} className="flex items-center gap-3 text-lg p-3 border-2 border-border-subtle rounded-md cursor-pointer">
              <input
                type="radio"
                name="contact"
                checked={selectedContactId === c.id}
                onChange={() => setSelectedContactId(c.id)}
                className="w-5 h-5 accent-primary"
              />
              {c.name}{c.relationship ? ` (${c.relationship})` : ''}
            </label>
          ))}
        </div>
      )}

      <TextArea
        label="Add a question (optional)"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        maxLength={500}
        className="h-24"
        placeholder="I'm not sure if this is real. Can you take a look?"
      />

      <Button onClick={send} disabled={state === 'sending' || !selectedContactId} className="w-full">
        {state === 'sending' ? 'Sending…' : `Send to ${selected?.name || 'Contact'}`}
      </Button>
    </Card>
  );
}
