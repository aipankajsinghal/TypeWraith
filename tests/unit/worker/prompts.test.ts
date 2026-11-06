import { describe, expect, it } from 'vitest';
import { buildMessages } from '../../../worker/src/prompts';

describe('prompts', () => {
  it('returns only replacement text for ai directives', () => {
    const [system, user] = buildMessages({
      directive: 'ai',
      instruction: 'tighten',
      text: 'a verbose paragraph',
      type: 'replace',
    });
    expect(system?.content).toContain('Return ONLY');
    expect(user?.content).toContain('Instruction: tighten');
    expect(user?.content).toContain('a verbose paragraph');
  });

  it('asks for a continuation with the requested word count for ghost', () => {
    const [, user] = buildMessages({
      directive: 'ghost',
      instruction: 'continue',
      text: 'ignored',
      context: 'the body so far',
      type: 'insert',
      words: 80,
    });
    expect(user?.content).toContain('80 words');
    expect(user?.content).toContain('the body so far');
  });
});
