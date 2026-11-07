import type { CommandRegistry } from '../registry';

export function registerFindHandlers(registry: CommandRegistry): void {
  registry.register('find', () => ({
    kind: 'effect',
    effect: 'notice',
    payload: 'Find is P1 and not implemented yet.',
  }));
  registry.register('replace', () => ({
    kind: 'effect',
    effect: 'notice',
    payload: 'Find and replace is P1 and not implemented yet.',
  }));
}
