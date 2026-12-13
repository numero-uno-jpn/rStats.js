# rStats Common Specification (rStats-CS)

This directory contains the language-neutral public contracts for rStats functions.

## Status

- Format version: `0.1.0` (experimental)
- Initial scope: one representative function contract, `tTest`
- Compatibility: additive only; this directory does not alter the runtime API.
- License: MIT, subject to the repository license and provenance policy.

## Layout

- `catalog.json`: index of function specifications.
- `common-types.json`: registry of language-neutral type IDs referenced by contracts.
- `schema/`: JSON Schema definitions for catalogues, function contracts, and shared types.
- `functions/`: one JSON file per function contract.

## Validation

Run:

```sh
node scripts/rstats-cs/validate.mjs
```

The bootstrap validator checks JSON parsing, catalogue-to-file consistency, unique function IDs,
required top-level sections, and referenced shared type IDs. It deliberately does not claim full
JSON Schema Draft 2020-12 validation. A standards-compliant schema validator will be added when
the repository adopts an explicit validator dependency.

## Contract authoring rules

1. The contract describes externally observable behavior, not implementation details.
2. Do not infer defaults, accepted inputs, or errors from a function name. Confirm them from the
   current public declaration, implementation documentation, and tests.
3. Keep statistical validity constraints separate from GUI presentation conditions.
4. Use language-neutral type IDs. Language-specific types belong in implementation adapters.
5. Mark incomplete semantics explicitly rather than filling gaps with assumptions.
6. Preserve the existing API. A discrepancy between this contract and the current implementation
   is a review item, not permission to change the implementation.

## Provenance

The initial `tTest` contract was authored from the repository's own public TypeScript declarations,
TSDoc, and implementation behavior. It does not reproduce third-party source code or documentation.
