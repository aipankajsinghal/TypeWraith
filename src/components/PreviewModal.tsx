import { useEffect, useMemo, useRef } from 'react';
import { parsePreview } from '../export/preview';
import PreviewBlocks from './PreviewBlocks';

export interface PreviewModalProps {
  text: string;
  onClose: () => void;
}

export default function PreviewModal({ text, onClose }: PreviewModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const blocks = useMemo(() => parsePreview(text), [text]);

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
      data-testid="preview-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Source and rendered preview"
    >
      <div
        className="flex h-[82vh] w-full max-w-6xl flex-col border border-(--fg) bg-(--bg)"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-(--dim) px-4 py-2 text-xs tracking-widest">
          <span>Preview — source and rendered</span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="border border-(--dim) px-2 py-0.5 text-(--dim) hover:border-(--fg) hover:text-(--fg)"
          >
            Close
          </button>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-2">
          <section className="flex min-h-0 flex-col border-b border-(--dim) md:border-b-0 md:border-r">
            <h2 className="border-b border-(--dim) px-4 py-1 text-[10px] tracking-widest text-(--dim)">
              SOURCE
            </h2>
            <pre
              data-testid="preview-source"
              className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap p-4 text-xs"
            >
              {text}
            </pre>
          </section>
          <section className="flex min-h-0 flex-col">
            <h2 className="border-b border-(--dim) px-4 py-1 text-[10px] tracking-widest text-(--dim)">
              RENDERED
            </h2>
            <div
              data-testid="preview-rendered"
              className="min-h-0 flex-1 overflow-auto p-4 text-sm leading-relaxed"
            >
              <PreviewBlocks blocks={blocks} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
