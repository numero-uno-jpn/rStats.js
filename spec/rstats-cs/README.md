# rStats Common Specification (rStats-CS)

This directory contains the language-neutral public contracts for rStats functions.

## Status

- Format version: `0.1.0` (experimental)
- Initial scope: three representative function contracts (`tTest`, `dnorm`, and `glm`)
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
npm run spec:validate
```

Validation combines five checks. The repository-owned bootstrap checker verifies catalogue-to-file
consistency, unique function and field IDs, required sections, argument positions, and shared-type
references. Ajv CLI `5.0.0`, explicitly configured for JSON Schema Draft 2020-12, validates the
catalogue, shared-type registry, and every function contract against their respective schemas. Ajv CLI is invoked at a pinned version through `npx`; it is a development/CI
validator only and is not a runtime dependency of rStats.js. The follow-up regression probe
checks that each schema accepts its canonical document and rejects an unexpected top-level
property. The TypeScript Compiler API check resolves the source entry points corresponding to the package's declared type exports. For every catalogue function it verifies runtime-value export, overload count, and each overload's argument count, names, order, and required/optional status. For options records it also checks the declared property names and required/optional status, and compares primitive string/number/boolean categories when the contract uses those primitive type IDs. It intentionally does not infer semantic types from TypeScript unions, validate accepted-value sets or constraints, or compare defaults (which are not represented reliably in declaration types), nested discriminated-union branches, or result-field presence and primitive string/number/boolean categories for object-shaped returns, respecting simple `overload == name` field conditions; scalar/vector returns are skipped. The function schema also validates option-descriptor metadata such as applicability, prerequisites, and inclusive range bounds, and its regression probes check rejection of unknown option/error properties, invalid required-flag types, and non-string accepted-value entries. The constraint-expression validator parses every declarative constraint using the restricted grammar below and rejects JavaScript syntax, unknown function calls, property access, and malformed expressions. It never evaluates an expression.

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


## Declarative constraint expressions

The `expression` field of a constraint is a restricted expression string, not executable JavaScript.
The initial grammar supports identifiers (such as `value`, `family`, and `link`), numeric and string
literals, comparison operators (`==`, `!=`, `<`, `<=`, `>`, `>=`), boolean operators
(`and`, `or`, `not`), parentheses, and only these fixed predicates: `isFinite(identifier)`,
`allFinite(identifier)`, and `allNonNegativeFinite(identifier)`. No other function calls, property
access, assignments, or arbitrary code are allowed. A future validator must parse this grammar rather
than evaluate the expression as JavaScript.

GUI metadata is advisory presentation metadata. It must not change statistical validity or runtime
behavior. Conditions such as `visibleWhen` and `enabledWhen` are UI rules, not statistical
constraints.

## Current coverage

The experimental catalogue currently contains three drafts:

- `tTest`: two overloads; hypothesis-test options and test-result fields.
- `dnorm`: vectorized scalar/array input, output-shape preservation, and degenerate standard-deviation behavior.
- `glm`: formula/data-frame and matrix interfaces, family/link selection, nested options, missing-row actions,
  convergence controls, warnings, and formula-only result fields.

These are design probes, not yet stable public contracts. In particular, the GLM contract intentionally records
the distinction between formula and matrix forms. Do not infer that the two interfaces accept identical option
types or expose identical result fields.
