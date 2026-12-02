# Demo Script (Under 3 Minutes)

Target **2:50**, with 10 seconds to spare. Rehearse this sequence twice before recording.

Show the writing problem, a complete rewrite and save, and one concrete example of how Kiro shaped the implementation.

## Pre-flight

- Open the [live demo](https://typewraith.championsprep.fyi) in a private window, use Compatible mode, and check that a real rewrite completes. Keep that window open for the reload segment.
- Prepare the rewrite sample below in one document. In a separate print sample, put `.he The Midnight Archive` on its own line above a short paragraph.
- Green theme; browser zoom 100%; notifications off; record at 1080p.
- Have Kiro open with `.kiro/` expanded. Keep `FR-012-AC-3` in `.kiro/specs/typewraith-mvp/requirements.md`, `tests/unit/ai/accept-undo.property.test.ts`, and the **Keep pure modules pure** hook ready to show.
- Record the live AI flow if the Worker is available. Label any local mock footage clearly.
- Use your own footage and audio. Upload the video publicly to YouTube.

## Script

### 0:00–0:20 · Resurrection

Show the boot screen briefly, then show `.he The Midnight Archive` becoming a header in print preview.

> I learned to write on a computer with dot commands. A line starting with `.he` became a page header. For Kiroween, I brought back that way of working and gave it a new job.

### 0:20–0:35 · Run the rewrite

Show the prepared draft:

```text
.ai tighten
The hallway was very long and it seemed to go on for a long time in a way that felt excessive.
```

> I type `.ai tighten` right above the paragraph I want to edit.

Put the cursor on the command, click **Run directive**, and pause on the review screen.

> I can see exactly what I’m about to send.

Click **Send to AI**.

### 0:35–1:15 · Review and accept

Let the ghost text finish streaming and pause on the diff.

In the video edit, crop in on the **BEFORE** and **AFTER** rows at the bottom so they’re readable. Return to the full editor for acceptance.

> I can compare the suggestion with my original before I decide whether to keep it.

Press **Alt+K**, then **G**. Show the shortcut on screen and pause so viewers can see the accepted rewrite in the draft.

### 1:15–1:45 · Save and reload

> I press Alt+K, then S to save.

Press **Alt+K**, then **S** and show the shortcut on screen. Reload the page, skip the boot screen, and reopen the same document.

> Here’s the rewrite I just accepted, still there after reload.

Hold on the saved paragraph and the `.ai tighten` line for a beat.

### 1:45–2:35 · How Kiro shaped the build

Show the undo acceptance criterion and the property test in Kiro. Then show the command rule in `.kiro/steering/structure.md` and the hook that checks it after a save.

If you demonstrate undo on camera, press **Alt+U** in Compatible mode or use **Ctrl+Z** as a fallback. Record undo in a separate take so the accepted rewrite stays visible in the save and reload segment.

> I used a Kiro spec to define what happens when I accept a rewrite. One undo must restore the original exactly. That gave me a concrete rule to test across different passages and replacement ranges. I also used Kiro steering to keep commands independent of the editor, with a hook that checks that rule when I save.

### 2:35–2:50 · Close

Put `typewraith.championsprep.fyi` on screen.

> This is TypeWraith. You can try the same rewrite in the live demo. The source and judging instructions are linked in the submission.

## Fallbacks

- **Worker fails:** switch to the local Worker mock documented in the root README and label the mock footage.
- **Rate limited:** wait for `Retry-After` or use the mock.
- **Hook demo fails:** show the hook configuration and the corresponding check in a separate recording.
- **Fullscreen unavailable:** use Compatible mode; Classic is a Chromium enhancement.
- **P0 regression:** stop, fix, re-run the rehearsal rather than narrating around it.

## After recording

- Upload the video publicly to YouTube, then add the URL to the Devpost form, the DEV draft, `docs/BLOG.md` and `docs/SOCIAL.md`. Keep the DEV post as a draft until the video is ready.
- Keep the public URL live and free through the judging period.
- Confirm `README.md`, `docs/KIRO_USAGE.md` and the license match the submission.
