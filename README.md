# codemaths-leancode — Open-Source Pure Lean 4 Proof Exercises

Open-source, kernel-verified, LeetCode-style theorem-proving exercises for **CodeMaths** ([codemaths.xyz/exercises](https://codemaths.xyz/exercises)), licensed under **GNU AGPL-3.0-only** ([`LICENSE`](./LICENSE)).

Every exercise runs in **pure Lean 4 (`Init`) with zero Mathlib required** so learners can solve and verify proofs directly in the browser via Lean 4 WebAssembly.

## Repository Layout
- [`manifest.json`](./manifest.json) — Content version, supported Lean toolchain, and topic definitions.
- `exercises/<topic>/<NNN>-<slug>.json` — One human-readable JSON file per exercise (conflict-free for community PRs).
- `schemas/` — JSON Schemas for `manifest.json` and individual exercises.
- `scripts/validate.mjs` — Validates metadata, unique numbers/slugs/theorem names, `sorry` presence in starters, and anti-cheat checks in solutions.
- `scripts/build-bundle.mjs` — Compiles `dist/exercises.bundle.json` and per-topic `dist/topics/*.json`.
- `scripts/verify-lean.mjs` — Kernel-verifies every starter, solution, and locked `__CodeMathsJudge` type check with real Lean 4 (`Init` only).

## Contributing a New Exercise
1. Add `exercises/<topic-id>/<NNN>-<slug>.json` following [`schemas/exercise.schema.json`](./schemas/exercise.schema.json).
2. Keep proofs **pure Lean 4 (`Init`)** — no `import Mathlib` or `import Std`, and no `sorry`/`admit`/`axiom`/`unsafe`/`partial` in `solutionCode`.
3. Validate, compile, and kernel-verify locally:
   ```bash
   npm run build
   npm run verify:lean
   ```
4. Open a pull request — CI automatically verifies every starter, solution, and judge check with Lean 4.24.0.

## Syncing into CodeMaths (`codemaths-xyz-next`)
Copy [`dist/exercises.bundle.json`](./dist/exercises.bundle.json) into `codemaths-xyz-next/src/data/leancode-exercises.json`.

## License
Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0-only)**. See [`LICENSE`](./LICENSE) for full terms.
