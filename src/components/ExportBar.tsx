export type ExportKind = 'markdown' | 'plaintext' | 'source';

export interface ExportBarProps {
  onExport: (kind: ExportKind) => void;
  onPreview: () => void;
  onPrint: () => void;
  onHelp: () => void;
  focus: boolean;
  typewriter: boolean;
  outline: boolean;
  onToggleFocus: () => void;
  onToggleTypewriter: () => void;
  onToggleOutline: () => void;
}

export default function ExportBar({
  onExport,
  onPreview,
  onPrint,
  onHelp,
  focus,
  typewriter,
  outline,
  onToggleFocus,
  onToggleTypewriter,
  onToggleOutline,
}: ExportBarProps) {
  return (
    <div className="flex items-center gap-2 border-b border-(--dim) px-4 py-1 text-xs">
      <span className="mr-2 text-(--dim)">Export:</span>
      <button
        type="button"
        onClick={onPreview}
        className="border border-(--dim) px-2 py-0.5 text-(--fg) hover:border-(--fg)"
        data-testid="preview-button"
      >
        Preview
      </button>
      <button
        type="button"
        onClick={onPrint}
        className="border border-(--dim) px-2 py-0.5 text-(--fg) hover:border-(--fg)"
        data-testid="print-button"
      >
        Print
      </button>
      <button
        type="button"
        onClick={onToggleFocus}
        data-testid="focus-toggle"
        className={`border px-2 py-0.5 ${
          focus ? 'border-(--fg) text-(--fg)' : 'border-(--dim) text-(--dim)'
        }`}
      >
        Focus
      </button>
      <button
        type="button"
        onClick={onToggleTypewriter}
        data-testid="typewriter-toggle"
        className={`border px-2 py-0.5 ${
          typewriter ? 'border-(--fg) text-(--fg)' : 'border-(--dim) text-(--dim)'
        }`}
      >
        Type
      </button>
      <button
        type="button"
        onClick={onToggleOutline}
        data-testid="outline-toggle"
        className={`border px-2 py-0.5 ${
          outline ? 'border-(--fg) text-(--fg)' : 'border-(--dim) text-(--dim)'
        }`}
      >
        Outline
      </button>
      <button
        type="button"
        onClick={onHelp}
        className="border border-(--dim) px-2 py-0.5 text-(--dim) hover:border-(--fg) hover:text-(--fg)"
        data-testid="help-button"
      >
        Help
      </button>
      <button
        type="button"
        onClick={() => onExport('markdown')}
        className="border border-(--dim) px-2 py-0.5 text-(--fg) hover:border-(--fg)"
      >
        Markdown
      </button>
      <button
        type="button"
        onClick={() => onExport('plaintext')}
        className="border border-(--dim) px-2 py-0.5 text-(--fg) hover:border-(--fg)"
      >
        Text
      </button>
      <button
        type="button"
        onClick={() => onExport('source')}
        className="border border-(--dim) px-2 py-0.5 text-(--fg) hover:border-(--fg)"
      >
        Source
      </button>
    </div>
  );
}
