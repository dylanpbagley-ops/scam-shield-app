import { createClient, type Client } from '@libsql/client';
import { randomInt } from 'crypto';
import fs from 'fs';
import path from 'path';

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------
// Local development (and any host with a persistent disk) works out of the
// box with a SQLite file on disk — nothing to provision.
//
// Serverless hosts with a read-only/ephemeral filesystem (Vercel is the most
// common one for a Next.js app) can't write to a local file across requests.
// To move there, create a free database at https://turso.tech and set:
//   DATABASE_URL=libsql://<your-db>.turso.io
//   DATABASE_AUTH_TOKEN=<token>
// No code changes needed — same client, same queries, either way.
const DEFAULT_LOCAL_URL = 'file:./data/scamshield.db';

function ensureLocalFileDirExists(url: string) {
  if (!url.startsWith('file:')) return;
  const filePath = url.slice('file:'.length);
  const dir = path.dirname(filePath);
  if (dir && dir !== '.' && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const globalForDb = globalThis as unknown as {
  ssDbClient?: Client;
  ssDbReady?: Promise<void>;
};

function createDbClient(): Client {
  const url = process.env.DATABASE_URL || DEFAULT_LOCAL_URL;
  ensureLocalFileDirExists(url);
  return createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN,
    intMode: 'number', // IDs/counts/timestamps all fit safely as JS numbers here
  });
}

function getClient(): Client {
  if (!globalForDb.ssDbClient) {
    globalForDb.ssDbClient = createDbClient();
  }
  return globalForDb.ssDbClient;
}

// ---------------------------------------------------------------------------
// Schema (idempotent — safe to run on every boot)
// ---------------------------------------------------------------------------
const SCHEMA_STATEMENTS = [
  `PRAGMA foreign_keys = ON;`,
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE TABLE IF NOT EXISTS trusted_contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    relationship TEXT,
    email TEXT,
    phone TEXT,
    preferred_method TEXT NOT NULL DEFAULT 'email',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE TABLE IF NOT EXISTS second_opinion_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contact_id INTEGER NOT NULL REFERENCES trusted_contacts(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    message_text TEXT NOT NULL,
    ai_summary TEXT,
    question TEXT,
    status TEXT NOT NULL DEFAULT 'sent',
    contact_reply TEXT,
    outcome TEXT,
    email_sent INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    replied_at TEXT,
    resolved_at TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    session_id TEXT,
    input_type TEXT NOT NULL DEFAULT 'text',
    message_text TEXT NOT NULL,
    verdict TEXT NOT NULL,
    risk_level TEXT NOT NULL,
    why_this_matters TEXT,
    tactics TEXT,
    next_step TEXT,
    outcome TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE TABLE IF NOT EXISTS practice_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    session_id TEXT,
    scenario_title TEXT NOT NULL,
    scenario_source TEXT NOT NULL DEFAULT 'fixed',
    transcript TEXT NOT NULL,
    recognized_count INTEGER NOT NULL DEFAULT 0,
    missed_count INTEGER NOT NULL DEFAULT 0,
    score_awarded INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE TABLE IF NOT EXISTS identity_stats (
    identity_key TEXT PRIMARY KEY,
    confidence_score INTEGER NOT NULL DEFAULT 0,
    scenarios_completed INTEGER NOT NULL DEFAULT 0,
    checks_completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE TABLE IF NOT EXISTS usage_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    session_id TEXT,
    event_type TEXT NOT NULL,
    metadata TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  // Superseded password_reset_tokens (link-in-email) with a short numeric
  // code entered directly in the app — see createPasswordResetCode() below
  // for why. password_reset_tokens is kept (unused) rather than dropped,
  // matching how confidence_score/score_awarded were handled elsewhere in
  // this file: an unused column/table costs nothing, a migration risks more
  // than it's worth. Deliberately a separate table rather than reusing
  // password_reset_tokens: that table's token column is UNIQUE, which isn't
  // safe for short 6-digit codes (collisions across different users become
  // plausible over time), and a code's validity here is scoped to
  // (user_id, code) together rather than the code alone.
  `CREATE TABLE IF NOT EXISTS password_reset_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE INDEX IF NOT EXISTS idx_reset_codes_user ON password_reset_codes(user_id);`,
  `CREATE INDEX IF NOT EXISTS idx_checks_user ON checks(user_id);`,
  `CREATE INDEX IF NOT EXISTS idx_checks_session ON checks(session_id);`,
  `CREATE INDEX IF NOT EXISTS idx_practice_user ON practice_sessions(user_id);`,
  `CREATE INDEX IF NOT EXISTS idx_practice_session ON practice_sessions(session_id);`,
  `CREATE INDEX IF NOT EXISTS idx_contacts_user ON trusted_contacts(user_id);`,
  `CREATE INDEX IF NOT EXISTS idx_second_opinion_user ON second_opinion_requests(user_id);`,
  `CREATE INDEX IF NOT EXISTS idx_usage_events_type ON usage_events(event_type);`,
  `CREATE INDEX IF NOT EXISTS idx_reset_tokens_token ON password_reset_tokens(token);`,
];

// `CREATE TABLE IF NOT EXISTS` only helps on a brand-new database — it's a
// no-op against a table that already exists, so a column added to one of
// the statements above never actually appears on any database that's
// already been migrated once. This adds a column after the fact, safely
// skipping it if it's already there.
async function ensureColumn(client: Client, table: string, column: string, definition: string) {
  const info = await client.execute(`PRAGMA table_info(${table});`);
  const exists = info.rows.some((row) => row.name === column);
  if (!exists) {
    await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

async function migrate(client: Client) {
  for (const statement of SCHEMA_STATEMENTS) {
    await client.execute(statement);
  }
  await ensureColumn(client, 'checks', 'why_this_matters', 'TEXT');
}

export async function getDb(): Promise<Client> {
  const client = getClient();
  if (!globalForDb.ssDbReady) {
    globalForDb.ssDbReady = migrate(client);
  }
  await globalForDb.ssDbReady;
  return client;
}

// ---------------------------------------------------------------------------
// Small helpers shared by the data-access functions below
// ---------------------------------------------------------------------------
export function identityKeyFor(userId: number | null, sessionId: string | null): string {
  if (userId) return `user:${userId}`;
  return `session:${sessionId || 'anonymous'}`;
}

function toNumber(id: bigint | number | undefined): number {
  return typeof id === 'bigint' ? Number(id) : id ?? 0;
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
export type User = { id: number; name: string; email: string; password_hash: string; created_at: string };

export async function createUser(name: string, email: string, passwordHash: string): Promise<User> {
  const db = await getDb();
  const result = await db.execute({
    sql: `INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)`,
    args: [name, email.toLowerCase(), passwordHash],
  });
  const id = toNumber(result.lastInsertRowid);
  return { id, name, email: email.toLowerCase(), password_hash: passwordHash, created_at: new Date().toISOString() };
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT * FROM users WHERE email = ? LIMIT 1`,
    args: [email.toLowerCase()],
  });
  return (result.rows[0] as unknown as User) || null;
}

export async function getUserById(id: number): Promise<User | null> {
  const db = await getDb();
  const result = await db.execute({ sql: `SELECT * FROM users WHERE id = ? LIMIT 1`, args: [id] });
  return (result.rows[0] as unknown as User) || null;
}

export async function updateUserPassword(userId: number, passwordHash: string): Promise<void> {
  const db = await getDb();
  await db.execute({ sql: `UPDATE users SET password_hash = ? WHERE id = ?`, args: [passwordHash, userId] });
}

// ---------------------------------------------------------------------------
// Trusted contacts
// ---------------------------------------------------------------------------
export type TrustedContact = {
  id: number;
  user_id: number;
  name: string;
  relationship: string | null;
  email: string | null;
  phone: string | null;
  preferred_method: string;
  created_at: string;
};

export async function listTrustedContacts(userId: number): Promise<TrustedContact[]> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT * FROM trusted_contacts WHERE user_id = ? ORDER BY created_at ASC`,
    args: [userId],
  });
  return result.rows as unknown as TrustedContact[];
}

export async function createTrustedContact(
  userId: number,
  data: { name: string; relationship?: string; email?: string; phone?: string; preferredMethod?: string }
): Promise<TrustedContact> {
  const db = await getDb();
  const preferredMethod = data.preferredMethod || 'email';
  const result = await db.execute({
    sql: `INSERT INTO trusted_contacts (user_id, name, relationship, email, phone, preferred_method) VALUES (?, ?, ?, ?, ?, ?)`,
    args: [userId, data.name, data.relationship || null, data.email || null, data.phone || null, preferredMethod],
  });
  return {
    id: toNumber(result.lastInsertRowid),
    user_id: userId,
    name: data.name,
    relationship: data.relationship || null,
    email: data.email || null,
    phone: data.phone || null,
    preferred_method: preferredMethod,
    created_at: new Date().toISOString(),
  };
}

export async function getTrustedContact(id: number, userId: number): Promise<TrustedContact | null> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT * FROM trusted_contacts WHERE id = ? AND user_id = ? LIMIT 1`,
    args: [id, userId],
  });
  return (result.rows[0] as unknown as TrustedContact) || null;
}

export async function deleteTrustedContact(id: number, userId: number): Promise<boolean> {
  const db = await getDb();
  const result = await db.execute({
    sql: `DELETE FROM trusted_contacts WHERE id = ? AND user_id = ?`,
    args: [id, userId],
  });
  return result.rowsAffected > 0;
}

// ---------------------------------------------------------------------------
// Second opinion requests
// ---------------------------------------------------------------------------
export type SecondOpinionRequest = {
  id: number;
  user_id: number;
  contact_id: number;
  token: string;
  message_text: string;
  ai_summary: string | null;
  question: string | null;
  status: string;
  contact_reply: string | null;
  outcome: string | null;
  email_sent: number;
  created_at: string;
  replied_at: string | null;
  resolved_at: string | null;
};

export async function createSecondOpinionRequest(data: {
  userId: number;
  contactId: number;
  token: string;
  messageText: string;
  aiSummary: string;
  question: string | null;
  emailSent: boolean;
}): Promise<SecondOpinionRequest> {
  const db = await getDb();
  const result = await db.execute({
    sql: `INSERT INTO second_opinion_requests (user_id, contact_id, token, message_text, ai_summary, question, email_sent) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [data.userId, data.contactId, data.token, data.messageText, data.aiSummary, data.question, data.emailSent ? 1 : 0],
  });
  return {
    id: toNumber(result.lastInsertRowid),
    user_id: data.userId,
    contact_id: data.contactId,
    token: data.token,
    message_text: data.messageText,
    ai_summary: data.aiSummary,
    question: data.question,
    status: 'sent',
    contact_reply: null,
    outcome: null,
    email_sent: data.emailSent ? 1 : 0,
    created_at: new Date().toISOString(),
    replied_at: null,
    resolved_at: null,
  };
}

export async function listSecondOpinionsForUser(userId: number) {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT r.*, c.name as contact_name, c.email as contact_email, c.phone as contact_phone
          FROM second_opinion_requests r
          JOIN trusted_contacts c ON c.id = r.contact_id
          WHERE r.user_id = ? ORDER BY r.created_at DESC`,
    args: [userId],
  });
  return result.rows;
}

export async function getSecondOpinionByToken(token: string) {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT r.*, c.name as contact_name, c.email as contact_email, c.phone as contact_phone
          FROM second_opinion_requests r
          JOIN trusted_contacts c ON c.id = r.contact_id
          WHERE r.token = ? LIMIT 1`,
    args: [token],
  });
  return result.rows[0] || null;
}

export async function replyToSecondOpinionByToken(token: string, reply: string): Promise<boolean> {
  const db = await getDb();
  const result = await db.execute({
    sql: `UPDATE second_opinion_requests SET contact_reply = ?, status = 'replied', replied_at = datetime('now') WHERE token = ?`,
    args: [reply, token],
  });
  return result.rowsAffected > 0;
}

export async function resolveSecondOpinion(id: number, userId: number, outcome: string | null): Promise<boolean> {
  const db = await getDb();
  const result = await db.execute({
    sql: `UPDATE second_opinion_requests SET status = 'resolved', outcome = ?, resolved_at = datetime('now') WHERE id = ? AND user_id = ?`,
    args: [outcome, id, userId],
  });
  return result.rowsAffected > 0;
}

// ---------------------------------------------------------------------------
// Checks (message analyzer history)
// ---------------------------------------------------------------------------
export async function recordCheck(data: {
  userId: number | null;
  sessionId: string | null;
  inputType: 'text' | 'photo';
  messageText: string;
  verdict: string;
  riskLevel: string;
  whyThisMatters?: string | null;
  tactics: Record<string, number>;
  nextStep: string;
}): Promise<number> {
  const db = await getDb();
  const result = await db.execute({
    sql: `INSERT INTO checks (user_id, session_id, input_type, message_text, verdict, risk_level, why_this_matters, tactics, next_step) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      data.userId,
      data.sessionId,
      data.inputType,
      data.messageText.slice(0, 5000),
      data.verdict,
      data.riskLevel,
      data.whyThisMatters ?? null,
      JSON.stringify(data.tactics),
      data.nextStep,
    ],
  });
  const checkId = toNumber(result.lastInsertRowid);

  const key = identityKeyFor(data.userId, data.sessionId);
  await db.execute({
    sql: `INSERT INTO identity_stats (identity_key, checks_completed, updated_at)
          VALUES (?, 1, datetime('now'))
          ON CONFLICT(identity_key) DO UPDATE SET
            checks_completed = checks_completed + 1,
            updated_at = datetime('now')`,
    args: [key],
  });

  return checkId;
}

export async function listChecksForIdentity(userId: number | null, sessionId: string | null, limit = 50) {
  const db = await getDb();
  if (userId) {
    const result = await db.execute({
      sql: `SELECT * FROM checks WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
      args: [userId, limit],
    });
    return result.rows;
  }
  const result = await db.execute({
    sql: `SELECT * FROM checks WHERE session_id = ? ORDER BY created_at DESC LIMIT ?`,
    args: [sessionId, limit],
  });
  return result.rows;
}

export async function setCheckOutcome(checkId: number, identity: { userId: number | null; sessionId: string | null }, outcome: string) {
  const db = await getDb();
  const ownerClause = identity.userId ? `user_id = ?` : `session_id = ?`;
  const ownerValue = identity.userId ?? identity.sessionId;
  const result = await db.execute({
    sql: `UPDATE checks SET outcome = ? WHERE id = ? AND ${ownerClause}`,
    args: [outcome, checkId, ownerValue],
  });
  return result.rowsAffected > 0;
}

// ---------------------------------------------------------------------------
// Practice sessions
// ---------------------------------------------------------------------------
export async function recordPracticeSession(data: {
  userId: number | null;
  sessionId: string | null;
  scenarioTitle: string;
  scenarioSource: 'fixed' | 'custom' | 'random';
  transcript: unknown;
  recognizedCount: number;
  missedCount: number;
}): Promise<{ scenariosCompleted: number }> {
  const db = await getDb();

  await db.execute({
    // score_awarded is kept in the schema but no longer meaningful — nothing
    // reads it for display anymore, so it's just written as 0.
    sql: `INSERT INTO practice_sessions (user_id, session_id, scenario_title, scenario_source, transcript, recognized_count, missed_count, score_awarded) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      data.userId,
      data.sessionId,
      data.scenarioTitle,
      data.scenarioSource,
      JSON.stringify(data.transcript),
      data.recognizedCount,
      data.missedCount,
      0,
    ],
  });

  const key = identityKeyFor(data.userId, data.sessionId);
  await db.execute({
    sql: `INSERT INTO identity_stats (identity_key, scenarios_completed, updated_at)
          VALUES (?, 1, datetime('now'))
          ON CONFLICT(identity_key) DO UPDATE SET
            scenarios_completed = scenarios_completed + 1,
            updated_at = datetime('now')`,
    args: [key],
  });

  const statsResult = await db.execute({
    sql: `SELECT scenarios_completed FROM identity_stats WHERE identity_key = ?`,
    args: [key],
  });
  const scenariosCompleted = (statsResult.rows[0]?.scenarios_completed as number) ?? 1;

  return { scenariosCompleted };
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------
export type IdentityStats = {
  scenariosCompleted: number;
  checksCompleted: number;
};

export async function getStatsForIdentity(userId: number | null, sessionId: string | null): Promise<IdentityStats> {
  const db = await getDb();
  const key = identityKeyFor(userId, sessionId);
  const result = await db.execute({ sql: `SELECT * FROM identity_stats WHERE identity_key = ?`, args: [key] });
  const row = result.rows[0];
  if (!row) return { scenariosCompleted: 0, checksCompleted: 0 };
  return {
    scenariosCompleted: row.scenarios_completed as number,
    checksCompleted: row.checks_completed as number,
  };
}

// Folds an anonymous session's history and score into a newly authenticated
// user account, so nobody loses progress just because they created an
// account after already using the app as a guest.
export async function claimAnonymousSession(userId: number, sessionId: string) {
  const db = await getDb();
  const sessionKey = identityKeyFor(null, sessionId);
  const userKey = identityKeyFor(userId, null);

  await db.execute({ sql: `UPDATE checks SET user_id = ?, session_id = NULL WHERE session_id = ?`, args: [userId, sessionId] });
  await db.execute({ sql: `UPDATE practice_sessions SET user_id = ?, session_id = NULL WHERE session_id = ?`, args: [userId, sessionId] });
  await db.execute({ sql: `UPDATE usage_events SET user_id = ?, session_id = NULL WHERE session_id = ?`, args: [userId, sessionId] });

  const sessionStats = await db.execute({ sql: `SELECT * FROM identity_stats WHERE identity_key = ?`, args: [sessionKey] });
  const s = sessionStats.rows[0];
  if (s) {
    await db.execute({
      sql: `INSERT INTO identity_stats (identity_key, scenarios_completed, checks_completed, updated_at)
            VALUES (?, ?, ?, datetime('now'))
            ON CONFLICT(identity_key) DO UPDATE SET
              scenarios_completed = scenarios_completed + excluded.scenarios_completed,
              checks_completed = checks_completed + excluded.checks_completed,
              updated_at = datetime('now')`,
      args: [userKey, s.scenarios_completed as number, s.checks_completed as number],
    });
    await db.execute({ sql: `DELETE FROM identity_stats WHERE identity_key = ?`, args: [sessionKey] });
  }
}

// ---------------------------------------------------------------------------
// Usage analytics
// ---------------------------------------------------------------------------
export async function logUsageEvent(data: {
  userId: number | null;
  sessionId: string | null;
  eventType: string;
  metadata?: Record<string, unknown>;
}) {
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO usage_events (user_id, session_id, event_type, metadata) VALUES (?, ?, ?, ?)`,
    args: [data.userId, data.sessionId, data.eventType, data.metadata ? JSON.stringify(data.metadata) : null],
  });
}

// ---------------------------------------------------------------------------
// Password reset codes
// ---------------------------------------------------------------------------
// A short numeric code entered directly in the app, instead of a link sent
// by email — see the comment on the password_reset_codes CREATE TABLE
// statement above for why. Validity is scoped to (user_id, code) together,
// not the code alone, since codes aren't globally unique.
export type PasswordResetCode = {
  id: number;
  user_id: number;
  code: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
};

export async function createPasswordResetCode(userId: number): Promise<{ code: string; expiresAt: string }> {
  const db = await getDb();
  const code = randomInt(100000, 1000000).toString();
  await db.execute({
    sql: `INSERT INTO password_reset_codes (user_id, code, expires_at) VALUES (?, ?, datetime('now', '+15 minutes'))`,
    args: [userId, code],
  });
  const result = await db.execute({
    sql: `SELECT expires_at FROM password_reset_codes WHERE user_id = ? AND code = ? ORDER BY id DESC LIMIT 1`,
    args: [userId, code],
  });
  return { code, expiresAt: result.rows[0]?.expires_at as string };
}

export async function getValidPasswordResetCode(userId: number, code: string): Promise<PasswordResetCode | null> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT * FROM password_reset_codes WHERE user_id = ? AND code = ? AND used_at IS NULL AND expires_at > datetime('now') ORDER BY id DESC LIMIT 1`,
    args: [userId, code],
  });
  return (result.rows[0] as unknown as PasswordResetCode) || null;
}

export async function markPasswordResetCodeUsed(id: number): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: `UPDATE password_reset_codes SET used_at = datetime('now') WHERE id = ?`,
    args: [id],
  });
}

// ---------------------------------------------------------------------------
// Data export / account deletion
// ---------------------------------------------------------------------------
export async function exportUserData(userId: number) {
  const db = await getDb();
  const [user, contacts, checks, practiceSessions, secondOpinions] = await Promise.all([
    db.execute({ sql: `SELECT id, name, email, created_at FROM users WHERE id = ?`, args: [userId] }),
    db.execute({ sql: `SELECT * FROM trusted_contacts WHERE user_id = ?`, args: [userId] }),
    db.execute({ sql: `SELECT * FROM checks WHERE user_id = ?`, args: [userId] }),
    db.execute({ sql: `SELECT * FROM practice_sessions WHERE user_id = ?`, args: [userId] }),
    db.execute({
      sql: `SELECT r.*, c.name as contact_name FROM second_opinion_requests r
            JOIN trusted_contacts c ON c.id = r.contact_id WHERE r.user_id = ?`,
      args: [userId],
    }),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    account: user.rows[0] || null,
    trustedContacts: contacts.rows,
    checks: checks.rows,
    practiceSessions: practiceSessions.rows,
    secondOpinionRequests: secondOpinions.rows,
  };
}

export async function deleteUserAccount(userId: number): Promise<boolean> {
  const db = await getDb();
  // trusted_contacts, second_opinion_requests, password_reset_tokens, and
  // password_reset_codes reference users with ON DELETE CASCADE (see
  // schema) — deleting the user
  // row cleans those up automatically. checks/practice_sessions/usage_events
  // use ON DELETE SET NULL, so those rows survive as anonymized history
  // rather than vanishing — that's intentional: aggregate usage stats in
  // /admin shouldn't silently lose historical counts just because one
  // account was deleted.
  const result = await db.execute({ sql: `DELETE FROM users WHERE id = ?`, args: [userId] });
  return result.rowsAffected > 0;
}

export async function getAdminSummary() {
  const db = await getDb();
  const [users, checks, practice, secondOpinions, eventsByType, dailyActivity] = await Promise.all([
    db.execute(`SELECT COUNT(*) as count FROM users`),
    db.execute(`SELECT COUNT(*) as count FROM checks`),
    db.execute(`SELECT COUNT(*) as count FROM practice_sessions`),
    db.execute(`SELECT COUNT(*) as count FROM second_opinion_requests`),
    db.execute(`SELECT event_type, COUNT(*) as count FROM usage_events GROUP BY event_type ORDER BY count DESC LIMIT 20`),
    db.execute(`SELECT date(created_at) as day, COUNT(*) as count FROM usage_events WHERE created_at >= datetime('now', '-14 days') GROUP BY day ORDER BY day ASC`),
  ]);
  return {
    totalUsers: users.rows[0]?.count as number,
    totalChecks: checks.rows[0]?.count as number,
    totalPracticeSessions: practice.rows[0]?.count as number,
    totalSecondOpinions: secondOpinions.rows[0]?.count as number,
    eventsByType: eventsByType.rows,
    dailyActivity: dailyActivity.rows,
  };
}
