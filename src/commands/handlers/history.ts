import type { CommandIntent, CommandRegistry } from '../registry';

export function registerHistoryHandlers(registry: CommandRegistry): void {
  registry.register('undo', () => ({ kind: 'effect', effect: 'undo' }) satisfies CommandIntent);
  registry.register('redo', () => ({ kind: 'effect', effect: 'redo' }) satisfies CommandIntent);
}
