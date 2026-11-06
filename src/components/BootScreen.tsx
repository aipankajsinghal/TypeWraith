import { useEffect } from 'react';

export interface BootScreenProps {
  onDone: () => void;
}

export default function BootScreen({ onDone }: BootScreenProps) {
  useEffect(() => {
    const timer = setTimeout(onDone, 2500);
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
      <button
        type="button"
        onClick={onDone}
        className="mt-6 border border-(--dim) px-3 py-1 text-xs text-(--dim) hover:border-(--fg) hover:text-(--fg)"
      >
        Skip
      </button>
    </div>
  );
}
