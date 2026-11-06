import type { CommandIntent, CommandRegistry } from '../registry';

export function registerPreferenceHandlers(registry: CommandRegistry): void {
  registry.register(
    'overwriteToggle',
    (context) =>
      ({
        kind: 'preferences',
        prefs: { overwrite: !context.prefs.overwrite },
      }) satisfies CommandIntent,
  );
}
