# rStats.js formal verification pilot

This directory is an isolated Lean 4 + Mathlib project. It is deliberately
separate from the JavaScript build and does not change runtime code.

## Scope of the pilot

The first subject is the foundational descriptive-statistics layer:

- arithmetic mean;
- population variance and sample variance;
- covariance;
- Pearson correlation.

The initial files establish exact-real-number specifications and a small set
of elementary theorems. The scope will expand only after the Lean project
builds successfully and the specifications have been checked against the
actual public rStats.js API and implementation.

## What a Lean proof does and does not establish

A theorem in this project establishes a proposition about the definitions and
assumptions formalized here. It does not automatically establish that a
JavaScript function implements those definitions.

In particular, JavaScript Number uses IEEE-754 binary floating-point
arithmetic, whereas these initial specifications use exact real numbers.
Implementation correspondence and numerical error bounds are separate
verification obligations.

The pilot will therefore track three distinct claims:

1. Mathematical specification: definitions and theorems are checked by Lean.
2. Implementation correspondence: tests or a verified translation connect
   the JavaScript implementation to the formal specification.
3. Numerical behavior: rounding, cancellation, overflow, underflow, and
   exceptional inputs are assessed separately.

A passing lake build is required before any theorem is described as verified.
The GitHub Actions workflow is the authoritative build check for this pilot.

## Local reproduction

From this directory, with Lean 4.19.0 and Lake installed, run:

    lake update
    lake build

Mathlib is pinned to the matching v4.19.0 release for reproducibility.

## Branch isolation

This pilot is maintained on chatgpt/lean-foundations. It must not modify
other branches, open a pull request, or merge into the default branch without
the repository owner's explicit instruction.
