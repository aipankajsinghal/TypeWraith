import { useMemo } from 'react';
import { diffWords } from '../ai/diff';

export interface GhostDiffProps {
  original: string;
  suggestion: string;
  type: 'replace' | 'insert';
  streaming: boolean;
}

export default function GhostDiff({ original, suggestion, type, streaming }: GhostDiffProps) {
  const parts = useMemo(
    () =>
      streaming
        ? suggestion
          ? [{ text: suggestion, kind: 'added' as const }]
          : []
        : diffWords(original, suggestion),
    [original, suggestion, streaming],
  );

  if (!suggestion) return null;

  return (
    <section
      data-testid="ghost-diff"
      className="border-t border-(--dim) bg-black/40 px-4 py-2 text-xs"
    >
      <div className="mb-1 flex flex-wrap items-center gap-3 text-[10px] tracking-widest text-(--dim)">
        <span>{type === 'insert' ? 'AI CONTINUATION' : 'AI SUGGESTION'} · DIFF</span>
        <span className="text-(--fg)">
          {streaming ? 'streaming…' : 'ready — Alt+K G accept · Esc reject'}
        </span>
      </div>
      <div className="max-h-24 overflow-auto whitespace-pre-wrap break-words leading-relaxed">
        {parts.map((part, index) => {
          if (part.kind === 'removed') {
            return (
              <span key={index} data-diff="removed" className="text-red-400/80 line-through">
                {part.text}
              </span>
            );
          }
          if (part.kind === 'added') {
            return (
              <span key={index} data-diff="added" className="bg-(--dim)/30 text-(--accent)">
                {part.text}
              </span>
            );
          }
          return (
            <span key={index} className="text-(--dim)">
              {part.text}
            </span>
          );
        })}
      </div>
    </section>
  );
}
