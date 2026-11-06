import type { CommandRegistry } from '../registry';

export function registerOutlineHandlers(registry: CommandRegistry): void {
  registry.register('outlineToggle', () => ({ kind: 'effect', effect: 'outline-toggle' }));
}
