import { useEffect, useMemo, useRef } from 'react';
import { parseInline, parsePreview, type PreviewBlock } from '../export/preview';

export interface PreviewModalProps {
  text: string;
  onClose: () => void;
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((token, index) => {
        let content: React.ReactNode = token.text;
        if (token.code) content = <code className="bg-(--dim)/30 px-1">{content}</code>;
        if (token.italic) content = <em>{content}</em>;
        if (token.bold) content = <strong>{content}</strong>;
        if (token.strike) content = <s>{content}</s>;
        return <span key={index}>{content}</span>;
      })}
    </>
  );
}

function Block({ block }: { block: PreviewBlock }) {
  if (block.kind === 'hr') return <hr className="my-4 border-(--dim)" />;
  if (block.kind === 'code') {
    return (
      <pre className="my-3 overflow-x-auto border border-(--dim) p-2 text-(--dim)">
        {block.text}
      </pre>
    );
  }
  if (block.kind === 'heading') {
    const className = 'mt-4 mb-2 text-(--fg)';
    if (block.level === 1) return <h1 className={`${className} text-xl`}>{block.text}</h1>;
    if (block.level === 2) return <h2 className={`${className} text-lg`}>{block.text}</h2>;
    return <h3 className={`${className} text-base`}>{block.text}</h3>;
  }
  if (block.kind === 'list') {
    const items = block.items.map((item, index) => (
      <li key={index}>
        <Inline text={item} />
      </li>
    ));
    return block.ordered ? (
      <ol className="my-2 list-decimal space-y-1 pl-6">{items}</ol>
    ) : (
      <ul className="my-2 list-disc space-y-1 pl-6">{items}</ul>
    );
  }
  if (block.kind === 'quote') {
    return (
      <blockquote className="my-3 border-l-2 border-(--dim) pl-3 text-(--dim)">
        <Inline text={block.text} />
      </blockquote>
    );
  }
  return (
    <p className="my-2">
      <Inline text={block.text} />
    </p>
  );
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
              {blocks.length === 0 ? <p className="text-(--dim)">Empty document.</p> : null}
              {blocks.map((block, index) => (
                <Block key={index} block={block} />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
