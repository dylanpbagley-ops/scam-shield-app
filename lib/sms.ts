// `?body=` is the one variant that reliably prefills the native Messages
// app on both iOS and modern Android — other separators some older Android
// versions expect aren't worth chasing for what's a fallback delivery
// channel, not a critical path. The link is what matters, not the
// surrounding text, so the body stays short and well under SMS length limits.
export function buildSmsLink(phone: string, requesterName: string, shareUrl: string): string {
  const body = `${requesterName} asked for your opinion on a message — take a look here: ${shareUrl}`;
  return `sms:${phone}?body=${encodeURIComponent(body)}`;
}
