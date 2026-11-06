import type { CommandRegistry } from '../registry';

export function registerHelpHandlers(registry: CommandRegistry): void {
  registry.register('help', () => ({ kind: 'effect', effect: 'help' }));
}
