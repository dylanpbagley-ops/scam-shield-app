'use client';

import { useState, useRef, useEffect } from 'react';
import PageHeader from '@/app/components/ui/PageHeader';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextArea } from '@/app/components/ui/TextField';
import TypingText from '@/app/components/TypingText';

// These mirror lib/scenario-prompts.ts (the personaDescription lives
// server-side; the client only needs enough to render the picker and the
// opening message). The chat API is called with a scenarioId for these.
const FIXED_SCENARIOS = [
  {
    id: 'irs',
    title: 'The Aggressive Tax Collector',
    description: 'Practice handling high-pressure threats from a fake government agent.',
    startMessage:
      "Hello, this is Agent Smith from the IRS. We have a warrant for your arrest regarding unpaid taxes. You must pay $500 in Apple Gift Cards immediately or local police will be dispatched to your home.",
  },
  {
    id: 'grandparent',
    title: 'The Panicked Grandchild',
    description: 'Practice spotting emotional manipulation from someone pretending to be family in trouble.',
    startMessage:
      "Hi, it's me. I'm in a lot of trouble. I got into a car accident and I'm in jail. Please don't tell mom and dad. I need you to send me $800 on Venmo for bail right now.",
  },
  {
    id: 'bank',
    title: 'The Fake Bank Fraud Alert',
    description: 'Practice dealing with alarming text messages that demand immediate action.',
    startMessage:
      "URGENT FRAUD ALERT from Chase Bank: We blocked a suspicious Zelle transfer of $1,450.00. Reply YES or NO. If NO, you must verify your identity immediately.",
  },
];

type ActiveScenario = {
  id: string;
  title: string;
  startMessage: string;
  scenarioId?: string;          // set for fixed scenarios
  personaDescription?: string;  // set for generated (custom/random) scenarios
  source: 'fixed' | 'custom' | 'random';
};

type DebriefData = {
  overallFeedback: string;
  recognizedTactics: string[];
  missedCues: string[];
  replay: { role: string; content: string; tacticUsed: string; explanation: string }[];
  scenariosCompleted?: number;
};

export default function Practice() {
  const [scenario, setScenario] = useState<ActiveScenario | null>(null);
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isDebriefing, setIsDebriefing] = useState(false);
  const [debrief, setDebrief] = useState<DebriefData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Custom / random scenario creation
  const [customDescription, setCustomDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const debriefRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Same reasoning as the chat auto-scroll above: the debrief is the payoff
  // of the whole session, and it renders below an already-full chat panel.
  useEffect(() => {
    if (!debrief) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    debriefRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [debrief]);

  const startFixed = (s: typeof FIXED_SCENARIOS[0]) => {
    setScenario({ id: s.id, title: s.title, startMessage: s.startMessage, scenarioId: s.id, source: 'fixed' });
    setMessages([{ role: 'assistant', content: s.startMessage }]);
    setDebrief(null);
    setErrorMsg('');
  };

  const generateScenario = async (mode: 'custom' | 'random') => {
    if (mode === 'custom' && !customDescription.trim()) {
      setErrorMsg('Please describe the kind of scenario you want to practice, or use "Surprise me".');
      return;
    }
    setIsGenerating(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/practice/scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, description: mode === 'custom' ? customDescription : undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create a scenario.');
      const s = data.scenario;
      setScenario({
        id: s.id,
        title: s.title,
        startMessage: s.startMessage,
        personaDescription: s.personaDescription,
        source: mode,
      });
      setMessages([{ role: 'assistant', content: s.startMessage }]);
      setDebrief(null);
      setCustomDescription('');
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Could not create a scenario. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() || !scenario || isTyping) return;

    const newMessages = [...messages, { role: 'user', content: inputText }];
    setMessages(newMessages);
    setInputText('');
    setIsTyping(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          scenarioId: scenario.scenarioId,
          personaDescription: scenario.personaDescription,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
      } else {
        setErrorMsg(data.error || 'Something went wrong. Please try again.');
      }
    } catch {
      setErrorMsg('Failed to connect. Please check your connection and try again.');
    } finally {
      setIsTyping(false);
    }
  };

  const handleDebrief = async () => {
    if (!scenario) return;
    setIsDebriefing(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/debrief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, scenarioTitle: scenario.title, scenarioSource: scenario.source }),
      });
      const data = await res.json();
      if (res.ok) {
        setDebrief(data);
      } else {
        setErrorMsg(data.error || 'Could not finish the review. Please try again.');
      }
    } catch {
      setErrorMsg('Could not finish the review. Please try again.');
    } finally {
      setIsDebriefing(false);
    }
  };

  const reset = () => {
    setScenario(null);
    setDebrief(null);
    setMessages([]);
    setErrorMsg('');
  };

  // The debrief API occasionally returns a literal ["None"] instead of an
  // empty array when there's nothing to flag — filter that out here so the
  // UI's `.length > 0` guards actually hide the section rather than
  // rendering a stray "• None" bullet.
  const isRealNote = (note: string) => !!note && note.trim().toLowerCase() !== 'none';
  const recognizedTactics = debrief?.recognizedTactics?.filter(isRealNote) ?? [];
  const missedCues = debrief?.missedCues?.filter(isRealNote) ?? [];

  return (
    <main className="max-w-3xl mx-auto space-y-8 p-4 md:p-8">
      <PageHeader
        title="Practice Studio"
        subtitle="Safely practice spotting scams. It's only a simulation."
      />

      {errorMsg && <div className="bg-danger-bg text-danger-ink p-4 rounded-sm text-md font-bold">{errorMsg}</div>}

      {!scenario ? (
        <>
          {/* Fixed examples */}
          <Card className="space-y-6">
            <h2 className="text-lg font-bold">Choose a scenario to practice:</h2>
            <div className="grid gap-5">
              {FIXED_SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => startFixed(s)}
                  className="text-left p-6 border border-border-subtle rounded-lg shadow-xs hover:shadow-md hover:border-primary hover:bg-primary-tint transition-all duration-200 cursor-pointer"
                >
                  <h3 className="font-display text-xl font-medium text-primary mb-2">{s.title}</h3>
                  <p className="text-md text-muted-strong">{s.description}</p>
                </button>
              ))}
            </div>
          </Card>

          {/* Describe your own, or a random one */}
          <Card className="space-y-5">
            <div>
              <h2 className="text-lg font-bold">Or practice something else</h2>
              <p className="text-md text-muted-strong mt-1">
                Describe a situation you&rsquo;d like to practice: a fake prize, a romance scam,
                a &ldquo;package delivery&rdquo; text, anything. We&rsquo;ll set it up for you.
              </p>
            </div>

            <TextArea
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              maxLength={300}
              className="h-28"
              placeholder="e.g. Someone calling to say I won a prize but need to pay a fee to claim it"
            />

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={() => generateScenario('custom')}
                disabled={isGenerating || !customDescription.trim()}
                className="flex-1"
              >
                {isGenerating ? 'Setting it up…' : 'Practice This Scenario'}
              </Button>
              <Button
                onClick={() => generateScenario('random')}
                disabled={isGenerating}
                variant="secondary"
              >
                {isGenerating ? 'Thinking…' : 'Surprise Me'}
              </Button>
            </div>
          </Card>
        </>
      ) : debrief ? (
        <div ref={debriefRef}>
        <Card className="animate-reveal-up space-y-8">
          <div className="text-center space-y-4 border-b border-border-subtle pb-8">
            <h2 className="font-display text-2xl font-medium text-ink">Practice Finished</h2>
            <p className="text-lg text-muted-strong">{debrief.overallFeedback}</p>
            {typeof debrief.scenariosCompleted === 'number' && (
              <p className="text-md text-primary font-bold">
                You&rsquo;ve now completed {debrief.scenariosCompleted} practice {debrief.scenariosCompleted === 1 ? 'scenario' : 'scenarios'}.
              </p>
            )}
          </div>

          {(recognizedTactics.length > 0 || missedCues.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {recognizedTactics.length > 0 && (
                <div className="bg-safe-bg border border-safe rounded-md p-5">
                  <h3 className="text-md font-bold text-safe-ink mb-2">You caught</h3>
                  <ul className="text-md space-y-1 text-safe-ink">
                    {recognizedTactics.map((t, i) => <li key={i}>✓ {t}</li>)}
                  </ul>
                </div>
              )}
              {missedCues.length > 0 && (
                <div className="bg-caution-bg border border-caution rounded-md p-5">
                  <h3 className="text-md font-bold text-caution-ink mb-2">Worth watching for next time</h3>
                  <ul className="text-md space-y-1 text-caution-ink">
                    {missedCues.map((t, i) => <li key={i}>• {t}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="space-y-6 pt-2">
            <h3 className="text-xl font-bold text-center">Conversation Review</h3>
            <div className="space-y-6">
              {debrief.replay?.map((msg, index) => (
                <div key={index} className="bg-surface border border-border-subtle p-6 rounded-md">
                  <p className="text-sm font-bold text-muted mb-1">{msg.role === 'user' ? 'You said' : 'They said'}</p>
                  <p className="text-lg mb-4">&ldquo;{msg.content}&rdquo;</p>
                  {msg.tacticUsed && msg.tacticUsed !== 'None' && (
                    <p className="text-md font-bold text-primary mb-1">Tactic: {msg.tacticUsed}</p>
                  )}
                  <div className="bg-surface-raised p-4 rounded-sm border border-border-subtle text-md">
                    <span className="font-bold">Analysis:</span> {msg.explanation}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button onClick={reset} size="lg" className="w-full mt-4">Choose Another Scenario</Button>
        </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <Card className="animate-reveal-scale h-[600px] flex flex-col !p-0 overflow-hidden">
            <div className="bg-surface p-4 border-b border-border-subtle text-center shrink-0">
              <span className="font-bold text-md">{scenario.title}</span>
              <span className="block text-sm text-muted">Practice only, this is a simulation</span>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.map((msg, index) => (
                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end animate-bubble-in-right' : 'justify-start animate-bubble-in-left'}`}>
                  <div className={`max-w-[85%] p-5 rounded-lg text-lg ${msg.role === 'user' ? 'bg-primary text-primary-text' : 'bg-surface text-ink'}`}>
                    {msg.role === 'assistant' ? <TypingText text={msg.content} /> : msg.content}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start animate-bubble-in-left">
                  <div className="bg-surface text-muted p-5 rounded-lg flex items-center gap-1.5" aria-label="Typing">
                    <span className="typing-dot w-2 h-2 rounded-full bg-current" style={{ animationDelay: '0ms' }} />
                    <span className="typing-dot w-2 h-2 rounded-full bg-current" style={{ animationDelay: '160ms' }} />
                    <span className="typing-dot w-2 h-2 rounded-full bg-current" style={{ animationDelay: '320ms' }} />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 bg-surface border-t border-border-subtle flex flex-col sm:flex-row gap-4 shrink-0">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type your reply here…"
                disabled={isTyping || isDebriefing}
                className="flex-1 p-4 text-lg bg-surface-raised border-2 border-border rounded-sm focus:border-primary outline-none transition-colors duration-200"
              />
              <Button onClick={handleSend} disabled={isTyping || isDebriefing || !inputText.trim()}>
                Send
              </Button>
            </div>
          </Card>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={reset} variant="secondary" size="lg">Exit Practice</Button>
            <Button
              onClick={handleDebrief}
              disabled={isTyping || isDebriefing || messages.length < 2}
              size="lg"
              className="flex-1"
            >
              {isDebriefing ? 'Analyzing…' : 'Finish & See How I Did'}
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
