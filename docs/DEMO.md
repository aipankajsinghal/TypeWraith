# Demo Script (Under 3 Minutes)

Target: 3:00 with 20 seconds of slack. Rehearse twice before recording. Full checklist: `.kiro/skills/demo-rehearsal/SKILL.md`.

## Pre-flight

- `npm run build && npm run preview`
- Public URL loads in a private window and completes one real AI request.
- Demo document ready: a verbose paragraph with `.ai tighten`, and a closing `.ghost 120`.
- Green or amber theme selected; browser zoom 100%; notifications off.
- Worker reachable, or the mock SSE route ready as a fallback.

## Script

1. **0:00–0:15 — Boot.** Show the tagline. Do not narrate over the animation.
2. **0:15–0:45 — Diamond typing.** Navigate with `^E/^X/^S/^D` and type a sentence.
3. **0:45–1:05 — Blocks.** Mark with `Alt+K B` / `Alt+K K`, move with `Alt+K V`, undo once.
4. **1:05–1:40 — AI tighten.** Type `.ai tighten`, run `Alt+O A`, point at the streaming ghost text. Accept with `Alt+K G`, then undo once to restore the original.
5. **1:40–2:00 — Ghost continue.** Type `.ghost 120` at the end, run it, accept, explain the 1,500-word context.
6. **2:00–2:35 — Source vs rendered.** Export Markdown. Show directives gone, unknown dot lines preserved, `.pa` becoming a rule.
7. **2:35–2:50 — Theme.** Switch green/amber.
8. **2:50–3:00 — Offline.** Disable the network, type one line, show AI unavailable but the editor working.

## Fallbacks

- **Worker fails:** use the mocked SSE route and say it is mocked for the recording.
- **Rate limited:** wait for `Retry-After` or use the mock.
- **Fullscreen unavailable:** use Compatible mode; Classic is a Chromium enhancement.
- **P0 regression:** stop, fix, re-run the rehearsal rather than narrating around it.

## After recording

- Keep the public URL live and free through the judging period.
- Confirm `README.md`, `docs/KIRO_USAGE.md`, and the license match the submission.
