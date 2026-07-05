import nodemailer from 'nodemailer';

let cachedTransporter: nodemailer.Transporter | null | undefined;

function getTransporter(): nodemailer.Transporter | null {
  if (cachedTransporter !== undefined) return cachedTransporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    cachedTransporter = null;
    return null;
  }

  cachedTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return cachedTransporter;
}

const FROM_ADDRESS = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@scamshield.app';
// A proper display name (vs. a bare address) is a small, legitimate signal
// to spam filters that this is a deliberate, named sender rather than an
// anonymous bot — it doesn't fix deliverability on its own, but it's a real
// factor and costs nothing to set.
const FROM_HEADER = `"Scam Shield" <${FROM_ADDRESS}>`;

/**
 * Sends the "can you help me review this?" email to a trusted contact.
 * Returns true if an email was actually sent. If SMTP isn't configured, this
 * quietly returns false — the request is still saved and the share link
 * still works, the user (or the app) just needs another way to pass it
 * along (e.g. copying the link themselves).
 */
export async function sendSecondOpinionEmail(opts: {
  to: string;
  requesterName: string;
  messageText: string;
  tactics: string[];
  question: string | null;
  replyUrl: string;
}): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[notify] SMTP not configured — skipping email. Share this link instead: ${opts.replyUrl}`);
    return false;
  }

  const tacticsLine = opts.tactics.length ? opts.tactics.join(', ') : 'No major red flags were detected';
  const questionLine = opts.question ? `\n${opts.requesterName}'s question: "${opts.question}"\n` : '';
  const excerpt = opts.messageText.length > 500 ? `${opts.messageText.slice(0, 500)}…` : opts.messageText;

  try {
    await transporter.sendMail({
      from: FROM_HEADER,
      to: opts.to,
      subject: `Can you help ${opts.requesterName} review a suspicious message?`,
      text:
        `${opts.requesterName} asked for your opinion before responding to a message.\n\n` +
        `The message says:\n"${excerpt}"\n\n` +
        `Scam Shield flagged: ${tacticsLine}\n` +
        `${questionLine}\n` +
        `You can look it over and reply here, no account needed:\n${opts.replyUrl}\n`,
      html:
        `<p>${opts.requesterName} asked for your opinion before responding to a message.</p>` +
        `<p><strong>The message says:</strong><br/>"${escapeHtml(excerpt)}"</p>` +
        `<p><strong>Scam Shield flagged:</strong> ${escapeHtml(tacticsLine)}</p>` +
        (opts.question ? `<p><strong>${escapeHtml(opts.requesterName)}'s question:</strong> "${escapeHtml(opts.question)}"</p>` : '') +
        `<p><a href="${opts.replyUrl}">Click here to look it over and reply</a> — no account needed.</p>`,
    });
    return true;
  } catch (error) {
    // Without this, a real send failure (bad SMTP creds, provider rejection)
    // propagates up and gets swallowed by the route's generic catch-all,
    // indistinguishable from "SMTP not configured" — this makes the actual
    // cause visible in the logs instead of silently disappearing.
    console.error('[notify] Failed to send second-opinion email:', error);
    return false;
  }
}

/** The "I'm safe now" closing note, sent once the person marks a request resolved. */
export async function sendResolutionEmail(opts: { to: string; requesterName: string }): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) return false;

  try {
    await transporter.sendMail({
      from: FROM_HEADER,
      to: opts.to,
      subject: `${opts.requesterName} is all set now`,
      text: `Thanks for helping ${opts.requesterName} look over that message! They've let Scam Shield know everything is resolved.`,
      html: `<p>Thanks for helping ${escapeHtml(opts.requesterName)} look over that message! They've let Scam Shield know everything is resolved.</p>`,
    });
    return true;
  } catch (error) {
    console.error('[notify] Failed to send resolution email:', error);
    return false;
  }
}

/**
 * Sends the "reset your password" code — plain digits, not a link. A
 * "click here to reset your password" link from a brand-new sender is the
 * single most common phishing pattern there is, and Gmail's anti-phishing
 * filters are known to strip or defang exactly that kind of link even in
 * legitimate mail; a plain numeric code in the body is much less likely to
 * be touched. It also means the whole reset flow can stay inside the app —
 * the user never has to leave it to tap a link. Returns true if an email
 * was actually sent. If SMTP isn't configured, this quietly returns false
 * and logs the code instead, so local dev still works without real email.
 */
export async function sendPasswordResetEmail(opts: { to: string; code: string }): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[notify] SMTP not configured — skipping email. Use this code instead: ${opts.code}`);
    return false;
  }

  try {
    await transporter.sendMail({
      from: FROM_HEADER,
      to: opts.to,
      subject: 'Your Scam Shield reset code',
      text:
        `We got a request to reset your Scam Shield password.\n\n` +
        `Your code is: ${opts.code}\n\n` +
        `Enter it in the app to choose a new password. It works for 15 minutes.\n\n` +
        `If you didn't ask for this, you can safely ignore this email.`,
      html:
        `<p>We got a request to reset your Scam Shield password.</p>` +
        `<p style="font-size:32px;font-weight:bold;letter-spacing:4px;">${opts.code}</p>` +
        `<p>Enter this code in the app to choose a new password. It works for 15 minutes.</p>` +
        `<p>If you didn't ask for this, you can safely ignore this email.</p>`,
    });
    return true;
  } catch (error) {
    console.error('[notify] Failed to send password reset email:', error);
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
