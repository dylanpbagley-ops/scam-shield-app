import type { PracticeMessage } from './practice-types.ts';

const TAKEAWAY = 'Take a minute. Verify before acting.';
const NEXT_STEP = 'Check through a number, app, or website you already know is real before sharing information or sending money.';

export function buildPracticeReview(
  scenario: { legitimate: boolean; explanation: string },
  messages: PracticeMessage[],
  modelResult: Record<string, unknown>,
) {
  const excerpt = typeof modelResult.participantExcerpt === 'string'
    ? modelResult.participantExcerpt.trim() : '';
  const supported = excerpt.length >= 4 && excerpt.length <= 180 &&
    messages.some(message => message.role === 'user' && message.content.includes(excerpt));
  return {
    outcome: scenario.legitimate ? 'legitimate' : 'fraudulent',
    explanation: scenario.explanation,
    takeaway: TAKEAWAY,
    observation: supported
      ? `In your reply, you wrote: “${excerpt}”`
      : 'What would help you check who is contacting you before you act?',
    nextStep: NEXT_STEP,
  };
}
