# Bugfix Spec Template

Kiro's bugfix workflow starts from a `bugfix.md` and then generates `design.md` and `tasks.md` for that bug.

To use this template:

1. Copy this folder to `.kiro/specs/<kebab-case-bug-name>/`.
2. Fill in `bugfix.md` with the defect, expected behaviour, and regression constraints.
3. Open a Kiro bugfix spec session (or run `/spec new <name>` and choose Fix a Bug) and point it at the folder.
4. Let Kiro generate `design.md` and `tasks.md`; add the property-based tests it proposes.
5. Link the finished bugfix spec from `docs/DEVLOG.md` and, if the bug affected the demo, from `docs/KIRO_USAGE.md`.

Do not run `/spec run bugfix-template`; it is a template, not an active bug.
