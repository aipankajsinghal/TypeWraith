import type { EditorStatus } from '../editor/cm-setup';

export interface StatusBarProps {
  status: EditorStatus;
  fileName?: string;
  aiState?: string;
  message?: string | null;
}

export default function StatusBar({
  status,
  fileName = 'UNTITLED.TXT',
  aiState = 'idle',
  message,
}: StatusBarProps) {
  return (
    <div
      data-testid="status"
      className="flex items-center gap-4 border-b border-(--dim) px-4 py-1 text-xs tracking-widest text-(--dim)"
    >
      <span data-testid="status-file">{fileName}</span>
      <span data-testid="status-line">L {status.line}</span>
      <span data-testid="status-column">C {status.column}</span>
      <span data-testid="status-overwrite">{status.overwrite ? 'OVR' : 'INS'}</span>
      <span data-testid="status-mode">{status.mode.toUpperCase()}</span>
      <span data-testid="status-ai">AI {aiState}</span>
      {status.focus ? <span data-testid="status-focus">FOCUS</span> : null}
      {status.typewriter ? <span data-testid="status-typewriter">TYPE</span> : null}
      <span data-testid="doc-length" className="hidden">
        {status.length}
      </span>
      {message ? <span className="ml-auto text-(--fg)">{message}</span> : null}
    </div>
  );
}
