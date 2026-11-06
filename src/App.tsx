export default function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-(--bg) font-mono text-(--fg)">
      <h1 data-testid="title" className="text-4xl tracking-[0.3em]">
        TypeWraith
      </h1>
      <p className="text-(--dim)">Some software refuses to die.</p>
    </main>
  );
}
