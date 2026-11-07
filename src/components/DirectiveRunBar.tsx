import type { GhostPhase } from '../ai/ghost-text';
import type { DirectiveEntry } from '../commands/directives';

export interface DirectiveRunBarProps {
  entry: DirectiveEntry | null;
  aiState: GhostPhase;
  onRun: () => void;
}

function hintFor(entry: DirectiveEntry | null, aiState: GhostPhase): string {
  if (!entry) return 'Put the caret on a .ai or .ghost line, then run it.';
  if (aiState === 'requested' || aiState === 'streaming') return 'Streaming… wait for the diff.';
  if (aiState === 'ready') return 'Ready — Alt+K G accept · Esc reject.';
  if (aiState === 'error') return 'Failed — fix the error, then run again.';
  if (!entry.runnable) return 'Add a paragraph below the directive, then run it.';
  return 'Alt+O A or click Run · Alt+K G accept · Esc reject.';
}

export default function DirectiveRunBar({ entry, aiState, onRun }: DirectiveRunBarProps) {
  const busy = aiState === 'requested' || aiState === 'streaming' || aiState === 'ready';

  return (
    <div
      data-testid="directive-bar"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-(--dim) bg-black/30 px-4 py-1 text-xs"
    >
      {entry ? (
        <>
          <span className="text-(--accent)">
            {entry.command} {entry.label}
          </span>
          <span data-testid="directive-target" className="max-w-[42ch] truncate text-(--dim)">
            → {entry.target}
          </span>
          <button
            type="button"
            data-testid="run-directive"
            onClick={onRun}
            disabled={!entry.runnable || busy}
            className="border border-(--fg) px-2 py-0.5 text-(--fg) hover:bg-(--fg) hover:text-(--bg) disabled:cursor-not-allowed disabled:border-(--dim) disabled:text-(--dim) disabled:hover:bg-transparent"
          >
            Run directive
          </button>
        </>
      ) : null}
      <span data-testid="directive-hint" className="ml-auto text-[10px] text-(--dim)">
        {hintFor(entry, aiState)}
      </span>
    </div>
  );
}
