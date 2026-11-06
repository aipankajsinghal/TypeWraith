# Bugfix Analysis — <short bug title>

**Spec name**: `<kebab-case-bug-name>`  
**Status**: template (copy before use)  
**Severity**: <blocker | major | minor>  
**Reported**: <date and context>

> This is a template. Copy `bugfix-template/` to `.kiro/specs/<kebab-case-bug-name>/`, rename the folder, and replace every placeholder. Then run the Kiro bugfix workflow to generate `design.md` and `tasks.md` for this bug. Do not run `/spec run` on `bugfix-template` itself.

## 1. Current Behavior (Defect)

- WHEN <condition> THEN the system <incorrect behavior>.
- WHEN <condition> THEN the system <incorrect behavior>.

## 2. Expected Behavior (Correct)

- WHEN <condition> THEN the system SHALL <correct behavior>.
- WHEN <condition> THEN the system SHALL <correct behavior>.

## 3. Unchanged Behavior (Regression Prevention)

- WHEN <condition> THEN the system SHALL CONTINUE TO <existing behavior>.
- WHEN <condition> THEN the system SHALL CONTINUE TO <existing behavior>.

## 4. Reproduction

1. <step>
2. <step>
3. <step>

**Expected**: <what should happen>  
**Actual**: <what happens instead>

Include a minimal fixture where possible (`tests/fixtures/...`), and note whether the bug is deterministic.

## 5. Constraints

- Do not change: <files, APIs, or behaviours that must stay stable>
- Must preserve: <requirement IDs or acceptance criteria>
- Out of scope: <tempting adjacent fixes that should not be bundled>

## 6. Suspected Area

- <module or file>
- <module or file>

## 7. Verification

- [ ] A failing test reproduces the defect before the fix (property-based where the bug is an invariant).
- [ ] The fix makes the test pass.
- [ ] The unchanged-behaviour tests still pass.
- [ ] `npm run verify` is green.
- [ ] The bug and root cause are recorded in `design.md`.
