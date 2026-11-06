---
name: demo-rehearsal
description: Run the TypeWraith three-minute demo rehearsal checklist, including offline fallback and AI failure handling. Use before recording or presenting the Kiroween demo.
---

# TypeWraith Demo Rehearsal

Run this end to end twice before recording. Time each segment; the target is 3:00 with 20 seconds of slack.

## Pre-flight (before the timer starts)

- [ ] Production build works: `npm run build && npm run preview`
- [ ] Public URL loads in a private window and completes one real AI request
- [ ] Root `README.md` renders correctly on GitHub and its live-app link opens the same URL
- [ ] Demo document prepared with a verbose paragraph and a `.ai tighten` directive
- [ ] Theme preference set to green (or amber) and persisted
- [ ] Browser zoom at 100%, fullscreen optional, notifications off
- [ ] Worker reachable, or the local mock stream server running
- [ ] One known-good AI response already observed in this session
- [ ] `docs/KIRO_USAGE.md` and the `.kiro/` folder visible for the judges

## 3-minute script

1. **0:00–0:15 — Boot**: Show the boot screen and tagline. Do not narrate over the animation.
2. **0:15–0:45 — Diamond typing**: Navigate with ^E/^X/^S/^D (or arrows) and type a sentence. Keep hands visible.
3. **0:45–1:05 — Block move**: ^KB/^KK, move with ^KV, then undo with ^U. State that undo is one operation.
4. **1:05–1:40 — AI tighten**: Type `.ai tighten`, run ^OA (Alt+O A in Compatible mode), point at the streaming ghost text. Accept with ^KG / Alt+K G, then undo once to show the original restored.
5. **1:40–2:00 — Ghost continue**: Type `.ghost 120`, run it, accept, and mention it uses the preceding 1,500 words as context.
6. **2:00–2:35 — Source vs rendered**: Export Markdown. Show that `.ai`, `.ghost`, and formatting commands disappear while unknown dot lines survive, and `.pa` becomes a rule.
7. **2:35–2:50 — Theme toggle**: Switch between green and amber phosphor.
8. **2:50–3:00 — Offline**: Disable the network, type one more line, show AI is unavailable but the editor works.

If Phase 2 MailMerge is complete before submission, replace the theme segment with a 20-second MailMerge flourish. If it is incomplete, do not mention or demo it.

## Fallbacks

- **Worker fails**: switch to the mock stream server and say the AI gateway is mocked for the recording. Never fake an unlabelled live call.
- **Rate limited (429)**: wait for the `Retry-After` window or use the mock server; do not retry rapidly.
- **Fullscreen/Keyboard Lock unavailable**: use Compatible mode and say Classic capture is a Chromium-only enhancement.
- **Recovery prompt appears**: accept the newest draft; it is expected after a hard reload.
- **Any P0 regression**: stop, fix it, and re-run the rehearsal rather than narrating around it.

## Stop conditions

- Any step requires more than 15 seconds of waiting.
- Ghost text appears but acceptance needs more than one undo.
- The demo depends on a deployed URL or live network.
- A judge cannot tell which Kiro features were used; point at `docs/KIRO_USAGE.md`.
