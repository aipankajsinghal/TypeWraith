# M0 — Scaffold and Tooling

**Priority**: P0  
**Depends on**: —  
**Status**: complete (deployed to Cloudflare Workers; see `wrangler.jsonc` and `.github/workflows/deploy.yml`)  
**Requirements**: NFR-006, NFR-007-AC-5, CON-004

## Goal

A runnable Vite + React + TypeScript app with strict typing, a test harness, and CI that fails on typecheck, lint, test, or build errors.

## Deliverables

- `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`
- `index.html`, `src/main.tsx`, `src/App.tsx`
- `tailwind.config.js` (optional) and `src/index.css` (CSS variables)
- `.eslintrc`/`eslint.config.js`, `.prettierrc`
- `.github/workflows/ci.yml`
- Empty module folders matching `structure.md`

## Subtasks

- [x] `T-M0-01` — Create `package.json` scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `lint:fix`, `verify`, `test:unit`, `test:e2e`, `worker:dev`, `docs:keys` (`NFR-006-AC-5`)
- [x] `T-M0-02` — Configure TypeScript strict mode and path-free relative imports (`NFR-006-AC-1`)
- [x] `T-M0-03` — Scaffold Vite + React entry point that renders a placeholder shell (`CON-004-AC-1`)
- [x] `T-M0-04` — Add Tailwind and base phosphor CSS variables (`--bg`, `--fg`, `--dim`, `--accent`)
- [x] `T-M0-05` — Add ESLint + Prettier and make `lint` fail on warnings (`NFR-006-AC-2`, `NFR-006-AC-3`)
- [x] `T-M0-06` — Add Vitest with a DOM-free unit project and one smoke test
- [x] `T-M0-07` — Add Playwright with Chromium and one boot smoke test
- [x] `T-M0-08` — Create the empty directory skeleton from `structure.md` so later tasks have a home
- [x] `T-M0-09` — Add CI: install, typecheck, lint, unit tests, build (`NFR-006-AC-5`)
- [x] `T-M0-10` — Pin dependency versions only after verifying they exist (structure.md rule)
- [x] `T-M0-11` — Once `lint:fix` and `verify` exist, set `"enabled": true` in `lint-on-save.json` and `verify-after-task.json`; confirm all hooks load in Kiro and `node scripts/check-pure-modules.mjs` exits 0
- [x] `T-M0-12` — Add `npm run verify` = typecheck + lint + unit tests for the post-task hook
- [x] `T-M0-13` — Add a `tasks.md` adapter check: `/spec run typewraith-mvp` sees the milestone tasks
- [x] `T-M0-14` — Deploy target is Cloudflare. Check Cloudflare's current docs and confirm whether to serve the SPA as Workers static assets from the gateway Worker (preferred, same origin) or from Cloudflare Pages; record the decision in `design.md` and make the empty shell deploy on day one (`CON-004-AC-3`)
- [x] `T-M0-15` — Add the Cloudflare deploy config (`wrangler.toml`/`wrangler.jsonc` and workflow) with SPA fallback and the correct base path
- [x] `T-M0-16` — Add an OSI license file (`LICENSE`, MIT or Apache-2.0) at the repository root (`CON-002-AC-4`)
- [x] `T-M0-17` — Add `scripts/build-kiro-tasks.mjs` and generate `tasks.md` from the subtask files
- [x] `T-M0-18` — Add `fast-check` as a dev dependency and one smoke property test so the PBT harness is proven wired (`NFR-007-AC-6`)
- [x] `T-M0-19` — Add a skeleton root `README.md` (pitch, tagline, run instructions, license) so the repo is presentable from the first push (`CON-002-AC-6`)
- [x] `T-M0-20` — Verify `.kiro/settings/mcp.json` starts the Playwright MCP (`@playwright/mcp`) in Kiro and can open the deployed shell (`CON-002-AC-7`)

## Tests

- Unit: a trivial assertion so the runner is proven wired.
- E2E: page loads and shows the placeholder title.
- CI: the workflow runs on push and fails when a type or lint error is introduced.

## Definition of Done

- [ ] `npm run build` succeeds
- [ ] `npm run typecheck`, `npm run lint`, `npm run test:unit` succeed
- [ ] CI is green on `main`
- [ ] No `any` in scaffolded code

## Notes / Risks

- Workers AI model availability affects M4, not M0. Verify it during M0 if possible.
- Keep the scaffold minimal; do not pre-build P1 screens.
