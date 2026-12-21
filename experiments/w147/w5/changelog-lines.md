- rStats-CS (repository only; no change to src or the npm package): the fields that tools fill. Overloads carry their
  own TSDoc summary (also in `ui-api-metadata.json` as an optional overload `description`); options of inline type
  literals are documented from their `/** */` comments, dotted `@param options.x` tags and "`x`: ..." prose; an
  argument of a later overload takes the `@param` of the same name in another overload. Object results list their
  fields from the TypeScript return types (5429 fields, with `tsType`, `required` and the overloads that return them).
  `errors.warnings` lists the catalogued warnings each function can emit (`spec/rstats-cs/warning-evidence.json`, built
  by `scripts/rstats-cs/build-warning-evidence.mjs` from the warning sites reached through the call graph and the
  `npm run warning:audit` capture; empty for the 450 functions that reach no warning machinery). Option defaults: none
  for a required option or a `null` "not given", none read from an options bag's prose ("omit") or from alternatives
  ("Default 8 or 4.685"); densityPlotData's cut 3 restored. `check-exports.mjs --unverified` lists the shape checks it
  cannot decide (84 -> 1: conditional types, open strings and named recursive types are now checked).
