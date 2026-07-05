import type { Viewport } from 'next';
import './globals.css';
import { AuthProvider } from './providers/AuthProvider';
import NavBar from './components/NavBar';
import ServiceWorkerRegister from './components/ServiceWorkerRegister';

export const metadata = {
  title: 'Scam Shield | Stay Safe Online',
  description: 'A simple tool to check suspicious messages and practice spotting scams.',
  appleWebApp: {
    title: 'Scam Shield',
    statusBarStyle: 'default' as const,
  },
};

// Explicitly light: without this, some browsers auto-invert pages that
// don't declare a color scheme, which turns white cards and readable text
// into an unreadable dark, low-contrast mess.
export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#ffffff',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-white text-slate-900 font-sans min-h-screen flex flex-col">
        <ServiceWorkerRegister />
        <AuthProvider>
          <NavBar />

          {/* The current page gets injected here */}
          <div className="flex-1 w-full pb-12">
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}