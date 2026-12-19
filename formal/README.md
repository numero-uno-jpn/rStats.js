# rStats.js formal verification pilot

> **Status: closed (2026-12-19).** This was a limited feasibility experiment.
> No further formalization or implementation work is planned on this branch
> unless the repository owner explicitly reopens it.

This directory is an isolated Lean 4 + Mathlib project. It is deliberately
separate from the JavaScript build and does not change runtime code.

## Closure record

The pilot is complete. The final recorded branch head before this closure
entry was `7d76c2c620000fc36e6a390464f60f735d3696f2`. At that point, the
Lean 4.19.0 / Mathlib project built successfully in GitHub Actions, including
the initial mean and variance formalizations.

The experiment established that selected mathematical definitions and
theorems can be expressed and checked in Lean. It did **not** establish that
the corresponding rStats.js JavaScript implementations are correct.

The main unresolved issue is the trusted connection between source code and
formal specification. A manually authored Lean model can contain incorrect
assumptions or fail to represent the JavaScript implementation. Even a
mechanical translation would require a justified and validated translation
process. Lean's kernel checks proofs relative to the Lean definitions and
axioms; it does not independently certify that those definitions faithfully
represent rStats.js, nor does it prove JavaScript runtime behavior.

For that reason, this pilot is not being presented as a proof of rStats.js
correctness. The branch is being left as an archived experiment and will not
be expanded, merged, or used as a required part of the rStats.js release
process. Reopening the work would require a separately agreed plan for
source-to-specification correspondence and floating-point semantics.

## Scope of the pilot

The initial intended subject was the foundational descriptive-statistics
layer:

- arithmetic mean;
- population variance and sample variance;
- covariance;
- Pearson correlation.

The completed formalization in this pilot is limited to the definitions and
theorems actually present in the Lean source files. The intended list above
must not be read as a claim that all four subjects were fully formalized.

## What a Lean proof does and does not establish

A theorem in this project establishes a proposition about the definitions and
assumptions formalized here. It does not automatically establish that a
JavaScript function implements those definitions.

In particular, JavaScript Number uses IEEE-754 binary floating-point
arithmetic, whereas these initial specifications use exact real numbers.
Implementation correspondence and numerical error bounds are separate
verification obligations.

The pilot therefore distinguished three claims:

1. Mathematical specification: definitions and theorems are checked by Lean.
2. Implementation correspondence: tests or a verified translation connect
   the JavaScript implementation to the formal specification.
3. Numerical behavior: rounding, cancellation, overflow, underflow, and
   exceptional inputs are assessed separately.

A passing Lake build is required before any theorem is described as verified.
The GitHub Actions workflow was the authoritative build check for this pilot.

## Local reproduction

From this directory, with Lean 4.19.0 and Lake installed, run:

    lake update
    lake build

Mathlib is pinned to the matching v4.19.0 release for reproducibility.

## Branch isolation

This pilot was maintained on `chatgpt/lean-foundations`. It must not modify
other branches, open a pull request, or merge into the default branch without
the repository owner's explicit instruction. The pilot is now closed; this
branch is retained as an experimental record, not as an active development
line.
