# TypeWraith Dot Commands

Dot commands are lines that begin with `.` at column 1. They are instructions, not content: rendered exports strip them, source export keeps them.

A line with leading whitespace before `.` is ordinary text. An unrecognised dot line is preserved everywhere.

## Classic commands

| Command | Meaning | Export behaviour |
|---------|---------|------------------|
| `.pa` | Page break | `---` in Markdown, `\f` in plain text |
| `.he <text>` | Header | Omitted from rendered text; honored by print (P1) |
| `.fo <text>` | Footer | Omitted from rendered text; honored by print (P1) |
| `.lm <n>` | Left margin | Omitted; reflow uses it (P1) |
| `.rm <n>` | Right margin | Omitted; reflow uses it (P1) |
| `.cp <n>` | Conditional page break | Omitted; print uses it (P1) |

`.lm`, `.rm`, and `.cp` require a numeric argument. `.pa` takes no argument.

## AI directives

```
.ai tighten
.ai tone formal
.ai translate hindi
.ai proofread
.ai summarize
.ai personalise   (Phase 2)
```

`.ai proofread` returns a corrected paragraph as a replace-type ghost suggestion in the MVP.

## Ghost continuation

```
.ghost        # default 120 words
.ghost 200    # approximately 200 words
```

`.ghost` is an insert-type suggestion: it uses the preceding text as context and inserts after the directive line, including at the end of the document. It never looks for a following paragraph.

## Autocomplete and help

Start a line with `.` and the editor offers the command list. After `.ai `, it offers `tighten`, `proofread`, `summarize`, `translate`, and `tone`. `Alt+H` opens the keyboard and dot-command reference.

## Running a directive

Put the cursor on the directive line or in its target paragraph. A bar appears with the directive, its target, and a **Run directive** button. Click it, or use:

- Compatible mode: `Alt+O`, then `A`
- Classic mode: `^OA`

The same bar always shows the next step: run, wait for the stream, accept with `^KG`/`Alt+K G`, or reject with `Esc`. It is not a one-time onboarding hint. Acceptance is one undoable transaction.

## Target resolution

For `.ai`:

1. A marked selection wins.
2. Cursor on the directive line → next non-empty paragraph.
3. Cursor inside a paragraph → that paragraph.
4. Otherwise, no request and an error state.

For `.ghost`:

1. Context is the text before the directive.
2. The insertion anchor is immediately after the directive line.
3. EOF is valid.

## Print preview

`Print` opens a paginated preview and then uses the browser's print dialog, so "Save as PDF" works without a PDF library.

- `.he <text>` and `.fo <text>` become the running header and footer. `#` is replaced with the page number.
- `.lm <n>` and `.rm <n>` add left and right margins in character units.
- `.pa` starts a new page.
- `.cp <n>` is conditional. The preview uses a 55-line page budget and breaks only when fewer than `n` lines remain.
- `.he`, `.fo`, `.lm`, and `.rm` apply to the whole document in the current implementation.

## Export

- **Markdown:** directives and formatting commands stripped; `.pa` becomes `---`, padded with blank lines so it renders as a horizontal rule and never as a setext heading underline; unknown dot lines preserved.
- **Plain text:** directives stripped; `.pa` becomes a form feed; unknown dot lines preserved.
- **Source:** every line preserved exactly, suitable for backup and re-import.

## Phase 2 extension

`registerDotHandler(name, handler)` in `src/commands/dot-parser.ts` registers a custom dot command. A Phase 2 `.ai personalise` or merge directive can be added without changing the editor or keymap.
