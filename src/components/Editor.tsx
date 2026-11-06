import { useEffect, useRef, useState } from 'react';
import type { EditorView } from '@codemirror/view';
import { registerDefaultHandlers } from '../commands/handlers';
import { formatCombo, resolveBindings } from '../commands/keymap';
import { CommandRegistry, type Preferences } from '../commands/registry';
import { createEditor, type EditorStatus } from '../editor/cm-setup';
import { downloadText } from '../export/download';
import { exportMarkdown, exportPlaintext, exportSource } from '../export/markdown';
import ExportBar, { type ExportKind } from './ExportBar';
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
  const viewRef = useRef<EditorView | null>(null);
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

    viewRef.current = handle.view;
    return () => {
      viewRef.current = null;
      handle.destroy();
    };
  }, [initialText]);

  const handleExport = (kind: ExportKind): void => {
    const text = viewRef.current?.state.doc.toString() ?? '';
    if (kind === 'markdown') downloadText('typewraith.md', exportMarkdown(text), 'text/markdown');
    if (kind === 'plaintext') downloadText('typewraith.txt', exportPlaintext(text));
    if (kind === 'source') downloadText('typewraith-source.txt', exportSource(text));
    setMessage(`Exported ${kind}`);
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <ExportBar onExport={handleExport} />
      <StatusBar status={status} fileName={fileName} message={message} />
      <div ref={hostRef} className="min-h-0 flex-1 overflow-hidden" data-testid="editor" />
      {menu ? <PrefixMenu prefix={menu.prefix} options={menu.options} /> : null}
    </div>
  );
}
