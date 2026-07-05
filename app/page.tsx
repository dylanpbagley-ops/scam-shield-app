import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';

export default async function WelcomePage() {
  // Returning, logged-in visitors don't need the mission pitch every time —
  // send them straight to the tool.
  const session = await getCurrentSession();
  if (session) redirect('/check');

  return (
    <main className="text-slate-900">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <ShieldBackdrop />
        <div className="relative max-w-3xl mx-auto px-6 pt-16 pb-14 md:pt-24 md:pb-20 text-center space-y-8">
          <h1 className="text-4xl md:text-6xl font-black leading-tight tracking-tight">
            Before you respond to anything urgent —<br className="hidden md:block" /> check here first.
          </h1>
          <p className="text-2xl md:text-3xl text-slate-700 max-w-2xl mx-auto leading-snug">
            Scam Shield helps you spot pressure tactics in messages and calls, practice
            recognizing them safely, and bring in someone you trust for a second opinion.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Link
              href="/signup"
              className="w-full sm:w-auto bg-blue-700 hover:bg-blue-800 text-white text-2xl font-bold px-10 py-5 rounded-xl shadow-lg transition-colors"
            >
              Create a Free Account
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto bg-white hover:bg-slate-100 text-slate-900 text-2xl font-bold px-10 py-5 rounded-xl border-2 border-slate-300 transition-colors"
            >
              Log In
            </Link>
          </div>

          <Link href="/check" className="inline-block text-xl font-bold text-blue-800 underline underline-offset-4 hover:text-blue-900 pt-2">
            Just want to check a message right now? Go ahead, no account needed →
          </Link>
        </div>
      </section>

      {/* Stats band */}
      <section className="bg-gradient-to-br from-blue-800 to-blue-950 text-white">
        <div className="max-w-3xl mx-auto px-6 py-14 text-center space-y-3">
          <p className="text-5xl md:text-6xl font-black text-blue-300">$7.7 billion</p>
          <p className="text-2xl md:text-3xl font-bold max-w-xl mx-auto">
            lost by Americans 60 and older to fraud in 2025 — up 60% in a single year.
          </p>
          <p className="text-lg text-slate-300">Source: FBI Internet Crime Complaint Center, 2025 Annual Report</p>
          <p className="text-xl text-slate-200 max-w-xl mx-auto pt-3">
            And since most fraud is never even reported, the real total is almost certainly higher.
          </p>
        </div>
      </section>

      {/* What it does */}
      <section className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        <h2 className="text-3xl md:text-4xl font-bold text-center">Three simple ways to stay a step ahead</h2>
        <div className="grid gap-6">
          <FeatureCard
            emoji="🔍"
            title="Check a Message"
            description="Paste in a text or email, or describe a call. Get a plain-language answer — is this safe, or does it show signs of a scam?"
          />
          <FeatureCard
            emoji="🎭"
            title="Practice Studio"
            description="Have a safe practice conversation with a simulated scammer, then see exactly which pressure tactics they used and how you handled them."
          />
          <FeatureCard
            emoji="🤝"
            title="Get a Second Opinion"
            description="Loop in someone you trust with one tap, whenever you want another set of eyes before you respond to anything."
          />
        </div>
      </section>

      {/* Research credibility */}
      <section className="bg-white border-y-2 border-slate-200">
        <div className="max-w-3xl mx-auto px-6 py-14 space-y-4">
          <h2 className="text-3xl font-bold text-center">Why the Practice Studio works</h2>
          <p className="text-xl md:text-2xl text-slate-700 leading-relaxed max-w-2xl mx-auto text-center">
            Researchers at the University of Cambridge found that giving people a safe, weakened
            &ldquo;dose&rdquo; of a manipulation tactic ahead of time builds lasting resistance to
            it — even against a scam they&rsquo;ve never seen before. That&rsquo;s the idea behind
            practicing here: it&rsquo;s not a script to memorize, it&rsquo;s a pattern to recognize.
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-3xl mx-auto px-6 py-16 text-center space-y-6">
        <h2 className="text-3xl md:text-4xl font-bold">Ready to take a look?</h2>
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            href="/signup"
            className="w-full sm:w-auto bg-blue-700 hover:bg-blue-800 text-white text-2xl font-bold px-10 py-5 rounded-xl shadow-lg transition-colors"
          >
            Create a Free Account
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto bg-white hover:bg-slate-100 text-slate-900 text-2xl font-bold px-10 py-5 rounded-xl border-2 border-slate-300 transition-colors"
          >
            Log In
          </Link>
        </div>
        <p className="text-lg text-slate-500">No pressure, no jargon — and you can always just check a message without an account.</p>
      </section>
    </main>
  );
}

function FeatureCard({ emoji, title, description }: { emoji: string; title: string; description: string }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md hover:shadow-lg transition-shadow flex gap-5 items-start">
      <span className="text-5xl leading-none" aria-hidden="true">{emoji}</span>
      <div className="space-y-1">
        <h3 className="text-2xl font-bold text-blue-800">{title}</h3>
        <p className="text-xl text-slate-700 leading-snug">{description}</p>
      </div>
    </div>
  );
}

// A quiet, oversized shield silhouette behind the hero copy — a real graphic
// echo of the app's own mark rather than relying on the emoji glyph, which
// renders inconsistently across devices. Pure CSS/SVG, no images to load.
function ShieldBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-start justify-center overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 200 220"
        className="w-[600px] md:w-[900px] -translate-y-16 opacity-[0.07] text-blue-800"
        fill="currentColor"
      >
        <path d="M100 0 L190 35 V95 C190 150 150 195 100 220 C50 195 10 150 10 95 V35 Z" />
      </svg>
    </div>
  );
}
