# codemaths-leancode — Open-Source Pure Lean 4 Proof Exercises

Open-source, kernel-verified, LeetCode-style theorem-proving exercises for **CodeMaths** ([codemaths.xyz/exercises](https://codemaths.xyz/exercises)), licensed under **GNU AGPL-3.0-only** ([`LICENSE`](./LICENSE)).

Every exercise runs in **pure Lean 4 (`Init`) with zero Mathlib required** so learners can solve and verify proofs directly in the browser via Lean 4 WebAssembly.

## Problem Catalog (60 Exercises · 10 Topics)
- **Logic** (12): Modus Ponens, Conjunction/Disjunction Commutativity & Associativity, Distributivity, Contrapositive, Currying, De Morgan (Or), Double & Triple Negation, Constructive `¬¬(P ∨ ¬P)`
- **Natural Numbers** (7): Addition Zero/Cancellation, Multiplication Zero/Commutativity, Even + Even, Parity Dichotomy, Divisibility of Linear Combinations
- **Induction** (8): `Nat` Zero-Add/Assoc/Comm, Gauss's Sum, Sum of Odd Numbers = `n²`, Sum of Powers of Two, `n < 2^n`, Sum of Squares Formula
- **Lists** (10): Append Nil, Length of Append, Map over Append/Length/Composition, Reverse Length/Append/Involution, Filter Length Bound & Idempotence
- **Quantifiers** (4): `∃` → `∀` Witness Lifting, Negation of Existential, Frobenius Rule, Russell's Barber Paradox
- **Classical Logic** (4): Peirce's Law, Drinker's Paradox, Material Implication, Classical De Morgan (And)
- **Functions & Relations** (5): Composition of Injections/Surjections, Left/Right Inverses, Uniqueness of Two-Sided Inverse
- **Data Structures** (3): Binary Tree Mirror Involution, Mirror Preserves Size, Tree Map Composition
- **Verified Algorithms** (4): Tail-Recursive Sum Equivalence, Tail-Recursive Reverse Equivalence, Insertion Sort Length & Sortedness
- **Set Theory** (3): Set De Morgan Union, Cantor's Theorem, Lawvere's Fixed-Point Theorem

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
3. If your exercise declares helper functions or inductive types, pin their defining equations by `rfl` in `extraJudgeChecks` so the locked judge prevents tampering.
4. Validate, compile, and kernel-verify locally:
   ```bash
   npm run build
   npm run verify:lean
   ```
5. Open a pull request — CI automatically verifies every starter, solution, and judge check with Lean 4.24.0.

## Syncing into CodeMaths (`codemaths-xyz-next`)
Copy [`dist/exercises.bundle.json`](./dist/exercises.bundle.json) into `codemaths-xyz-next/src/data/leancode-exercises.json`.

## License
Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0-only)**. See [`LICENSE`](./LICENSE) for full terms.
