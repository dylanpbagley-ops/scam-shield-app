import { getCurrentSession } from './auth';
import { getSessionId, getOrCreateSessionId } from './session';

export type Identity = { userId: number | null; sessionId: string | null; name: string | null };

/**
 * Logged-in users are identified by their account. Guests are identified by
 * an anonymous cookie so the analyzer, practice studio, and Scam Resistance
 * Score still work without an account — set createSessionIfMissing=true on
 * routes that record activity, and leave it false on read-only routes so a
 * simple status check doesn't hand out a cookie for no reason.
 */
export async function getIdentity(createSessionIfMissing = false): Promise<Identity> {
  const session = await getCurrentSession();
  if (session) return { userId: session.userId, sessionId: null, name: session.name };

  const sessionId = createSessionIfMissing ? await getOrCreateSessionId() : await getSessionId();
  return { userId: null, sessionId, name: null };
}
