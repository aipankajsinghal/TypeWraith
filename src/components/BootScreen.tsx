import { useEffect } from 'react';
import { bootKey } from '../commands/boot-keys';

export interface BootScreenProps {
  onDone: () => void;
}

function key(id: string): string {
  return bootKey(id)?.combo ?? '?';
}

export default function BootScreen({ onDone }: BootScreenProps) {
  useEffect(() => {
    const timer = setTimeout(onDone, 5000);
    const onKey = () => onDone();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone]);

  return (
    <div
      data-testid="boot"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-(--bg) font-mono text-(--fg)"
    >
      <h1 data-testid="title" className="animate-pulse text-3xl tracking-[0.4em]">
        TypeWraith
      </h1>
      <p className="text-(--dim)">Some software refuses to die.</p>

      <div data-testid="boot-keys" className="mt-2 grid gap-x-8 gap-y-1 text-xs text-(--dim)">
        <div className="grid grid-cols-3 justify-items-center gap-1">
          <span />
          <kbd className="border border-(--dim) px-2 py-0.5 text-(--fg)">{key('cursorUp')}</kbd>
          <span />
          <kbd className="border border-(--dim) px-2 py-0.5 text-(--fg)">{key('cursorLeft')}</kbd>
          <kbd className="border border-(--dim) px-2 py-0.5 text-(--fg)">{key('cursorDown')}</kbd>
          <kbd className="border border-(--dim) px-2 py-0.5 text-(--fg)">{key('cursorRight')}</kbd>
        </div>
        <div className="mt-1 grid grid-cols-[10rem_auto] gap-x-4 gap-y-1">
          <span>Word motion</span>
          <span className="text-(--fg)">
            {key('wordLeft')} {key('wordRight')}
          </span>
          <span>Save</span>
          <span className="text-(--fg)">{key('save')}</span>
          <span>Run AI directive</span>
          <span className="text-(--fg)">{key('aiRun')}</span>
          <span>Accept ghost</span>
          <span className="text-(--fg)">{key('ghostAccept')}</span>
          <span>Help</span>
          <span className="text-(--fg)">{key('help')}</span>
        </div>
      </div>

      <p className="text-[10px] tracking-widest text-(--dim)">PRESS ANY KEY</p>
      <button
        type="button"
        onClick={onDone}
        className="border border-(--dim) px-3 py-1 text-xs text-(--dim) hover:border-(--fg) hover:text-(--fg)"
      >
        Skip
      </button>
    </div>
  );
}
