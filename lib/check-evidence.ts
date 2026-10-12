import { outputText } from './tool-input.ts';

// Require a real excerpt before displaying a model-generated warning sign.
// This checks the evidence exists; it cannot prove the interpretation is correct.
export function groundedWarningSigns(value: unknown, message: string): string[] {
  if (!Array.isArray(value)) return [];
  const results: string[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const observation = outputText(item.observation, 200);
    const evidence = typeof item.evidence === 'string' ? item.evidence.trim() : '';
    if (!observation || evidence.length < 4 || !message.includes(evidence)) continue;
    if (!results.includes(observation)) results.push(observation);
    if (results.length === 3) break;
  }
  return results;
}
