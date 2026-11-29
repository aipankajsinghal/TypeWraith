# Demo Script (Under 3 Minutes)

Target: 2:50 with 10 seconds of slack. Judges are not required to watch past 3:00. Rehearse twice before recording. Full checklist: `.kiro/skills/demo-rehearsal/SKILL.md`.

The order follows how the judges score: problem and idea first, a working product second, Kiro usage third. Dustin Ellis (Kiro Ambassador judge) is looking for a clear problem statement and a functioning solution. Geethanjali Jayakumar Uma (AWS) asks to see specs, steering and hooks, not only the final app.

## Pre-flight

- Open https://typewraith.championsprep.fyi in a private window and complete one real AI request.
- Demo document ready: a verbose paragraph with `.ai tighten` above it, and a closing `.ghost 60` line.
- Green theme; browser zoom 100%; notifications off; record at 1080p.
- Second window: the Kiro IDE on this repo with `.kiro/` expanded, `tasks.md` open at the checked boxes, and the Agent Hooks panel visible.
- Know the mock fallback, but do not use it on camera unless the Worker is down.
- Do not include third-party logos or music. The video must be public on YouTube.

## Script

1. **0:00–0:15 — The problem and the idea.** Over the boot screen: "AI writing tools put a chat box next to your text. TypeWraith puts the instruction inside the document, the way WordStar put formatting commands in the text in the late 1970s." Do not narrate over the animation beyond this.
2. **0:15–1:00 — The core demo: `.ai tighten`.** Click the `.ai tighten` line, press `Alt+O A`. Point at the streaming ghost text and the word-level before/after diff. Say "the document is untouched until I accept." Press `Alt+K G` to accept, then undo once and show the original return. One accept, one undo.
3. **1:00–1:25 — Continue the draft.** Run the closing `.ghost 60` directive and accept the continuation.
4. **1:25–1:45 — The old commands still work.** Open Preview to show the dot-command source beside the rendered page (`.ai` and `.ghost` do not appear on the right), then Print to show `.he`, `.fo` and the page number.
5. **1:45–2:00 — It is a real writing tool.** Quick cuts: smart typography (`--`, `...`, quotes), a block move with `Alt+K B/K/V`, Focus mode. Say nothing about each; one line over all three: "keyboard only, saved locally in IndexedDB."
6. **2:00–2:45 — How Kiro built it.** Switch to the Kiro IDE.
   - **Specs (15 s).** Show `.kiro/specs/typewraith-mvp/tasks.md` with 108 of 117 boxes checked and one requirement ID, then the bugfix spec with findings A-001 to A-020.
   - **Steering (10 s).** Show `structure.md` or `tech.md` and say the rule "commands and AI state never import React or CodeMirror".
   - **Hooks (20 s).** Open the Agent Hooks panel. Ask Kiro to write a `.env` file and show `guard-secrets` blocking it. Then say the pure-module hook runs on every save and the keymap hook regenerates `docs/KEYS.md`.
7. **2:45–2:50 — Close.** Show the URL on screen and say it is live, free to try and open source.

## Fallbacks

- **Worker fails:** use the mock SSE route and say it is mocked for the recording.
- **Rate limited:** wait for `Retry-After` or use the mock.
- **Guard hook does not fire on camera:** record the Kiro segment separately and cut it in. Do not narrate a block that did not happen.
- **Fullscreen unavailable:** use Compatible mode; Classic is a Chromium enhancement.
- **P0 regression:** stop, fix, re-run the rehearsal rather than narrating around it.

## After recording

- Upload to YouTube as public, then paste the URL into the Devpost form, `docs/BLOG.md` and `docs/SOCIAL.md`.
- Keep the public URL live and free through the judging period.
- Confirm `README.md`, `docs/KIRO_USAGE.md` and the license match the submission.
