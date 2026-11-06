import type { DirectiveEntry } from '../commands/directives';

export interface DirectiveOutlineProps {
  entries: DirectiveEntry[];
  onJump: (position: number) => void;
  onClose: () => void;
}

export default function DirectiveOutline({ entries, onJump, onClose }: DirectiveOutlineProps) {
  return (
    <aside
      data-testid="directive-outline"
      className="flex w-72 shrink-0 flex-col border-l border-(--dim) bg-black/30"
    >
      <div className="flex items-center justify-between border-b border-(--dim) px-3 py-2 text-[10px] tracking-widest text-(--dim)">
        <span>DIRECTIVES · {entries.length}</span>
        <button
          type="button"
          onClick={onClose}
          className="border border-(--dim) px-1.5 py-0.5 hover:border-(--fg) hover:text-(--fg)"
        >
          Close
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {entries.length === 0 ? (
          <p className="p-3 text-xs text-(--dim)">
            No AI directives yet. Type <span className="text-(--fg)">.ai</span> or{' '}
            <span className="text-(--fg)">.ghost</span>.
          </p>
        ) : (
          <ul className="divide-y divide-(--dim)">
            {entries.map((entry) => (
              <li key={`${entry.line}-${entry.command}`}>
                <button
                  type="button"
                  onClick={() => onJump(entry.from)}
                  data-testid="directive-entry"
                  className="w-full px-3 py-2 text-left hover:bg-(--dim)/20"
                >
                  <div className="flex items-baseline gap-2 text-xs">
                    <span className="text-(--dim)">L{entry.line}</span>
                    <span className="text-(--accent)">{entry.command}</span>
                    <span className="truncate text-(--fg)">{entry.label}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-(--dim)">{entry.target}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="border-t border-(--dim) p-3 text-[10px] leading-relaxed text-(--dim)">
        Click a directive to jump to it, then run it with{' '}
        <span className="text-(--fg)">Alt+O A</span>.
      </p>
    </aside>
  );
}
