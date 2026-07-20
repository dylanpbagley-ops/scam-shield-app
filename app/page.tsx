import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import Button from './components/ui/Button';
import Card from './components/ui/Card';

export default async function WelcomePage() {
  // Returning, logged-in visitors don't need the mission pitch every time —
  // send them straight to the tool.
  const session = await getCurrentSession();
  if (session) redirect('/check');

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <HeroBackdrop />
        <div className="relative max-w-3xl mx-auto px-6 pt-16 pb-14 md:pt-24 md:pb-20 text-center space-y-8">
          <h1 className="animate-reveal-up font-display text-2xl md:text-display font-medium leading-[1.08] tracking-[-0.02em] text-ink">
            Before you respond to anything urgent,
            <span className="block text-primary italic">check here first.</span>
          </h1>
          <p className="animate-reveal-up stagger-1 text-md md:text-lg text-muted-strong max-w-2xl mx-auto leading-snug">
            Scam Shield spots pressure tactics in messages and calls, lets you practice
            recognizing them, and brings in someone you trust for a second opinion.
          </p>

          <div className="animate-reveal-up stagger-2 flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Button href="/signup" size="lg">Create a Free Account</Button>
            <Button href="/login" variant="secondary" size="lg">Log In</Button>
          </div>

          <Link
            href="/check"
            transitionTypes={['nav']}
            className="animate-reveal-up stagger-3 inline-block text-md font-semibold text-primary underline decoration-2 underline-offset-4 hover:text-primary-hover pt-2 transition-colors duration-200"
          >
            Just want to check a message right now? Go ahead, no account needed →
          </Link>
        </div>
      </section>

      {/* Stats band — the one deliberate full-bleed committed-color moment.
          Below the fold, so its reveal is tied to scroll position (see
          .scroll-reveal / animation-timeline: view() in globals.css)
          rather than firing on page load like the hero above. */}
      <section className="bg-primary text-primary-text">
        <div className="max-w-3xl mx-auto px-6 py-14 text-center space-y-3">
          <p className="animate-reveal-up scroll-reveal font-display text-2xl md:text-[3.25rem] font-medium">$7.7 billion</p>
          <p className="animate-reveal-up scroll-reveal stagger-1 text-lg md:text-xl font-semibold max-w-xl mx-auto">
            lost by Americans 60 and older to fraud in 2025, up 60% in a single year.
          </p>
          <p className="animate-reveal-up scroll-reveal stagger-2 text-sm opacity-80">Source: FBI Internet Crime Complaint Center, 2025 Annual Report</p>
          <p className="animate-reveal-up scroll-reveal stagger-2 text-md opacity-90 max-w-xl mx-auto pt-3">
            Most fraud is never reported, so the real total is likely higher.
          </p>
        </div>
      </section>

      {/* What it does */}
      <section className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        <h2 className="animate-reveal-up scroll-reveal text-xl md:text-2xl font-bold text-center">Three simple ways to stay a step ahead</h2>
        <div className="grid gap-5">
          <FeatureCard
            icon={<SearchIcon />}
            title="Check a Message"
            description="Paste in a text or email, or describe a call. Get a plain-language answer: is this safe, or does it look like a scam?"
            delay="stagger-1"
          />
          <FeatureCard
            icon={<ChatIcon />}
            title="Practice Studio"
            description="Have a safe practice conversation with a simulated scammer, then see exactly which pressure tactics they used and how you handled them."
            delay="stagger-2"
          />
          <FeatureCard
            icon={<HandshakeIcon />}
            title="Get a Second Opinion"
            description="Loop in someone you trust with one tap, whenever you want another set of eyes before you respond to anything."
            delay="stagger-3"
          />
        </div>
      </section>

      {/* Research credibility */}
      <section className="bg-surface border-y border-border-subtle">
        <div className="max-w-3xl mx-auto px-6 py-14 space-y-4">
          <h2 className="animate-reveal-up scroll-reveal text-xl font-bold text-center">Why the Practice Studio works</h2>
          <p className="animate-reveal-up scroll-reveal stagger-1 text-md md:text-lg text-muted-strong leading-relaxed max-w-2xl mx-auto text-center">
            Researchers at the University of Cambridge found that a safe, weakened
            &ldquo;dose&rdquo; of a manipulation tactic builds lasting resistance to it,
            even against a scam you&rsquo;ve never seen before. That&rsquo;s the idea here:
            practice isn&rsquo;t a script to memorize, it&rsquo;s a pattern to recognize.
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-3xl mx-auto px-6 py-16 text-center space-y-6">
        <h2 className="animate-reveal-up scroll-reveal text-xl md:text-2xl font-bold">Ready to take a look?</h2>
        <div className="animate-reveal-up scroll-reveal stagger-1 flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Button href="/signup" size="lg">Create a Free Account</Button>
          <Button href="/login" variant="secondary" size="lg">Log In</Button>
        </div>
        <p className="animate-reveal-up scroll-reveal stagger-2 text-sm text-muted">No pressure, no jargon. You can always check a message without an account.</p>
      </section>
    </main>
  );
}

function FeatureCard({ icon, title, description, delay }: { icon: React.ReactNode; title: string; description: string; delay: string }) {
  return (
    <Card interactive className={`animate-reveal-up scroll-reveal ${delay} flex gap-5 items-start`}>
      <span className="shrink-0 grid place-items-center w-14 h-14 rounded-full bg-accent-tint text-accent-text" aria-hidden="true">
        {icon}
      </span>
      <div className="space-y-1">
        <h3 className="font-display text-lg font-medium text-primary">{title}</h3>
        <p className="text-md text-muted-strong leading-snug">{description}</p>
      </div>
    </Card>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M20 20l-4.35-4.35" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5h16v10H8l-4 4V5Z" />
    </svg>
  );
}

function HandshakeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 13l4-3.5a2 2 0 0 1 2.4-.1L11 11" />
      <path d="M22 13l-4-3.5a2 2 0 0 0-2.4-.1L13 11l1.8 1.6a1.3 1.3 0 0 1-1.7 1.9L10.5 12.5" />
      <path d="M11 11l-2.5 2.3a1.3 1.3 0 0 0 1.7 1.9" />
      <path d="M9.3 15.3a1.3 1.3 0 0 0 1.8 1.8" />
    </svg>
  );
}

// A quiet, oversized rounded-badge silhouette behind the hero copy, echoing
// the app's own Logo mark. Pure CSS/SVG, no images to load.
function HeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-start justify-center overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 48 52"
        className="w-[520px] md:w-[760px] -translate-y-20 opacity-[0.05] text-primary"
        fill="currentColor"
      >
        <path d="M24 2c7 0 16 3 16 3v19c0 14-8 22.5-16 26.5C16 46.5 8 38 8 24V5s9-3 16-3Z" />
      </svg>
    </div>
  );
}
