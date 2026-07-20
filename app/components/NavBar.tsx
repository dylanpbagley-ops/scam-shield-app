'use client';

import Link from 'next/link';
import { useAuth } from '@/app/providers/AuthProvider';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

export default function NavBar() {
  const { user, loading } = useAuth();

  return (
    <nav
      style={{ viewTransitionName: 'site-header' }}
      className="sticky top-0 z-30 bg-surface-raised shadow-xs border-b border-border-subtle"
    >
      <div className="max-w-3xl mx-auto px-6 py-3 flex flex-wrap justify-between items-center gap-4">
        <Link
          href="/"
          transitionTypes={['nav']}
          className="font-display text-xl font-medium tracking-tight text-ink hover:text-primary transition-colors duration-200 flex items-center gap-2.5"
        >
          <Logo className="w-8 h-8" />
          Scam Shield
        </Link>

        <div className="flex flex-wrap justify-center gap-2 sm:gap-3 items-center">
          <Link
            href="/check"
            transitionTypes={['nav']}
            className="text-md font-semibold text-muted-strong hover:text-primary px-3 py-2 rounded-full hover:bg-primary-tint transition-colors duration-200"
          >
            Check a Message
          </Link>
          <Link
            href="/practice"
            transitionTypes={['nav']}
            className="text-md font-semibold text-muted-strong hover:text-primary px-3 py-2 rounded-full hover:bg-primary-tint transition-colors duration-200"
          >
            Practice Studio
          </Link>

          {!loading && (
            user ? (
              <Link
                href="/account"
                transitionTypes={['nav']}
                className="text-md font-semibold text-muted-strong hover:text-primary px-3 py-2 rounded-full hover:bg-primary-tint transition-colors duration-200"
              >
                My Account
              </Link>
            ) : (
              <Link
                href="/login"
                transitionTypes={['nav']}
                className="text-md font-semibold bg-primary hover:bg-primary-hover text-primary-text px-5 py-2.5 rounded-full shadow-sm transition-all duration-200 active:scale-[0.97]"
              >
                Log In
              </Link>
            )
          )}

          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
