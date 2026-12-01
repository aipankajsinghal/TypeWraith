# From WordStar to TypeWraith: Why I Brought Back Dot Commands

I grew up in the ’80s. When my dad got a computer in the middle of the decade, WordStar™ was the first program I used. Over the years I watched WordStar fade away and Microsoft Word take its place. As Word added features and grew heavier, it felt like I needed a faster computer to do the same basic writing.

I still miss how little stood between me and the page. WordStar took up little space, loaded quickly, and let me type and format in one flow. I could start a line with a dot to tell the document where to break a page, then get right back to writing. My hands stayed on the keyboard the whole time.

When I saw the Resurrection category for Kiroween 2026, I immediately thought of WordStar. If I could type a command for a page break right in the draft, why couldn’t I do the same for a rewrite? That became TypeWraith. I can ask AI for a rewrite by typing a dot command above the paragraph I’m already editing, without clicking an icon or opening a chatbot.

The name **TypeWraith** ties those ideas together. **Type** is for the way I like to write, with my hands on the keys. **Wraith** is another word for a ghost, a nod to the spirit of WordStar coming back in a new editor. It also shows up right on the page. The AI’s suggestion appears as faint ghost text and becomes part of my draft only if I accept it.

## What a rewrite looks like

```text
The door opened on a hallway that should not have existed.

.ai tighten
The hallway was very long and it seemed to go on for a long time in a way that felt excessive.
```

I put the cursor on `.ai tighten` and press **Alt+O**, then **A**. The editor shows me the instruction and the passage it will send. I can use **Tab** to reach **Send to AI** and press **Enter** to confirm. The rewrite streams in as ghost text, and I can compare it with my original. If I want to keep it, I press **Alt+K**, then **G**. One undo restores the original.

## Why keep the command in the draft?

In TypeWraith, `.pa` marks a page break, `.he` and `.fo` set headers and footers, and `.lm` and `.rm` set margins. I extended that pattern with `.ai <instruction>` for a rewrite and `.ghost [n]` to continue writing.

When I reopen a draft, `.ai tighten` is still there alongside the passage. I can see what I asked for, revise the instruction, or run it again. Because the command is plain text, I can also copy it or keep it in a source export. The instruction stays with the writing, where I’ll look for it next time.

## What I put around that idea

I made TypeWraith keyboard-first, with two key modes: Classic (`^K`, `^O`) and Compatible (`Alt+K`, `Alt+O`). Compatible mode avoids taking over `Ctrl+V`. The AI features include tighten, proofread, summarize, translate and tone directives, plus `.ghost` continuation at the end of a document. Suggestions appear as ghost text with a word-level diff and become one undoable edit when accepted.

I also built source and rendered previews, directive autocomplete, an `Alt+H` help overlay, a directive outline, focus mode, typewriter scrolling and a print/PDF preview that honors the layout commands. Drafts are stored in IndexedDB, with recovery drafts and five retained snapshots. Writers can export Markdown, plain text or source that keeps the directives.

The live demo runs on Cloudflare Workers with Workers AI. A SQLite-backed Durable Object enforces a shared daily request allowance. Before a rewrite is sent, the UI shows the request for review; the model's suggestion remains separate until I accept it.

## How I used Kiro

I used Kiro to plan the work and encode some of the project’s boundaries, not just to generate code. The repository contains the specs, steering, hooks, skills and configuration so those choices can be checked.

I started with a requirements-first spec: more than 180 EARS acceptance criteria, a design document and 117 subtasks linked to requirements. I wrote a small script to build Kiro’s checkbox task list from the milestone files. Reviewing the spec caught a deprecated model name, duplicate criterion IDs and a type that would have coupled the command engine to CodeMirror. Later, I recorded an independent application audit as a bugfix spec with numbered defects, expected behavior and invariants to preserve.

I added four steering files for the product, stack, file tree and tests. Six hooks run targeted formatting, check pure-module boundaries, regenerate the key reference when the keymap changes, guard secret files, run verification after spec tasks and expose Git status at session start. Five project skills describe the invariants and repeatable workflows for demos, dot commands, key bindings and prompts. The repository also includes a configured read-only reviewer agent and a Playwright MCP configuration. The end-to-end suite itself runs through Playwright directly, so it does not depend on an MCP client.

The constraint I found most valuable was keeping `src/commands/`, `src/ai/` and `src/mailmerge/` free of React and CodeMirror imports. The command engine returns intents, and the editor adapter applies them. That lets me test parsing and key sequences in Node and keeps editor-specific behavior in one place.

I also added six property-based test files with `fast-check` for the parser, key sequence machine, ghost state machine, accept-then-undo behavior and Unicode columns. The tests exposed an empty replacement that is a true no-op and an invalid Unicode test assumption about cursor offsets inside grapheme clusters. Those were useful corrections because Hindi text and combining characters matter to the product.

## What testing changed

Testing and rehearsal changed the implementation in concrete ways. The AI target resolver once included the directive line when the directive sat immediately above its paragraph; the ghost diff made that visible. A deployed same-origin request was rejected by a CORS allowlist that only knew `localhost`, so I changed the Worker to allow its own origin. The smaller model returned the instruction word instead of a rewrite, so I moved the demo to Llama 3.3 70B. An autocomplete delay also swallowed an immediate Enter; removing that delay fixed the local synchronous completion flow.

For the submission build, the recorded checks passed 206 unit and property tests and 52 Chromium end-to-end tests. I also checked the live demo in a fresh browser: run a real rewrite, accept it, save, reload and confirm the accepted text returns. The exact commands and evidence are in the [Kiro usage write-up](KIRO_USAGE.md).

## What I would build next

I would first improve proofread mode so it can present annotations instead of replacement text. I would also make the five retained recovery points visible in a snapshot browser. MailMerge remains a later feature so it does not complicate the writing flow. A service worker would be a separate step toward a fully offline install.

I have kept the current scope focused on the writing loop: put an instruction in context, review the change, accept or reject it, and keep the draft recoverable. I would rather make that loop dependable than add more commands before the core feels clear.

## Try it

- [Open the live TypeWraith demo](https://typewraith.championsprep.fyi)
- [Browse the source on GitHub](https://github.com/aipankajsinghal/TypeWraith)
- [Read how I used Kiro](https://github.com/aipankajsinghal/TypeWraith/blob/main/docs/KIRO_USAGE.md)

I wrote this as part of the Kiroween 2026 hackathon, in the Resurrection category. `#KiroweenHackathon26`

<!-- Add the public YouTube demo URL here after recording and uploading it. -->
