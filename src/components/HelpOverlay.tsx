import { useEffect, useRef } from 'react';
import type { KeyboardModeName } from '../commands/registry';
import { formatCombo, resolveBindings, type CommandGroup } from '../commands/keymap';
import { DOT_COMMAND_HELP } from '../commands/dot-completions';

export interface HelpOverlayProps {
  mode: KeyboardModeName;
  onClose: () => void;
}

const GROUPS: readonly { id: CommandGroup; label: string }[] = [
  { id: 'cursor', label: 'Cursor' },
  { id: 'delete', label: 'Delete' },
  { id: 'block', label: 'Blocks' },
  { id: 'file', label: 'Files' },
  { id: 'format', label: 'Format' },
  { id: 'find', label: 'Find (P1)' },
  { id: 'ai', label: 'AI' },
  { id: 'help', label: 'Help' },
];

export default function HelpOverlay({ mode, onClose }: HelpOverlayProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const bindings = resolveBindings(mode);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onMouseDown={onClose}
      data-testid="help-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard and dot-command help"
    >
      <div
        className="flex max-h-[82vh] w-full max-w-5xl flex-col border border-(--fg) bg-(--bg)"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-(--dim) px-4 py-2 text-xs tracking-widest">
          <span>HELP — {mode.toUpperCase()} KEYS + DOT COMMANDS</span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="border border-(--dim) px-2 py-0.5 text-(--dim) hover:border-(--fg) hover:text-(--fg)"
          >
            Close
          </button>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-auto md:grid-cols-2">
          <section className="border-b border-(--dim) p-4 md:border-b-0 md:border-r">
            <h2 className="mb-3 text-[10px] tracking-widest text-(--dim)">KEYBOARD</h2>
            {GROUPS.map((group) => {
              const rows = bindings.filter((binding) => binding.group === group.id);
              if (rows.length === 0) return null;
              return (
                <div key={group.id} className="mb-4">
                  <h3 className="mb-1 text-[10px] tracking-widest text-(--fg)">{group.label}</h3>
                  <dl className="space-y-1 text-xs">
                    {rows.map((binding, index) => (
                      <div key={`${binding.id}-${index}`} className="flex gap-3">
                        <dt className="w-28 shrink-0 text-(--accent)">
                          {binding.combos.map(formatCombo).join(' ')}
                        </dt>
                        <dd className="text-(--dim)">{binding.description}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })}
          </section>
          <section className="p-4">
            <h2 className="mb-3 text-[10px] tracking-widest text-(--dim)">DOT COMMANDS</h2>
            <dl className="space-y-2 text-xs">
              {DOT_COMMAND_HELP.map((item) => (
                <div key={item.command}>
                  <dt className="text-(--accent)">{item.command}</dt>
                  <dd className="text-(--dim)">{item.description}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 border-t border-(--dim) pt-3 text-xs text-(--dim)">
              Put the cursor on a directive line, then press{' '}
              <span className="text-(--fg)">Alt+O A</span> to run it. Accept with{' '}
              <span className="text-(--fg)">Alt+K G</span>, reject with{' '}
              <span className="text-(--fg)">Esc</span>. Press{' '}
              <span className="text-(--fg)">Alt+H</span> for this screen.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
