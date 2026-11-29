# Social Posts

Before posting, replace `[REPO_URL]` and `[VIDEO_URL]` with the public GitHub and YouTube URLs. The Social Blitz Prize requires `#KiroweenHackathon26` at the **beginning** of the post, a post made during the submission period (October 30 to December 4, 2026), and a favorite thing about Kiro with how it changed your approach to development. Add the post URL to the Devpost form.

Edit the "favorite thing" lines so they match your own experience before posting.

## X / Twitter (primary)

> #KiroweenHackathon26 TypeWraith: a WordStar-style writing app where the document is the prompt.
>
> `.ai tighten` rewrites a paragraph as ghost text. Accept with one key, undo with one key.
>
> My favorite Kiro feature: hooks. A save hook runs a boundary check, so if I let a pure module import CodeMirror, I find out in seconds, not in review.
>
> Live: https://typewraith.championsprep.fyi
> Code: [REPO_URL]

## X / Twitter (short)

> #KiroweenHackathon26 Dot commands, ghost text, and one-undo AI edits. The prompt lives in the document.
>
> TypeWraith is live: https://typewraith.championsprep.fyi
> Built with Kiro. Demo: [VIDEO_URL]

## LinkedIn

> #KiroweenHackathon26
>
> I built TypeWraith for Kiroween 2026: a keyboard-first writing tool where dot commands drive the model.
>
> Instead of a chat sidebar, the instruction is a line in the document: `.ai tighten`, `.ghost 120`, `.pa`. Suggestions arrive as ghost text with a before/after diff, and accepting one is a single undoable edit. The old WordStar formatting commands still drive the print preview.
>
> What changed in how I build with Kiro:
> - I write the spec first. 180+ acceptance criteria with IDs, then 117 subtasks that cite them, so every change has something to be checked against.
> - I record audits as a bugfix spec: 20 numbered defects, each with current, expected, and unchanged behavior.
> - Hooks carry the rules I used to keep in my head: lint the saved file, check module boundaries, regenerate the key reference, and block the agent from writing `.env` files.
> - Property-based tests found an edge case in accept-then-undo that I had not thought to write by hand.
>
> Stack: React, CodeMirror 6, TypeScript, IndexedDB, and a Cloudflare Worker with Workers AI.
>
> Live app: https://typewraith.championsprep.fyi
> Source: [REPO_URL]
> Demo: [VIDEO_URL]
>
> #Kiro #AI #Writing

## Short thread

1. #KiroweenHackathon26 The document is the prompt. TypeWraith puts `.ai tighten` inside the draft instead of in a chat box.
2. Ghost text never edits the document. Accept is one undoable transaction; reject is Esc. A before/after diff shows the change first.
3. The old dot commands still work: `.he`, `.fo`, `.lm`, `.rm`, `.pa` drive a real print/PDF preview.
4. Built with Kiro: a requirements-first spec with 117 traceable subtasks, a bugfix spec from an audit, six hooks, five skills, a reviewer agent, and property-based tests.
5. Live: https://typewraith.championsprep.fyi Code: [REPO_URL]
