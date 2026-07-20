'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Tesseract from 'tesseract.js';
import { RISK_STYLES, TACTIC_DEFINITIONS, type RiskLevel, type ManipulationProfile } from '@/lib/risk';
import { typeIntoState } from '@/lib/typewriter';
import SecondOpinionPanel from '@/app/components/SecondOpinionPanel';
import InstallAppBanner from '@/app/components/InstallAppBanner';
import RiskDial from '@/app/components/RiskDial';
import PageHeader from '@/app/components/ui/PageHeader';
import Card from '@/app/components/ui/Card';
import Button from '@/app/components/ui/Button';
import { TextArea } from '@/app/components/ui/TextField';
import VerdictBadge from '@/app/components/ui/VerdictBadge';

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

// The Web Speech API's SpeechRecognition isn't in TypeScript's DOM lib (it's
// a Chrome/Edge-only non-standard API), so it's typed minimally here — just
// the surface this page actually uses. Feature-detected at runtime; every
// other browser keeps the existing typed-entry flow untouched.
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export default function CheckPage() {
  const [inputText, setInputText] = useState('');
  const [analyzedText, setAnalyzedText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [inputType, setInputType] = useState<'text' | 'photo'>('text');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [ocrProgress, setOcrProgress] = useState(0);

  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [outcomeSaved, setOutcomeSaved] = useState(false);
  const [stats, setStats] = useState({ checksCompleted: 0, scenariosCompleted: 0 });
  const resultRef = useRef<HTMLDivElement>(null);

  // Scroll the verdict into view the moment it lands — this is the single
  // highest-stakes moment in the product, and a static, unscrolled screen
  // after "Checking…" reads as "did this break?" instead of an answer.
  useEffect(() => {
    if (!result) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [result]);

  // "During a call" live mode — see handleAnalyze's override param and
  // checkCallSoFar below for how this feeds the same analyzer/results UI.
  const [liveMode, setLiveMode] = useState(false);
  const [callEntries, setCallEntries] = useState<string[]>([]);
  const [currentEntry, setCurrentEntry] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setMicSupported(!!getSpeechRecognitionCtor());
  }, []);

  // Stop listening the moment the user leaves live-call mode, rather than
  // letting a recognition session keep running (and the mic light stay on)
  // in the background.
  useEffect(() => {
    if (!liveMode) {
      recognitionRef.current?.stop();
    }
  }, [liveMode]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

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

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setOcrProgress(0);
    setIsExtracting(true);
    setErrorMsg('');
    setInputText('');
    try {
      // The progress line sweeping down the image tracks Tesseract's own
      // recognition progress — a real signal, not a decorative timer.
      const { data: { text } } = await Tesseract.recognize(file, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') setOcrProgress(m.progress);
        },
      });
      setOcrProgress(1);
      setInputType('photo');
      await typeIntoState(text.trim(), setInputText);
    } catch {
      setErrorMsg('Could not read that image. Please try typing the message instead.');
    } finally {
      setIsExtracting(false);
      setImagePreview(null);
      URL.revokeObjectURL(previewUrl);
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

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const spoken = event.results[i];
        if (spoken.isFinal) {
          const transcript = spoken[0].transcript.trim();
          if (transcript) setCallEntries((prev) => [...prev, transcript]);
        }
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      setErrorMsg('Could not access the microphone. You can keep typing instead.');
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setErrorMsg('');
    recognition.start();
    setIsListening(true);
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
  const overallPressure = result ? Math.max(0, ...Object.values(result.manipulationProfile)) : 0;

  return (
    <main className="max-w-3xl mx-auto space-y-8 p-4 md:p-8">
      <PageHeader
        title="Check a Suspicious Message"
        subtitle="Paste it in below and we'll look it over together."
      />

      <InstallAppBanner />

      {/* Activity counts — plain participation counts, not a synthesized score */}
      <Card>
        <h2 className="text-lg font-bold mb-4 text-center">Your Activity</h2>
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-primary">{stats.checksCompleted}</p>
            <p className="text-md text-muted">Messages checked</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-primary">{stats.scenariosCompleted}</p>
            <p className="text-md text-muted">Practice sessions</p>
          </div>
        </div>
      </Card>

      {/* Live-call mode toggle */}
      <div className="flex justify-center">
        <button
          onClick={() => setLiveMode((v) => !v)}
          className="text-md font-semibold text-primary underline decoration-2 underline-offset-4 hover:text-primary-hover transition-colors duration-200 cursor-pointer"
        >
          {liveMode ? '← Back to pasting a message' : "I'm on a call right now →"}
        </button>
      </div>

      {liveMode ? (
        /* During-a-call mode — short phrase-by-phrase entries instead of one
           paste box, since mid-call someone can't reconstruct clean prose.
           A dedicated live-call accent border is a deliberate departure from
           the rest of the UI — it helps someone glancing at the screen
           mid-call orient instantly to "I'm in the live-call flow." */
        <Card className="animate-reveal-scale border-2 !border-danger space-y-4">
          <h2 className="text-lg font-bold">What is the caller saying?</h2>
          <p className="text-md text-muted-strong">
            {micSupported ? (
              <>Tap the mic and repeat what they just said, or type it a bit at a time. We&rsquo;ll check it as you go.</>
            ) : (
              <>Type what they just said, a bit at a time. We&rsquo;ll check it as you go.</>
            )}
          </p>

          <div className="bg-danger-bg border border-danger rounded-sm p-4 space-y-1">
            <p className="text-md font-bold text-danger-ink">This isn&rsquo;t working? You can hang up right now.</p>
            <p className="text-sm text-danger-ink">
              You can also report it directly: <strong>FTC</strong> reportfraud.ftc.gov ·{' '}
              <strong>FBI</strong> ic3.gov · <strong>AARP Fraud Watch</strong> 877-908-3360
            </p>
          </div>

          {callEntries.length > 0 && (
            <ul className="space-y-2">
              {callEntries.map((entry, i) => (
                <li key={i} className="animate-chat-in-left text-md bg-surface border border-border-subtle rounded-sm p-3">
                  {entry}
                </li>
              ))}
            </ul>
          )}

          {errorMsg && (
            <div className="bg-danger-bg text-danger-ink p-4 rounded-sm text-md font-bold">{errorMsg}</div>
          )}

          {micSupported && (
            <div className="flex justify-center">
              <Button
                onClick={toggleListening}
                variant={isListening ? 'danger' : 'secondary'}
                className="relative"
                aria-pressed={isListening}
              >
                {isListening && (
                  <span className="absolute inset-0 rounded-full bg-danger/50 animate-ping" aria-hidden="true" />
                )}
                <MicIcon className="w-5 h-5" />
                {isListening ? 'Listening… tap to stop' : 'Speak instead of typing'}
              </Button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={currentEntry}
              onChange={(e) => setCurrentEntry(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCallEntry()}
              placeholder="e.g. They said my account will be frozen in an hour"
              className="flex-1 p-4 text-lg bg-surface-raised border-2 border-border rounded-sm focus:border-primary outline-none transition-colors duration-200"
            />
            <Button onClick={addCallEntry} variant="secondary">Add</Button>
          </div>

          <Button
            onClick={checkCallSoFar}
            disabled={callEntries.length === 0 || isAnalyzing}
            variant="danger"
            className="w-full"
            size="lg"
          >
            {isAnalyzing ? 'Checking…' : 'Check This Call Now'}
          </Button>
        </Card>
      ) : (
        /* Input */
        <Card className="animate-reveal-scale space-y-6">
          <h2 className="text-lg font-bold">Paste the message here:</h2>

          {imagePreview && (
            <div className="animate-reveal-scale relative w-full max-h-72 overflow-hidden rounded-md border border-border-subtle bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- a transient local object-URL preview, not a served asset */}
              <img src={imagePreview} alt="Uploaded message, being scanned" className="block w-full h-auto max-h-72 object-contain" />
              <div
                className="absolute inset-x-0 bottom-0 bg-ink/55 backdrop-grayscale transition-[height] duration-150 ease-linear"
                style={{ height: `${100 - ocrProgress * 100}%` }}
              />
              <div
                className="absolute inset-x-0 h-0.5 bg-primary shadow-[0_0_10px_2px_var(--color-primary)] transition-[top] duration-150 ease-linear"
                style={{ top: `${ocrProgress * 100}%` }}
              />
              <p className="absolute bottom-2 right-3 text-sm font-bold text-white [text-shadow:0_1px_3px_rgb(0_0_0_/_0.6)]">
                Reading message… {Math.round(ocrProgress * 100)}%
              </p>
            </div>
          )}

          <TextArea
            value={inputText}
            onChange={(e) => { setInputText(e.target.value); setInputType('text'); }}
            placeholder="Example: URGENT! Your bank account is locked. Verify now to avoid suspension…"
            className="h-40"
          />

          {errorMsg && (
            <div className="bg-danger-bg text-danger-ink p-4 rounded-sm text-md font-bold">{errorMsg}</div>
          )}

          <div className="flex flex-col sm:flex-row gap-4">
            <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={isExtracting}
              variant="secondary"
              className="w-full sm:w-auto"
            >
              {isExtracting ? 'Reading…' : 'Upload Photo'}
            </Button>

            <Button
              onClick={() => handleAnalyze()}
              disabled={isAnalyzing || !inputText.trim()}
              className="flex-1"
            >
              {isAnalyzing ? 'Checking…' : 'Check Message'}
            </Button>
          </div>
        </Card>
      )}

      {/* Results */}
      {result && styles && (
        <section ref={resultRef} className={`animate-reveal-up p-6 rounded-lg border-2 space-y-6 ${styles.container}`}>
          <div className="flex flex-wrap items-center gap-3">
            <VerdictBadge level={result.riskLevel} />
          </div>
          <h3 className="font-display text-2xl font-medium">{result.verdict}</h3>
          {result.whyThisMatters && (
            <p className="text-lg font-medium">{result.whyThisMatters}</p>
          )}

          {tacticEntries.length > 0 && (
            <div className="bg-surface-raised p-6 rounded-md shadow-sm text-ink">
              <h4 className="font-bold text-md mb-4">Manipulation tactics we noticed:</h4>
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <RiskDial score={overallPressure} tone={result.riskLevel} />
                <ul className="flex-1 w-full space-y-3">
                  {tacticEntries.map(([tactic, score]) => (
                    <li key={tactic} className="border-b border-border-subtle last:border-b-0 pb-2 last:pb-0">
                      <div className="flex items-center justify-between gap-3 text-md">
                        <span className="font-semibold capitalize">{tactic}</span>
                        <span className={`font-bold px-2.5 py-0.5 rounded-full text-sm ${score > 75 ? 'bg-danger-bg text-danger-ink' : 'bg-caution-bg text-caution-ink'}`}>
                          {score}%
                        </span>
                      </div>
                      <p className="text-sm text-muted mt-0.5">{TACTIC_DEFINITIONS[tactic]}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="bg-surface-raised p-6 rounded-md border border-border-subtle shadow-sm text-ink">
            <h4 className="font-bold text-md mb-2">What to do next:</h4>
            <p className="text-lg">{result.nextStep}</p>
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
            <div className="bg-surface-raised p-6 rounded-md border border-border-subtle shadow-sm text-ink text-center space-y-3">
              {outcomeSaved ? (
                <p className="text-md font-bold text-safe-ink">Thanks, noted in your history.</p>
              ) : (
                <>
                  <p className="text-md font-bold">Once you know: what happened?</p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    {OUTCOMES.map((o) => (
                      <button
                        key={o.value}
                        onClick={() => saveOutcome(o.value)}
                        className="bg-surface hover:bg-primary-tint border-2 border-border text-sm font-bold px-5 py-3 rounded-full transition-colors duration-200 cursor-pointer"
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
      <Card className="space-y-3">
        <h2 className="text-lg font-bold">If you think you&rsquo;re being targeted right now</h2>
        <p className="text-md text-muted-strong">You can report a scam directly to these free, official services:</p>
        <ul className="text-md space-y-1 text-muted-strong">
          <li>• <strong className="text-ink">FTC:</strong> reportfraud.ftc.gov</li>
          <li>• <strong className="text-ink">FBI (online crime):</strong> ic3.gov</li>
          <li>• <strong className="text-ink">AARP Fraud Watch Helpline:</strong> 877-908-3360</li>
          <li>• <strong className="text-ink">FINRA Securities Helpline for Seniors:</strong> 844-574-3577</li>
        </ul>
      </Card>

      {/* Practice CTA */}
      <section className="pt-2 pb-8">
        <Link
          href="/practice"
          transitionTypes={['nav']}
          className="group block w-full bg-primary hover:bg-primary-hover text-primary-text p-8 rounded-lg text-center shadow-md hover:shadow-lg transition-all duration-200"
        >
          <h2 className="text-xl font-bold mb-2">Go to Practice Studio</h2>
          <p className="text-md">Practice spotting fake messages safely.</p>
        </Link>
      </section>
    </main>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  );
}
