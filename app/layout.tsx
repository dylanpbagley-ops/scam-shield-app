import type { Viewport } from 'next';
import { Figtree, Fraunces } from 'next/font/google';
import { ViewTransition } from 'react';
import './globals.css';
import { AuthProvider } from './providers/AuthProvider';
import NavBar from './components/NavBar';
import ServiceWorkerRegister from './components/ServiceWorkerRegister';

const figtree = Figtree({
  subsets: ['latin'],
  variable: '--font-figtree',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  style: ['normal', 'italic'],
  axes: ['opsz', 'SOFT'],
  display: 'swap',
});

export const metadata = {
  title: 'Scam Shield | Stay Safe Online',
  description: 'A simple tool to check suspicious messages and practice spotting scams.',
  appleWebApp: {
    title: 'Scam Shield',
    statusBarStyle: 'default' as const,
  },
};

// Both themes are real (light + dark), so the browser is free to pick
// either as the default UI chrome color — no more forcing colorScheme
// to a single value.
export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#080e12' },
  ],
};

// Runs before paint so a returning dark-mode user never sees a flash of
// the light theme while React hydrates. Kept tiny and inline on purpose.
const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem('scamshield-theme');
    var theme = stored === 'light' || stored === 'dark'
      ? stored
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${figtree.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-bg text-ink font-sans min-h-screen flex flex-col antialiased">
        <ServiceWorkerRegister />
        <AuthProvider>
          <NavBar />

          {/* Cross-route "living navigation": only reacts to Links/router
              calls tagged transitionTypes={['nav']} (see NavBar and the
              primary CTAs), so in-page state transitions elsewhere — like
              the Check/Practice reveal morphs — never trigger this. */}
          <ViewTransition
            enter={{ nav: 'page-in', default: 'none' }}
            exit={{ nav: 'page-out', default: 'none' }}
            default="none"
          >
            <div className="flex-1 w-full pb-12">
              {children}
            </div>
          </ViewTransition>
        </AuthProvider>
      </body>
    </html>
  );
}
