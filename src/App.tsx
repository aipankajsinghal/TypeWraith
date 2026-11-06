import Editor from './components/Editor';

export default function App() {
  return (
    <main className="flex min-h-screen flex-col bg-(--bg) font-mono text-(--fg)">
      <header className="flex items-center justify-between border-b border-(--dim) px-4 py-2">
        <h1 data-testid="title" className="text-lg tracking-[0.3em]">
          TypeWraith
        </h1>
        <span className="text-xs tracking-widest text-(--dim)">Some software refuses to die.</span>
      </header>
      <Editor
        initialText={
          'The door slowly opened.\n\nNavigation: ^E/^X/^S/^D or arrows. Blocks: ^K then B/K. Undo: ^U.\n'
        }
      />
    </main>
  );
}
