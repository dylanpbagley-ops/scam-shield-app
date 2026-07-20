'use client';

import { useState, useRef, useEffect } from 'react';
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
  const resultRef = useRef<HTMLDivElement>(null);

  // Scroll the verdict into view the moment it lands — this is the single
  // highest-stakes moment in the product, and a static, unscrolled screen
  // after "Checking…" reads as "did this break?" instead of an answer.
  useEffect(() => {
    if (!result) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [result]);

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

  const handleAnalyze = async () => {
    if (!inputText.trim()) return;
    setIsAnalyzing(true);
    setResult(null);
    setErrorMsg('');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: inputText, inputType }),
      });

      const data = await response.json();
      if (response.ok) {
        setResult(data);
        setAnalyzedText(inputText.trim());
      } else {
        setErrorMsg(data.error || 'The analyzer encountered an error. Please try again.');
      }
    } catch {
      setErrorMsg('Failed to connect to the analyzer. Please check your connection and try again.');
    } finally {
      setIsAnalyzing(false);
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

      {/* Input */}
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
            onClick={handleAnalyze}
            disabled={isAnalyzing || !inputText.trim()}
            className="flex-1"
          >
            {isAnalyzing ? 'Checking…' : 'Check Message'}
          </Button>
        </div>
      </Card>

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
