# W5: the rStats-CS fields that tools fill (1.47.0 completion, briefs/w147/completion-plan.ja.md)

Worktree `.claude/worktrees/w147num`, branch `dev/w147-num`, from 128b0078f (2026-12-18). One agent, no other agents,
no push. Node v24.19.0 (`fnm exec`). No TSDoc prose written and llm-fill not run (the ChatGPT conversation writes the
missing TSDoc on another branch; llm-fill runs later).

Pending counts are those of the scaffold report (`spec/rstats-cs/generated/scaffold-report.json`, the same as a walk of
every contract's `pending`).

| field | before (128b0078f) | after |
|---|---|---|
| overload.description | 177 | 12 |
| option.description | 83 | 32 |
| argument.description | 267 | 249 |
| option.default | 8 (check-exports: 7) | 0 |
| result.fields | 587 | 0 |
| result.description (field TSDoc, new) | - | 112 |
| errors.warnings | 837 | 86 |
| errors.when (warning items, new) | - | 3153 |
| argument.constraints / option.constraints / option.conditional | 101 / 180 / 56 | unchanged |
| errors.conditions / semantics.details / interface.controls | 12 / 2 / 2 | unchanged |
| check-exports: shape checks not statically expressible | 84 | 1 |

## Baseline

- `scaffold --check` at 128b0078f: 12 files would change (verification lists gained test/unresolved147.test.ts and
  fuzz1351-multivariate-mds.test.ts, glmConfint's summary). Regenerated with item 1 (271e290c9).
- The runtime warning audit was run first, in the background (`npm run warning:audit -- /tmp/w5/audit/capture.jsonl`,
  src as at 128b0078f; the src is unchanged in W5): build, full suite 1153 files / 13567 tests passed (35 skipped),
  748 TSDoc examples, 35283 emissions, 3175 distinct source/message pairs from 237 sources. Its last step
  (test/warningAudit.validate.test.ts) fails on the known untranslated messages (thetaf's "n missing values deleted"
  and others: W2's catalogue work), not a W5 matter.

## 1. Overload summaries (271e290c9)

build-api-inventory gives each call signature its own TSDoc summary (the first paragraph of its declaration's
comment, `signature.getDocumentationComment`); build-ui-metadata carries it as an optional overload `description`
(ui-api-metadata.schema.json updated; rstats-ui's build-metadata.mjs picks named overload fields, so it is unaffected);
the scaffold writes it to the contract overload (provenance tsdoc). 177 -> 12: the 12 left are overloads without a
comment of their own (psmirnov 2, qsmirnov 2, cbind 2, rbind 2, naOmit 2, split 2-3, aggregate 2,
naiveBayesPredict 2, kernapply 2-3, trimWeights 2).

## 2. Options of inline type literals (271e290c9, 5b9a7003e)

The compiler attaches no JSDoc to members of an inline type literal written on one line (`{ /** doc */ sm?: ... }`:
`getLeadingCommentRanges` skips a comment on the previous token's line), so the inventory now reads the /** */
comment in the trivia before the member. The distributions' style `@param options.rate Rate. Default \`1\`.` (dotted
@param tags) documents the member (and its default). The "`member`: text" segments of an options @param (ginv's
"`tol`: relative tolerance ...") document members without TSDoc of their own (no default is read from that prose:
qrX's "whether the default `ncol` is ..." would give a wrong one). 83 -> 41 -> 32. Left (32): options documented only
in prose ("Support interval endpoints `a` and `b`": rarcsine, rlaplace, rpareto, rtriang 9; format/print/toBlocks's
backtransf, metaprop etc. none: free1waySummary, kalmanSmooth, tsCV, predictArima, naiveBayes's names, plot data ...).

Lead's added item: an argument of a later overload without its own @param falls back to the @param of the same name in
another overload (provenance tsdoc). 267 -> 249 here (18). The 27 later-overload arguments still pending have no
@param of that name in any overload on this branch (aggregate 2: x, by, fun; cbind/rbind 2: frames; kernapply 2-3;
naiveBayes 2: x, y, options; naiveBayesPredict 2, outer 2: options; powerRocTest 2-4: curve, roc1, roc2, parameters;
split 2-3: x, f, options; trimWeights 2: w, options). After the ChatGPT TSDoc is merged, a re-scaffold fills those
whose first overload it documents.

## 3. errors.warnings (15864c592)

`scripts/rstats-cs/build-warning-evidence.mjs` -> `spec/rstats-cs/warning-evidence.json` (committed, 351 kB), read by
the scaffold; `npm run spec:scaffold` runs it first (static part; the runtime part is kept from the file unless
`--capture` is given).
- Catalogue: read from src/format/warningCatalog.ts with the TypeScript parser (402 templates, 154 patterns). A
  message maps to an ID exactly, else by one pattern (a wrapping pattern such as `{variable}: {message}` only with a
  catalogued inner warning, as translateWarning), else by the templates as regular expressions.
- Static: the texts in src/ (literals, template literals with singular/plural `cond ? "a" : "b"` substitutions
  expanded, concatenations) matching a template or pattern, error messages left out (throw, new XError, check helpers),
  the catalogue and its translations left out; plus the audited inventory of experiments/w147/a/ (classification and
  supplement: file, function, target IDs), placed on its file's top-level declaration. Call graph: top-level
  declarations of src/, an edge for every identifier in a value position resolving to another one. No-warning
  evidence: nothing reached refers to src/internal/warnings.ts (unreported, and reported() on a result type without
  `warnings`, do not count), names a `warnings`/`warning` value (`warnings: []` does not count) or holds a site.
- Runtime: the capture above (source = the reporting public function).
- Checks: every function the capture saw warn has static warning machinery (0 contradictions); static recall of the
  runtime IDs per function 0.974 (234 functions); 8 catalogue IDs have no static site (built at run time: Fisher's
  rounding differences, cbind/rbind lengths, clm's gradient, lmer's eigenvalues, the counted wrapper).
- Result: 389 functions with warnings (3153 items: catalogue `id`, English template as `message`, `evidence`
  runtime/static, `when` "(pending)" pending), 450 with an empty list (no warning machinery reached: distributions,
  special functions, linear algebra, most descriptive and plot data), 86 still pending (they reach machinery but no
  warning could be named: summaries and vcov of fits that forward `fit.warnings`, results typed with `warnings` that
  may stay empty, ...). Schema: warning `id`, `evidence`, `provenance`, `pending`; validate.mjs checks ids against the
  catalogue. Hand-written lists are kept; one empty hand-written list the evidence contradicts is reported
  (`warningListsToReview`: tTest, 7 static IDs of its formula form).
- The static items are "may emit" (e.g. the formula machinery's warnings for every formula form, "NaNs produced" for
  189 functions that evaluate formula terms or link functions): 32 functions have more than 20 items (rmaGlmm 48,
  rmst2 37, add1 35, ...). `evidence` tells them from the observed ones.

## 4. Result fields (28b4d7ce5)

Why pending: the scaffold wrote only the shared `dataUsage` and left every object result's list pending. Now every
data property declared in src/ (methods left out) of the record variants of the overloads' return types: id, type
(RESULT_TYPES, learned types, string domains, primitives, else typescript-type), `tsType` (the union of the texts
where overloads or variants differ), `required` when the same in every overload that has it, TSDoc (else "(pending)",
pending description), `overload == "sig-NN" or ...` when only some overloads return it. 548 contracts, 5429 fields
(756 typescript-type, 269 conditional, 37 without `required`); 39 returns without records (arrays, typed arrays,
maps, functions, DataFrame and other index-signature types) settled with an empty list. Field descriptions pending: 112
(emmeans family 90: regrid, refGrid, pairs, emtrends, emmeans, contrast 15 each; lda 11; classIntervals 4 ...). A
machine list is merged field by field. check-exports reads the quoted/or overload selectors and compares the field's
tsType (6350 field checks of single-record overloads pass). Schema: result field `tsType`.

## 5. Undecided shape checks (c975a249b)

`check-exports.mjs --unverified` (and `--unverified-json <file>`) lists them with the reason. The 84, all limits of the
checker, no contract or type defect found:
- 79 numeric-result vs `VectorResult<T>` (a conditional type): now every branch is checked (number, Float64Array,
  number[]); all match.
- 2 pAdjust (options, method): p-adjust-method (accepted values) vs `PAdjustMethod | (string & {})`: a string domain
  now holds an open string (the contract accepts abbreviations).
- glm formula return and formulaInfo (2 checks): glm-family-name / glm-link-name tried against the object variants
  `GlmFamilySpec` / `{ power }` returned unknown instead of false (now false; the record variant decides), and the
  syntax tree `Expr` met again as the named union (now the same named type counts; anonymous `__type` never does).
- Left 1: ksTest's y, distribution-cdf, a callable described in prose only.

## 6. Pending option defaults (4964df8ac)

7 in check-exports (8 pending in the scaffold: tmerge's tstart has no implementation literal):
- glmnet's family (sig-02 "binomial", sig-03 "multinomial"), glmnetPredict's type (sig-02 "class"),
  naiveBayesPredict's type (sig-01 "raw"): required in their overloads, so no default (the implementation literal
  belongs to the overloads where the option is optional). The same rule removed 7 wrong `false`/`true` defaults of
  required `true` discriminators: polychor stdErr (2), polyserial stdErr, chol pivot, lmerContest joint, lda CV (2).
- netmeta's referenceGroup, ets's and stlm's lambda: `options.x ?? null` where x cannot be null: null is "not given",
  no default (the descriptions say what omission does); check-exports counts them apart (3).
- tmerge's tstart (a column name, TSDoc "default 0"): the text describes omission (each subject starts at 0): no
  default.
- On a machine object the scaffold's fresh pending list now decides the names it sets (a stale "default" was kept
  forever by the merge).

## 7. "omit" (default) read as the options' default (5b9a7003e)

A parameter of an object (options) type takes no documented default from its @param text unless it is an object
literal. 10 wrong defaultExpressions removed: "omit" (bartlett, fligner, friedman, kruskal, quade formula forms and
pageTest sig-03), "q.rank" (qrFitted 3), "Satterthwaite" (lmerSummary).

## 8. TSDoc defaults scaffold --check would drop (d808f3a65)

At 128b0078f the check drops none: the 9 contracts of rstats-ui's log (experiments/log.md, 2026-12-16) were
re-scaffolded by 59c30f05d (34 contracts, 47 defaults removed, after build-api-inventory began to ignore a TSDoc that
states several defaults or another function's). Reviewed all 47 (script /tmp/w5/removed.mjs over that commit): right
(contrasts' per-factor "contr.treatment", scalar placeholders of vectors, readTable/readCsv's shared options, choose's
options bag, the generated names "MODEL1", "xreg1", ...) except densityPlotData's cut ("the default `from` and `to`
... Default `3`." counted as two defaults). documentedDefault now ignores a default after an article or possessive and
reads none from alternatives: cut 3 restored; addmargins's margin name ("Sum", or the name of fun), mle's method
("BFGS", or "L-BFGS-B" with bounds) and nlm's fscale (1, or |f|) no longer get one (each depends on another option, the
case rstats-ui's round trip showed changes results); rlm's c ("Default 8 or 4.685") stays without.

## Checks at the end

- `npm run spec:validate`: passed (925 contracts; 6350 result field checks; 13142 type texts; 0 pending defaults; 1
  undecided shape check).
- `scaffold --check` and `build-warning-evidence.mjs --check`: no change.
- `npx tsc --noEmit`: passed.
- Tests named like spec/metadata (`ls test | grep -iE 'spec|rstats-cs|metadata|contract'`: fuzz1351-special-fns,
  fuzz1351-timeseries-spec, special, specialextra, ts132spectrum; no test reads spec/rstats-cs): 5 files, 80 passed.
- Whole suite (`npx vitest run`, after all the W5 commits, Node 24.19.0): 1152 files passed, 1 skipped
  (warningAudit.validate without its variable); 13566 tests passed, 36 skipped; 623 s.
- The runtime audit's full suite (src as at 128b0078f, before the spec changes) had passed too (above).

## Left for later (input of llm-fill and of the TSDoc pass)

llm-fill fills controls, conditional, constraints, details and errors.conditions only: interface.controls 2,
option.conditional 56, option.constraints 180, argument.constraints 101, semantics.details 2, errors.conditions 12.
Not llm-fill's today: argument.description 249, option.description 32, overload.description 12 (TSDoc, the ChatGPT
pass; re-scaffold after its merge), result field descriptions 112 (TSDoc of the result interfaces), warning `when`
3153 (a new task for llm-fill or people; the items' `evidence` and the catalogue templates are its material),
errors.warnings 86 (unknown: a person, or a finer static analysis of the `warnings` data flow).
