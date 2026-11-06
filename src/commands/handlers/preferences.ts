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

  registry.register(
    'focusToggle',
    (context) =>
      ({
        kind: 'preferences',
        prefs: { focusMode: !context.prefs.focusMode },
      }) satisfies CommandIntent,
  );

  registry.register(
    'typewriterToggle',
    (context) =>
      ({
        kind: 'preferences',
        prefs: { typewriterMode: !context.prefs.typewriterMode },
      }) satisfies CommandIntent,
  );
}
