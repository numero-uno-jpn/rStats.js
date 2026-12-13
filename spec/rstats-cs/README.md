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
consistency, unique function, overload, and field IDs, required sections, contiguous argument positions, nested option IDs, function-name consistency,
shared-type references, and interface-control references. Ajv CLI `5.0.0`, explicitly configured for JSON Schema Draft 2020-12,
validates the catalogue, shared-type registry, and every function contract. The Ajv regression probe
requires canonical documents to pass and malformed mutations to fail. The TypeScript Compiler API
checker verifies runtime-value exports, overload counts, argument counts/names/order/optionality,
option-property names and requiredness, primitive option categories, finite string-literal accepted-value sets (including nested records), and nested object option properties, and object-result field presence
and primitive categories. It respects simple `overload == name` result-field conditions. It does not
infer semantic types, accepted-value meaning, statistical constraints, defaults, nested discriminated
unions, or scalar/vector element types from TypeScript declarations. The function schema strictly
checks option metadata and accepted-value strings. Finally, the constraint-expression validator parses
every declarative constraint using the restricted grammar below. It rejects JavaScript syntax,
unknown function calls, property access, and malformed expressions; it never evaluates them. Ajv CLI
is invoked at a pinned version through `npx`; it is a development/CI validator only and is not a
runtime dependency of rStats.js.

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
The parser accepts identifiers (such as `value`, `family`, and `link`), signed or unsigned numeric
literals (including decimal and exponent notation), string/boolean/null literals, comparison operators
(`==`, `!=`, `<`, `<=`, `>`, `>=`), boolean operators (`and`, `or`, `not`), parentheses, and only
these fixed predicates: `isFinite(identifier)`, `allFinite(identifier)`, and
`allNonNegativeFinite(identifier)`. No other function calls, property access, assignments, or arbitrary
code are allowed. Parsing establishes syntactic validity only; it does not evaluate a constraint or
prove that its expression is statistically correct.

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
