import { useEffect, useMemo, useRef } from 'react';
import { buildPrintDocument, renderPrintHtml } from '../export/print';
import PreviewBlocks from './PreviewBlocks';

export interface PrintPreviewProps {
  text: string;
  onClose: () => void;
}

export default function PrintPreview({ text, onClose }: PrintPreviewProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const documentModel = useMemo(() => buildPrintDocument(text), [text]);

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

  const print = (): void => {
    const frame = window.document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.position = 'fixed';
    frame.style.right = '0';
    frame.style.bottom = '0';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    window.document.body.appendChild(frame);
    const win = frame.contentWindow;
    if (!win) {
      frame.remove();
      return;
    }
    win.document.open();
    win.document.write(renderPrintHtml(documentModel));
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 50);
    setTimeout(() => frame.remove(), 60_000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onMouseDown={onClose}
      data-testid="print-preview"
      role="dialog"
      aria-modal="true"
      aria-label="Print preview"
    >
      <div
        className="flex h-[88vh] w-full max-w-5xl flex-col border border-(--fg) bg-(--bg)"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--dim) px-4 py-2 text-xs tracking-widest">
          <span>
            PRINT PREVIEW — {documentModel.pages.length}{' '}
            {documentModel.pages.length === 1 ? 'PAGE' : 'PAGES'}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={print}
              data-testid="print-now"
              className="border border-(--fg) px-2 py-0.5 text-(--fg) hover:bg-(--fg) hover:text-(--bg)"
            >
              Print / Save PDF
            </button>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="border border-(--dim) px-2 py-0.5 text-(--dim) hover:border-(--fg) hover:text-(--fg)"
            >
              Close
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-neutral-800 p-6" data-testid="print-pages">
          {documentModel.pages.map((page) => (
            <section
              key={page.number}
              data-testid="print-page"
              data-page={page.number}
              className="mx-auto mb-6 flex min-h-[11in] w-[8.5in] flex-col bg-white text-black shadow-xl"
              style={{
                paddingTop: '0.5in',
                paddingBottom: '0.5in',
                paddingLeft: `calc(0.75in + ${page.marginLeft}ch)`,
                paddingRight: `calc(0.75in + ${page.marginRight}ch)`,
              }}
            >
              <div className="mb-4 border-b border-neutral-400 pb-1 font-mono text-[9px] tracking-widest text-neutral-500">
                {page.header || '\u00a0'}
              </div>
              <div className="flex-1 font-serif text-[11pt] leading-relaxed">
                <PreviewBlocks blocks={page.blocks} />
              </div>
              <div className="mt-4 border-t border-neutral-400 pt-1 font-mono text-[9px] tracking-widest text-neutral-500">
                {page.footer || '\u00a0'}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
