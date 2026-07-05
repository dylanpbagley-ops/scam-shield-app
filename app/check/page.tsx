'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Tesseract from 'tesseract.js';
import { RISK_STYLES, RISK_LABELS, type RiskLevel, type ManipulationProfile } from '@/lib/risk';
import SecondOpinionPanel from '@/app/components/SecondOpinionPanel';
import InstallAppBanner from '@/app/components/InstallAppBanner';

type AnalyzeResult = {
  verdict: string;
  riskLevel: RiskLevel;
  whyThisMatters: string | null;
  manipulationProfile: ManipulationProfile;
  nextStep: string;
  checkId?: number;
};

const OUTCOMES: { value: 'scam' | 'legitimate' | 'unsure'; label: string }[] = [
  { value: 'scam', label: 'It was a scam' },
  { value: 'legitimate', label: 'It was legitimate' },
  { value: 'unsure', label: "I'm still unsure" },
];

export default function CheckPage() {
  const [inputText, setInputText] = useState('');
  const [analyzedText, setAnalyzedText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [inputType, setInputType] = useState<'text' | 'photo'>('text');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [outcomeSaved, setOutcomeSaved] = useState(false);
  const [stats, setStats] = useState({ checksCompleted: 0, scenariosCompleted: 0 });

  // "During a call" live mode — see handleAnalyze's override param and
  // checkCallSoFar below for how this feeds the same analyzer/results UI.
  const [liveMode, setLiveMode] = useState(false);
  const [callEntries, setCallEntries] = useState<string[]>([]);
  const [currentEntry, setCurrentEntry] = useState('');

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      setStats({
        checksCompleted: data.stats?.checksCompleted ?? 0,
        scenariosCompleted: data.stats?.scenariosCompleted ?? 0,
      });
    } catch {
      // Non-fatal — the activity counts just show 0 until the next successful load.
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/stats');
        const data = await res.json();
        if (active) {
          setStats({
            checksCompleted: data.stats?.checksCompleted ?? 0,
            scenariosCompleted: data.stats?.scenariosCompleted ?? 0,
          });
        }
      } catch {
        // Non-fatal — the activity counts just show 0 until the next successful load.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtracting(true);
    setErrorMsg('');
    try {
      const { data: { text } } = await Tesseract.recognize(file, 'eng');
      setInputText(text.trim());
      setInputType('photo');
    } catch {
      setErrorMsg('Could not read that image. Please try typing the message instead.');
    } finally {
      setIsExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Accepts an optional override so the live-call mode can feed it the
  // joined transcript directly, instead of relying on setInputText() then
  // hoping React has flushed the state update before this reads it back.
  const handleAnalyze = async (overrideText?: string) => {
    const textToAnalyze = overrideText ?? inputText;
    if (!textToAnalyze.trim()) return;
    setIsAnalyzing(true);
    setResult(null);
    setOutcomeSaved(false);
    setErrorMsg('');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToAnalyze, inputType }),
      });

      const data = await response.json();
      if (response.ok) {
        setResult(data);
        setAnalyzedText(textToAnalyze.trim());
        loadStats();
      } else {
        setErrorMsg(data.error || 'The analyzer encountered an error. Please try again.');
      }
    } catch {
      setErrorMsg('Failed to connect to the analyzer. Please check your connection and try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addCallEntry = () => {
    if (!currentEntry.trim()) return;
    setCallEntries((prev) => [...prev, currentEntry.trim()]);
    setCurrentEntry('');
  };

  const checkCallSoFar = () => {
    handleAnalyze(callEntries.join('\n'));
  };

  const saveOutcome = async (outcome: 'scam' | 'legitimate' | 'unsure') => {
    if (!result?.checkId) return;
    try {
      await fetch(`/api/history/${result.checkId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outcome }),
      });
      setOutcomeSaved(true);
    } catch {
      // Silent — recording the outcome is a nice-to-have, not essential to the verdict.
    }
  };

  const styles = result ? RISK_STYLES[result.riskLevel] : null;
  const tacticEntries = result
    ? (Object.entries(result.manipulationProfile) as [keyof ManipulationProfile, number][])
        .filter(([, score]) => score >= 20)
    : [];

  return (
    <main className="max-w-3xl mx-auto space-y-8 p-4 md:p-8">
      <header className="text-center space-y-2 mb-4 pt-4">
        <h1 className="text-4xl md:text-5xl font-bold">Check a Suspicious Message</h1>
        <p className="text-xl text-slate-600">Paste it in below and we&rsquo;ll look it over together.</p>
      </header>

      <InstallAppBanner />

      {/* Activity counts — plain participation counts, not a synthesized score */}
      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md">
        <h2 className="text-2xl font-bold mb-4 text-center">Your Activity</h2>
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-4xl font-black text-blue-700">{stats.checksCompleted}</p>
            <p className="text-lg text-slate-600">Messages checked</p>
          </div>
          <div>
            <p className="text-4xl font-black text-blue-700">{stats.scenariosCompleted}</p>
            <p className="text-lg text-slate-600">Practice sessions</p>
          </div>
        </div>
      </section>

      {/* Live-call mode toggle */}
      <div className="flex justify-center">
        <button
          onClick={() => setLiveMode((v) => !v)}
          className="text-lg font-bold text-blue-800 underline underline-offset-4"
        >
          {liveMode ? '← Back to pasting a message' : "I'm on a call right now →"}
        </button>
      </div>

      {liveMode ? (
        /* During-a-call mode — short phrase-by-phrase entries instead of one
           paste box, since mid-call someone can't reconstruct clean prose.
           Red is a deliberate departure from the blue used everywhere else —
           it helps someone glancing at the screen mid-call orient instantly
           to "I'm in the live-call flow." */
        <section className="bg-white p-6 rounded-2xl border-2 border-red-300 shadow-md space-y-4">
          <h2 className="text-2xl font-bold">What is the caller saying?</h2>
          <p className="text-lg text-slate-600">
            Type what they just said, a bit at a time. We&rsquo;ll check it as you go.
          </p>

          <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 space-y-1">
            <p className="text-lg font-bold text-red-800">This isn&rsquo;t working? You can hang up right now.</p>
            <p className="text-base text-red-900">
              You can also report it directly: <strong>FTC</strong> reportfraud.ftc.gov ·{' '}
              <strong>FBI</strong> ic3.gov · <strong>AARP Fraud Watch</strong> 877-908-3360
            </p>
          </div>

          {callEntries.length > 0 && (
            <ul className="space-y-2">
              {callEntries.map((entry, i) => (
                <li key={i} className="text-xl bg-slate-50 border border-slate-200 rounded-lg p-3">
                  {entry}
                </li>
              ))}
            </ul>
          )}

          {errorMsg && (
            <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={currentEntry}
              onChange={(e) => setCurrentEntry(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCallEntry()}
              placeholder="e.g. They said my account will be frozen in an hour"
              className="flex-1 p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
            />
            <button
              onClick={addCallEntry}
              className="bg-slate-200 hover:bg-slate-300 text-slate-900 text-xl font-bold px-6 py-4 rounded-lg"
            >
              Add
            </button>
          </div>

          <button
            onClick={checkCallSoFar}
            disabled={callEntries.length === 0 || isAnalyzing}
            className="w-full bg-red-700 hover:bg-red-800 disabled:bg-slate-300 text-white text-2xl font-bold py-4 rounded-lg"
          >
            {isAnalyzing ? 'Checking…' : 'Check This Call Now'}
          </button>
        </section>
      ) : (
        /* Input */
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-6">
          <h2 className="text-2xl font-bold">Paste the message here:</h2>

          <textarea
            value={inputText}
            onChange={(e) => { setInputText(e.target.value); setInputType('text'); }}
            placeholder="Example: URGENT! Your bank account is locked. Verify now to avoid suspension…"
            className="w-full h-40 p-4 text-2xl border-2 border-slate-300 rounded-lg focus:border-blue-600 outline-none"
          />

          {errorMsg && (
            <div className="bg-red-100 text-red-800 p-4 rounded-lg text-lg font-bold">{errorMsg}</div>
          )}

          <div className="flex flex-col sm:flex-row gap-4">
            <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isExtracting}
              className="bg-slate-200 hover:bg-slate-300 text-slate-900 px-6 py-4 rounded-lg text-xl font-bold w-full sm:w-auto disabled:opacity-60"
            >
              {isExtracting ? 'Reading…' : 'Upload Photo'}
            </button>

            <button
              onClick={() => handleAnalyze()}
              disabled={isAnalyzing || !inputText.trim()}
              className="flex-1 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xl font-bold py-4 px-6 rounded-lg"
            >
              {isAnalyzing ? 'Checking…' : 'Check Message'}
            </button>
          </div>
        </section>
      )}

      {/* Results */}
      {result && styles && (
        <section className={`p-6 rounded-2xl border-2 space-y-6 ${styles.container}`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`text-white text-lg font-bold px-4 py-1 rounded-full ${styles.badge}`}>
              {RISK_LABELS[result.riskLevel]}
            </span>
          </div>
          <h3 className="text-4xl font-bold">{result.verdict}</h3>
          {result.whyThisMatters && (
            <p className="text-2xl font-medium">{result.whyThisMatters}</p>
          )}

          {tacticEntries.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-sm space-y-4 text-slate-900">
              <h4 className="font-bold text-2xl">Manipulation tactics we noticed:</h4>
              {tacticEntries.map(([tactic, score]) => (
                <div key={tactic} className="space-y-2">
                  <div className="flex justify-between text-xl font-bold capitalize">
                    <span>{tactic}</span>
                    <span>{score}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-4">
                    <div
                      className={`h-4 rounded-full ${score > 75 ? 'bg-red-600' : 'bg-yellow-500'}`}
                      style={{ width: `${score}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-slate-900">
            <h4 className="font-bold text-2xl mb-2">What to do next:</h4>
            <p className="text-2xl">{result.nextStep}</p>
          </div>

          {/* Get a Second Opinion — appears right where the reassurance is needed. */}
          <SecondOpinionPanel
            messageText={analyzedText}
            verdict={result.verdict}
            riskLevel={result.riskLevel}
            whyThisMatters={result.whyThisMatters}
            manipulationProfile={result.manipulationProfile}
          />

          {/* Outcome logging */}
          {result.checkId && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-slate-900 text-center space-y-3">
              {outcomeSaved ? (
                <p className="text-xl font-bold text-green-700">Thanks — noted in your history.</p>
              ) : (
                <>
                  <p className="text-xl font-bold">Once you know: what happened?</p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    {OUTCOMES.map((o) => (
                      <button
                        key={o.value}
                        onClick={() => saveOutcome(o.value)}
                        className="bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-lg font-bold px-5 py-3 rounded-lg"
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      )}

      {/* Reporting resources — surfaced for anyone who realizes they're an active target. */}
      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-3">
        <h2 className="text-2xl font-bold">If you think you&rsquo;re being targeted right now</h2>
        <p className="text-lg text-slate-700">You can report a scam directly to these free, official services:</p>
        <ul className="text-lg space-y-1">
          <li>• <strong>FTC:</strong> reportfraud.ftc.gov</li>
          <li>• <strong>FBI (online crime):</strong> ic3.gov</li>
          <li>• <strong>AARP Fraud Watch Helpline:</strong> 877-908-3360</li>
          <li>• <strong>FINRA Securities Helpline for Seniors:</strong> 844-574-3577</li>
        </ul>
      </section>

      {/* Practice CTA */}
      <section className="pt-2 pb-8">
        <Link href="/practice" className="block w-full bg-gradient-to-br from-blue-800 to-blue-950 hover:from-blue-900 hover:to-slate-950 text-white p-8 rounded-2xl text-center shadow-lg transition-colors">
          <h2 className="text-3xl font-bold mb-2">Go to Practice Studio</h2>
          <p className="text-xl">Practice spotting fake messages safely.</p>
        </Link>
      </section>
    </main>
  );
}
