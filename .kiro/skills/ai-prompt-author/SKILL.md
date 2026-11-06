---
name: ai-prompt-author
description: Add or tune AI prompt templates and request handling in the TypeWraith Cloudflare Worker. Use when adding an AI directive, adjusting context budgets, or preparing Phase 2 MailMerge personalisation.
---

# AI Prompt Author

Prompts live in `worker/src/prompts.ts`; transport lives in `worker/src/providers/` and the SSE layer.

## 1. Shared rules

- The system preamble must require **only the replacement or continuation text**, with no fences, headings, or commentary.
- Preserve the author's language unless the directive asks for translation.
- Providers are interchangeable; do not depend on provider-specific message formatting.
- Prompts never contain credentials, request IDs, or internal file paths.

## 2. Budget

- Total budget: ~8,000 tokens, approximated as `chars / 4`.
- Truncate the oldest context first.
- Target text: ≤ 4,000 chars.
- `.ghost`: preceding ≤ 1,500 words, tail-truncated (keep the most recent text).

## 3. Directive builders

| Directive | Type | Special rule |
|-----------|------|--------------|
| `.ai tighten` | replace | keep meaning, reduce wordiness |
| `.ai tone formal` | replace | preserve facts |
| `.ai translate <lang>` | replace | output only the translation |
| `.ai proofread` | replace | return the corrected paragraph, not commentary |
| `.ai summarize` | replace | keep the summary proportional to the input |
| `.ai personalise` (Phase 2) | replace | use only provided CSV fields |
| `.ghost [n]` | insert | continue in the author's voice, ~n words, default 120 |

## 4. Personalisation safety (Phase 2)

- Include a `RECIPIENT DATA` block verbatim from the CSV row.
- State explicitly: do not invent employers, titles, locations, relationships, or achievements.
- Restrict the transformation to the template text plus provided values.
- Preview and acceptance are mandatory before export.

## 5. Transport

- Keep the SSE contract stable: `meta`, `delta`, `done`, `error`, plus `: ping` heartbeats.
- Errors are generic; never echo upstream bodies.
- Never log document text, prompts, or credentials.
- Enforce size limits before building a prompt.
- Cancellation must abort the upstream request; one request in flight.

## 6. Tests and docs

- Unit-test prompt assembly and truncation boundaries; snapshot the system preamble if helpful.
- E2E uses the mock stream, not a real model.
- Update `design.md` §3.3 and `docs/DOT_COMMANDS.md` when a directive changes.
- If a new directive changes product behaviour, update `requirements.md` first.
