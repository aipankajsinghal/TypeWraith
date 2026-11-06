import type { CommandIntent, CommandRegistry } from '../registry';

export function registerFileHandlers(registry: CommandRegistry): void {
  registry.register('save', () => ({ kind: 'effect', effect: 'save' }) satisfies CommandIntent);
  registry.register(
    'saveDone',
    () => ({ kind: 'effect', effect: 'save-and-exit' }) satisfies CommandIntent,
  );
  registry.register('quit', () => ({ kind: 'effect', effect: 'quit' }) satisfies CommandIntent);
}
