'use client';

import { useState, useRef, useEffect } from 'react';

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

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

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

  return (
    <main className="max-w-3xl mx-auto space-y-8 p-4 md:p-8">
      <header className="mb-4 pt-4">
        <h1 className="text-4xl font-bold">Practice Studio</h1>
        <p className="text-2xl mt-2 text-slate-600">Safely practice spotting scams. It&rsquo;s only a simulation.</p>
      </header>

      {errorMsg && <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>}

      {!scenario ? (
        <>
          {/* Fixed examples */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-md space-y-6">
            <h2 className="text-2xl font-bold">Choose a scenario to practice:</h2>
            <div className="grid gap-6">
              {FIXED_SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => startFixed(s)}
                  className="text-left p-6 border border-slate-200 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-300 hover:bg-blue-50 transition-all"
                >
                  <h3 className="text-3xl font-bold text-blue-800 mb-2">{s.title}</h3>
                  <p className="text-xl">{s.description}</p>
                </button>
              ))}
            </div>
          </section>

          {/* NEW: describe your own, or a random one */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-md space-y-5">
            <div>
              <h2 className="text-2xl font-bold">Or practice something else</h2>
              <p className="text-lg text-slate-600 mt-1">
                Describe a situation you&rsquo;d like to practice — a fake prize, a romance scam,
                a &ldquo;package delivery&rdquo; text, anything — and we&rsquo;ll set it up for you.
              </p>
            </div>

            <textarea
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              maxLength={300}
              className="w-full h-28 p-4 text-xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
              placeholder="e.g. Someone calling to say I won a prize but need to pay a fee to claim it"
            />

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => generateScenario('custom')}
                disabled={isGenerating || !customDescription.trim()}
                className="flex-1 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xl font-bold py-4 rounded-lg"
              >
                {isGenerating ? 'Setting it up…' : 'Practice This Scenario'}
              </button>
              <button
                onClick={() => generateScenario('random')}
                disabled={isGenerating}
                className="bg-slate-200 hover:bg-slate-300 disabled:opacity-60 text-slate-900 text-xl font-bold py-4 px-6 rounded-lg"
              >
                {isGenerating ? 'Thinking…' : '🎲 Surprise Me'}
              </button>
            </div>
          </section>
        </>
      ) : debrief ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-8 shadow-md">
          <div className="text-center space-y-4 border-b-2 border-slate-200 pb-8">
            <h2 className="text-4xl font-bold text-slate-900">Practice Finished</h2>
            <p className="text-2xl">{debrief.overallFeedback}</p>
            {typeof debrief.scenariosCompleted === 'number' && (
              <p className="text-xl text-blue-800 font-bold">
                You&rsquo;ve now completed {debrief.scenariosCompleted} practice {debrief.scenariosCompleted === 1 ? 'scenario' : 'scenarios'}.
              </p>
            )}
          </div>

          {(debrief.recognizedTactics?.length > 0 || debrief.missedCues?.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {debrief.recognizedTactics?.length > 0 && (
                <div className="bg-green-50 border-2 border-green-200 rounded-lg p-5">
                  <h3 className="text-xl font-bold text-green-800 mb-2">You caught</h3>
                  <ul className="text-lg space-y-1">
                    {debrief.recognizedTactics.map((t, i) => <li key={i}>✓ {t}</li>)}
                  </ul>
                </div>
              )}
              {debrief.missedCues?.length > 0 && (
                <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-5">
                  <h3 className="text-xl font-bold text-yellow-800 mb-2">Worth watching for next time</h3>
                  <ul className="text-lg space-y-1">
                    {debrief.missedCues.map((t, i) => <li key={i}>• {t}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="space-y-6 pt-2">
            <h3 className="text-3xl font-bold text-center">Conversation Review</h3>
            <div className="space-y-6">
              {debrief.replay?.map((msg, index) => (
                <div key={index} className="bg-slate-100 border border-slate-300 p-6 rounded-lg">
                  <p className="text-base font-bold text-slate-500 mb-1">{msg.role === 'user' ? 'You said' : 'They said'}</p>
                  <p className="text-2xl mb-4">&ldquo;{msg.content}&rdquo;</p>
                  {msg.tacticUsed && msg.tacticUsed !== 'None' && (
                    <p className="text-lg font-bold text-blue-800 mb-1">Tactic: {msg.tacticUsed}</p>
                  )}
                  <div className="bg-white p-4 rounded-lg border border-slate-200 text-xl">
                    <span className="font-bold">Analysis:</span> {msg.explanation}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={reset}
            className="w-full bg-blue-700 hover:bg-blue-800 text-white text-2xl font-bold py-6 rounded-xl mt-4"
          >
            Choose Another Scenario
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl h-[600px] flex flex-col shadow-md">
            <div className="bg-slate-200 p-4 border-b border-slate-300 text-center">
              <span className="font-bold text-xl">{scenario.title}</span>
              <span className="block text-sm text-slate-600">Practice only — this is a simulation</span>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.map((msg, index) => (
                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-5 rounded-xl text-2xl ${msg.role === 'user' ? 'bg-blue-700 text-white' : 'bg-slate-200 text-black'}`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-200 text-slate-600 p-5 rounded-xl text-2xl animate-pulse">Typing…</div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-300 flex flex-col sm:flex-row gap-4">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type your reply here…"
                disabled={isTyping || isDebriefing}
                className="flex-1 p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-700 outline-none"
              />
              <button
                onClick={handleSend}
                disabled={isTyping || isDebriefing || !inputText.trim()}
                className="bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white px-8 py-4 rounded-lg text-2xl font-bold"
              >
                Send
              </button>
            </div>
          </section>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={reset}
              className="bg-slate-200 hover:bg-slate-300 text-slate-900 text-xl font-bold py-6 px-6 rounded-xl"
            >
              Exit Practice
            </button>
            <button
              onClick={handleDebrief}
              disabled={isTyping || isDebriefing || messages.length < 2}
              className="flex-1 bg-blue-800 hover:bg-blue-900 disabled:bg-slate-300 disabled:text-slate-500 text-white text-2xl font-bold py-6 rounded-xl shadow-sm"
            >
              {isDebriefing ? 'Analyzing…' : 'Finish & See How I Did'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}