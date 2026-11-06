import { useEffect, useRef, useState } from 'react';
import { registerDefaultHandlers } from '../commands/handlers';
import { formatCombo, resolveBindings } from '../commands/keymap';
import { CommandRegistry, type Preferences } from '../commands/registry';
import { createEditor, type EditorStatus } from '../editor/cm-setup';
import PrefixMenu, { type PrefixMenuOption } from './PrefixMenu';
import StatusBar from './StatusBar';

export interface EditorProps {
  initialText?: string;
  fileName?: string;
}

const INITIAL_PREFERENCES: Preferences = {
  keyboardMode: 'compatible',
  theme: 'green',
  overwrite: false,
};

export default function Editor({ initialText = '', fileName }: EditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const prefsRef = useRef<Preferences>(INITIAL_PREFERENCES);
  const [prefs, setPrefs] = useState<Preferences>(INITIAL_PREFERENCES);
  const [status, setStatus] = useState<EditorStatus>({
    line: 1,
    column: 1,
    mode: 'compatible',
    overwrite: false,
  });
  const [menu, setMenu] = useState<{ prefix: string; options: PrefixMenuOption[] } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  useEffect(() => {
    if (!hostRef.current) return;

    const registry = registerDefaultHandlers(new CommandRegistry());

    const optionsFor = (combos: string[]): PrefixMenuOption[] => {
      const mode = prefsRef.current.keyboardMode;
      return resolveBindings(mode)
        .filter(
          (binding) =>
            binding.combos.length > combos.length &&
            combos.every((combo, index) => binding.combos[index] === combo),
        )
        .map((binding) => ({
          combo: formatCombo(binding.combos[combos.length] ?? ''),
          label: binding.description,
        }));
    };

    const handle = createEditor({
      parent: hostRef.current,
      registry,
      initialText,
      hooks: {
        get prefs() {
          return prefsRef.current;
        },
        pageSize: 30,
        onPreferences: (next) => {
          const updated = { ...prefsRef.current, ...next };
          prefsRef.current = updated;
          setPrefs(updated);
          setStatus((current) => ({
            ...current,
            overwrite: updated.overwrite,
            mode: updated.keyboardMode,
          }));
        },
        onEffect: (effect) => {
          if (effect === 'save') setMessage('Saved');
          if (effect === 'save-and-exit') setMessage('Saved — return to menu');
          if (effect === 'quit') setMessage('Quit without saving');
          if (effect === 'export') setMessage('Export requested');
          if (effect === 'ai-run') setMessage('AI requested');
        },
      },
      onStatus: setStatus,
      onPrefixMenu: (prefix, combos) => setMenu({ prefix, options: optionsFor(combos) }),
      onPrefixHide: () => setMenu(null),
    });

    return () => handle.destroy();
  }, [initialText]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <StatusBar status={status} fileName={fileName} message={message} />
      <div ref={hostRef} className="min-h-0 flex-1 overflow-hidden" data-testid="editor" />
      {menu ? <PrefixMenu prefix={menu.prefix} options={menu.options} /> : null}
    </div>
  );
}
