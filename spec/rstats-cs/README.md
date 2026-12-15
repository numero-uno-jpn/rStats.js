# rStats Common Specification (rStats-CS)

This directory contains the language-neutral public contracts for rStats functions.

## Status

- Format version: `0.1.0` (experimental)
- Current scope: 88 draft function contracts (9 hypothesis tests, 60 distribution functions, 18 descriptive functions, and 1 generalized linear model)
- Compatibility: additive only; this directory does not alter the runtime API.
- License: MIT, subject to the repository license and provenance policy.

## Layout

- `catalog.json`: index of function specifications.
- `common-types.json`: registry of language-neutral type IDs referenced by contracts. Numeric/string/boolean vectors and matrices declare a scalar `elementType`; vectors of records or semantic values declare an `itemType`; string-keyed maps declare a `valueType`. Fixed-length vectors may declare `length`. Records may contain typed, required/optional fields (field IDs preserve public property casing, including uppercase names such as `B`) and may be recursive for syntax trees; semantic variant cycles are rejected. Semantic types may declare `acceptedValues` for finite string domains and a `variants` list of referenced common type IDs when their alternatives are structurally expressible; prose remains authoritative for alternatives involving literals, omission, or function-specific conditions.
- `schema/`: JSON Schema definitions for catalogues, function contracts, and shared types.
- `functions/`: one JSON file per function contract.

## Validation

Run:

```sh
npm run spec:validate
```

Validation combines five checks:

1. **Bootstrap invariants** — catalogue/file consistency, unique function and overload IDs, required
   sections, contiguous argument positions, nested option IDs, prerequisite argument references, primitive default types, and default membership in accepted-value sets (all option definitions use the canonical `options` array), function-name consistency, shared-type references (including scalar element types, vector item types, map value types, fixed vector lengths, record field types, option-descriptor alignment with shared record fields, and acyclic semantic variant references), interface-control references, and equality between UI choices and option accepted-value lists. Verification references are checked for category, existence, regular-file status, and repository containment.
2. **JSON Schema** — Ajv CLI `5.0.0`, explicitly configured for Draft 2020-12, validates the catalogue,
   shared-type registry, and every function contract. The schema constrains option metadata, accepted
   value strings, and error/warning condition objects.
3. **Schema regression probes** — canonical documents must pass; mutations with unknown properties,
   invalid option/result required-flag types, duplicate accepted values, non-string accepted values, unsupported error kinds, malformed error metadata, and malformed verification metadata, invalid fixed vector lengths, malformed shared record fields, non-string overload result types, undocumented option IDs and option type/requiredness/accepted-value drift from shared records must fail.
4. **TypeScript API consistency** — the Compiler API checks runtime-value exports from both the declared implementation source and every mapped public package entry point (unmappable or missing entry sources fail closed), verifies that both resolve to the same symbol, and checks overload counts,
   argument counts/names/order/optionality, option-property names and requiredness, primitive option
   categories, finite string-literal accepted-value sets (including string/object unions and nested records), nested object
   option properties, direct literal defaults visible in the implementation body, and argument, option, and object-result field shapes where the common-type registry provides machine-checkable metadata. An overload may override the function-level result type with `resultType` when its return shape differs from sibling overloads. This includes scalar/vector/matrix alternatives, fixed-length tuples, arrays of declared record items, typed string-keyed maps, string formula inputs, column-oriented data-frame index signatures, and explicitly declared record fields, including recursive syntax-tree records and specialized hypothesis-test result records; ambiguous or under-specified record alternatives are not inferred. It respects only the explicitly supported `overload == name` result-field condition; other conditions are not guessed. Result fields can declare `required` when their TypeScript optionality is part of the contract. It checks semantic variants only when their alternatives are statically expressible, including explicitly described record fields. Semantic alternatives without variants and record types without field metadata remain unverified. If any constituent can only be classified as unverified, the whole shape check is reported as unverified rather than accepted as a verified match. Fixed-length vector contracts (such as a two-count pair) require a TypeScript tuple of the declared length. It does not infer statistical constraints, defaults supplied through helpers or computed expressions, undeclared nested discriminated unions, or record structure from shared-type IDs.
5. **Expression syntax** — a restricted parser validates every declarative constraint and interface `visibleWhen` / `enabledWhen` condition without evaluating it. Constraint identifiers are allowlisted (`value`, `family`, `link`); interface conditions are limited to the `overload` selector and known overload IDs. It rejects JavaScript syntax, unknown identifiers/function calls, property access, assignments, and malformed expressions.

Ajv CLI is invoked at a pinned version through `npx`; it is a development/CI validator only and is not
a runtime dependency of rStats.js.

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

The experimental catalogue currently contains eighty-eight drafts:

- `tTest`: two overloads; hypothesis-test options and test-result fields.
- `corTest`: two-sample and formula/data-frame overloads; Pearson, Kendall, and Spearman correlation tests, alternative hypotheses, exact/asymptotic p-values, confidence intervals, and missing-row handling.
- `fisherTest`: exact conditional test for 2 × 2 and r × c contingency tables, odds-ratio estimates and intervals, mid-p option, and Monte Carlo p-values.
- `chisqTest`: goodness-of-fit and independence tests, factor-vector overload, Yates correction, Monte Carlo p-values, and optional N−1 statistic.
- `ksTest`: one-sample against a CDF and two-sample Kolmogorov-Smirnov tests, exact/asymptotic p-values, and formula overload.
- `wilcoxTest`: one-sample and paired signed-rank tests, two-sample rank-sum tests, exact conditional procedures, Hodges-Lehmann estimates, and formula overload.
- `pAdjust`: multiple-comparison p-value adjustment methods, method aliases, NaN preservation, and comparison-count boundaries.
- `shapiroTest`: Shapiro-Wilk normality test, missing-value handling, sample-size limits, and test-result metadata.
- `binomTest`: exact binomial test, scalar/pair count forms, probability-ordering p-value, and Clopper-Pearson interval.
- `dnorm`, `pnorm`, `qnorm`, `dt`, `pt`, `qt`, `dgamma`, `pgamma`, `qgamma`, `dexp`, `pexp`, `qexp`, `dunif`, `punif`, `qunif`, `dbinom`, `pbinom`, `qbinom`, `dpois`, `ppois`, `qpois`, `dbeta`, `pbeta`, `qbeta`, `dchisq`, `pchisq`, `qchisq`, `dcauchy`, `pcauchy`, `qcauchy`, `dlnorm`, `plnorm`, `qlnorm`, `dweibull`, `pweibull`, `qweibull`, `dpareto`, `ppareto`, `qpareto`, `dtriang`, `ptriang`, `qtriang`, `dlaplace`, `plaplace`, `qlaplace`, `df`, `pf`, `qf`, `dlogis`, `plogis`, `qlogis`, `darcsine`, `parcsine`, `qarcsine`, `dinvgamma`, `pinvgamma`, `qinvgamma`, `dkumar`, `pkumar`, and `qkumar`: vectorized density or mass, cumulative probability, and inverse quantile functions for normal, Student t, gamma, exponential, uniform, binomial, Poisson, beta, chi-squared, Cauchy, log-normal, Weibull, Pareto, triangular, Laplace, F, logistic, arcsine, inverse-gamma, and Kumaraswamy distributions. Tail, log-probability, central/noncentral, and boundary conventions are described per family.
- `glm`: formula/data-frame and matrix interfaces, family/link selection, nested options, missing-row actions,
  convergence controls, warnings, and formula-only result fields.

These are design probes, not yet stable public contracts. In particular, the GLM contract intentionally records
the distinction between formula and matrix forms. Do not infer that the two interfaces accept identical option
types or expose identical result fields.


## Verification references

Each function contract may include an optional `verification` section with repository-relative
`tests`, `fixtures`, and `oracle` path arrays. These are traceability links to existing project
assets, not a claim that every linked test covers every contract clause. The bootstrap validator
checks that each path is unique within its category, uses the expected directory (`test/`, `test/fixtures/`, or `oracle/`), resolves inside both the repository and its declared category directory even through symlinks, and names a regular file.
The references do not copy fixture values into the contract, generate new expected results, or
execute statistical calculations.


## Public API inventory and coverage

The package currently exposes the root entry point and 17 subpath entry points (18 API entry points in total, excluding `./package.json`). The root entry point is not the whole package API: several areas are intentionally exposed only through their dedicated subpaths.

Build a declaration-level inventory of every export path, including value and type exports, aliases, callable overloads, and directly declared public class members:

```sh
npm run spec:inventory
```

This writes `generated/public-api-inventory.json`. To compare callable exports against function contracts by exact TypeScript implementation source and symbol, and to list non-function exports as explicit gaps:

```sh
npm run spec:coverage
```

This writes `generated/public-api-coverage.json`. The coverage command exits non-zero when callable exports lack exact contract mappings, overload counts differ, or catalog contracts are orphaned. A `covered-shape` result means only that implementation identity and overload count match; it does not imply complete semantic, error, warning, default, or numerical coverage. Non-function exports are inventoried but remain uncovered until a suitable type/value contract or a documented exclusion is added.

The inventory is generated from package export declarations and the TypeScript Compiler API. It is not a runtime export-parity test. The generated files are not committed automatically; review them before committing a baseline.
