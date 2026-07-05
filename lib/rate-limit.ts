// Deliberately simple: an in-memory sliding window, good enough for a
// single-instance Node deployment. It resets on redeploy/restart and does
// NOT share state across multiple server instances — if this app ever runs
// behind a multi-instance/serverless fleet, swap this for a shared store
// (e.g. Upstash Redis) using the same isRateLimited(key, limit, windowMs)
// signature so callers don't need to change.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();

  // Opportunistic cleanup so the map doesn't grow forever, without needing
  // a background timer (which doesn't play well with serverless runtimes).
  if (Math.random() < 0.01) {
    for (const [k, b] of buckets) {
      if (now > b.resetAt) buckets.delete(k);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  bucket.count += 1;
  return bucket.count > limit;
}

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || 'unknown';
}

export function rateLimitResponse() {
  return Response.json(
    { error: "You're sending requests a little too quickly. Please wait a moment and try again." },
    { status: 429 }
  );
}
