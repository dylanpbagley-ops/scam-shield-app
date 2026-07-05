// Shared by any route that builds a link meant to be opened outside the
// app itself (an email, a text message) — those need an absolute URL,
// unlike normal in-app navigation.
export function getAppUrl(request: Request): string {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  const origin = request.headers.get('origin');
  if (origin) return origin;
  return 'http://localhost:3000';
}
