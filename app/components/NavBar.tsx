'use client';

import Link from 'next/link';
import { useAuth } from '@/app/providers/AuthProvider';

export default function NavBar() {
  const { user, loading } = useAuth();

  return (
    <nav className="sticky top-0 z-10 bg-white shadow-md border-b-4 border-blue-700">
      <div className="max-w-3xl mx-auto px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
        <Link href="/" className="text-3xl font-black tracking-tight text-blue-800 hover:text-blue-900 transition-colors flex items-center gap-2">
          <span aria-hidden="true">🛡️</span> Scam Shield
        </Link>

        <div className="flex flex-wrap justify-center gap-4 sm:gap-8 items-center">
          <Link
            href="/check"
            className="text-xl font-bold text-slate-700 hover:text-blue-700 hover:underline underline-offset-8 decoration-4 transition-all"
          >
            Check a Message
          </Link>
          <Link
            href="/practice"
            className="text-xl font-bold text-slate-700 hover:text-blue-700 hover:underline underline-offset-8 decoration-4 transition-all"
          >
            Practice Studio
          </Link>

          {!loading && (
            user ? (
              <Link
                href="/account"
                className="text-xl font-bold text-slate-700 hover:text-blue-700 hover:underline underline-offset-8 decoration-4 transition-all"
              >
                My Account
              </Link>
            ) : (
              <Link
                href="/login"
                className="text-xl font-bold bg-blue-700 hover:bg-blue-800 text-white px-5 py-2 rounded-lg shadow-sm transition-colors"
              >
                Log In
              </Link>
            )
          )}
        </div>
      </div>
    </nav>
  );
}
