New error texts (no warning changed):

- TypeError, every function with options (notOptions, src/internal/checkOptions.ts):
  "<fn>: the options must be an object, such as { <key>: <value> }, not the <number|string|boolean> <value>. In a
  callback write (x) => <fn>(x)"; where the position is also data or the object is not the options:
  "<fn>: <argument> must be an array or an object, not the <kind> <value>. In a callback write (x) => <fn>(x)".
- RangeError (checkOptionChoice): "<fn>: option '<key>' must be one of \"a\", \"b\", not \"banana\"".
- powerRocTest, unknown method: matchChoice's "'arg' should be one of ..." in every form.
- RangeError "variable lengths differ (found for '<column>')": loess, survfit formula, blocked tests' formula forms,
  drop1, add1, step, stepAIC.
- "loessSmooth: 'x' and 'y' lengths differ"; "genqInterval: 'y', 'v' and 'a' must have the same length";
  "btm: '<p1>' and '<p2>' must have the same length"; "btm: the outcome '<name>' must have one value per contest (n), not m".
- Unchanged: lmer, glmer and lmerTest's functions keep "options must be an object"; tTest, wilcoxTest and binomTest
  keep their own message for a string as the second argument.
