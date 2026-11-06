# Demo Script (Under 3 Minutes)

Target: 3:00 with 20 seconds of slack. Rehearse twice before recording. Full checklist: `.kiro/skills/demo-rehearsal/SKILL.md`.

## Pre-flight

- Open https://typewraith.techadmin-e9e.workers.dev in a private window and complete one real AI request.
- Demo document ready: a verbose paragraph with `.ai tighten`, and a closing `.ghost 60`.
- Green theme; browser zoom 100%; notifications off.
- Know the mock fallback, but do not use it on camera unless the Worker is down.

## Script

1. **0:00–0:15 — Boot.** Show the tagline. Do not narrate over the animation.
2. **0:15–0:35 — Typing.** Type a sentence with `--`, `...`, and quotes. Point out the em dash, ellipsis, and curly quotes.
3. **0:35–0:55 — Blocks.** Mark with `Alt+K B` / `Alt+K K`, move with `Alt+K V`, undo once.
4. **0:55–1:30 — AI tighten.** Click the `.ai tighten` line, run `Alt+O A`. Point at the before/after diff and the streaming ghost. Accept with `Alt+K G`, then undo once to restore the original.
5. **1:30–1:50 — Directive outline.** Open `Alt+O L`. Show both directives and their targets. Click the `.ghost` entry to jump.
6. **1:50–2:15 — Ghost continue.** Run the `.ghost 60` directive. Accept the continuation.
7. **2:15–2:35 — Source vs rendered.** Open Preview. Show the dot-command source beside the rendered page; `.ai` and `.ghost` are absent from the rendered side.
8. **2:35–2:50 — Print.** Open Print. Show the page layout. If the demo document has `.he`/`.fo`, point out the header, footer, and page number.
9. **2:50–3:00 — Focus.** Toggle Focus. Show the paragraph stay bright while everything else fades. Stop.

## Fallbacks

- **Worker fails:** use the mock SSE route and say it is mocked for the recording.
- **Rate limited:** wait for `Retry-After` or use the mock.
- **Fullscreen unavailable:** use Compatible mode; Classic is a Chromium enhancement.
- **P0 regression:** stop, fix, re-run the rehearsal rather than narrating around it.

## After recording

- Keep the public URL live and free through the judging period.
- Confirm `README.md`, `docs/KIRO_USAGE.md`, and the license match the submission.
