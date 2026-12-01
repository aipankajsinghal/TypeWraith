# Demo Script (Under 3 Minutes)

Target: 2:50 with 10 seconds of slack. Judges are not required to watch past 3:00. Rehearse twice before recording. Full checklist: `.kiro/skills/demo-rehearsal/SKILL.md`.

Show the writing problem, a complete rewrite and save, and one concrete example of how Kiro shaped the implementation.

## Pre-flight

- Open https://typewraith.championsprep.fyi in a private window and complete one real AI request.
- Prepare a short sample with `.ai tighten` above a verbose paragraph. Add a separate print sample with a `.he` command.
- Green theme; browser zoom 100%; notifications off; record at 1080p.
- Second window: the Kiro IDE on this repo with `.kiro/` expanded, `tasks.md` open at the checked boxes, and the Agent Hooks panel visible.
- Record the live AI flow if the Worker is available. Label any local mock footage clearly.
- Use your own footage and audio. Upload the video publicly to YouTube.

## Script

1. **0:00–0:20 — Resurrection.** Show the boot screen briefly. Explain that early keyboard-driven word processors used instructions typed directly into the document. Show a `.he` line becoming a header in print preview.
2. **0:20–1:15 — Live rewrite.** Put the cursor on `.ai tighten`, click **Run directive**, review the text, and click **Send to AI**. Show the ghost text and the word-level diff. When ready, press **Alt+K**, then **G** to accept.
3. **1:15–1:45 — Save and reopen.** Press **Alt+K**, then **S**. Reload, skip the boot screen, and reopen the document with the accepted text and directive visible. Show both shortcuts on screen.
4. **1:45–2:35 — How Kiro shaped the build.** Show one acceptance criterion and the property test that restores the exact text with one undo. Show the steering rule for pure commands and the hook that checks the boundary after edits.
5. **2:35–2:50 — Close.** Show the live URL and point to the source and judging instructions in the submission.

## Fallbacks

- **Worker fails:** switch to the local Worker mock documented in the root README and label the mock footage.
- **Rate limited:** wait for `Retry-After` or use the mock.
- **Hook demo fails:** show the hook configuration and the corresponding check in a separate recording.
- **Fullscreen unavailable:** use Compatible mode; Classic is a Chromium enhancement.
- **P0 regression:** stop, fix, re-run the rehearsal rather than narrating around it.

## After recording

- Upload to YouTube as public, then paste the URL into the Devpost form, `docs/BLOG.md` and `docs/SOCIAL.md`.
- Keep the public URL live and free through the judging period.
- Confirm `README.md`, `docs/KIRO_USAGE.md` and the license match the submission.
