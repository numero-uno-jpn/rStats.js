# The independent review of 1.47.0 (anthropic/claude-haiku-5.5), checked by Claude

`node scripts/glm-review.mjs diff<k> --prompt diff --model anthropic/claude-haiku-5.5 --report review147-haiku` for the 16
chunks of `git diff origin/main...HEAD -- src` (origin/main = 1.46.0 and its records; 2026-12-21, session 90): 50 calls,
$0.2882. 23 findings proposed, 10 confirmed by the model (the reports experiments/review147-haiku-diff<k>-diff.md).
Claude's check of the 10 (the probes scratch/rel147, not committed; R experiments/w147/rel/):

| report | finding | verdict | done |
|---|---|---|---|
| diff2 G1 | format drops both columns of an alias pair declared both ways (stdError, stdErr) when identical | real | fixed: the later one is left out (src/format/generic.ts) |
| diff2 G2 | metainf's layout blanks the heterogeneity when the result has no `k` | real for results made by 1.46.0 (1.47.0's carry `k`) | fixed: without `k` shown as in 1.46.0 (src/format/families.ts) |
| diff3 G1 | report throws on a regression with an NA coefficient | not for real results: lm and glmSummary with an aliased coefficient are reported (the row left out); the model's object is no result shape | none |
| diff3 H1 | a numeric column named `notes` (a list key) is dropped from the table | real, small | fixed: numeric columns and the user's data keep such names (src/format/walk.ts) |
| diff4 G1 | placeholders filled one after another: a value holding `{lines}` is rewritten | real, small | fixed: one pass (src/format/warningCatalog.ts) |
| diff4 H1 | classIntervals' keys hold a literal backslash-n | not a fault: R's classInt emits the literal `\n` (test/fixtures/fuzz1351/multivariate.json, cluster138.json), and so does rStats.js | none |
| diff4 H2 | "2 warning(s): <uncatalogued>" is half translated | real (the rule: unknown text unchanged) | fixed for the two wrappers (counted, prefixed); the Fisher rounding note (numbers) unchanged |
| diff7 H2 | mcreg's errorRatio check rejects 0 also for Passing-Bablok | intended (D1364, 1.47.0 W1) | none |
| diff12 H1 | rlm's power-of-2 scale is 2^1024 = Infinity for a column above about 1.27e308 | real (the new scale of W3 reg-1, and the older one of the covariance since 1.35.1) | fixed: exponent at most 1023 (src/models/rlm.ts) |
| diff16 H2 | nsdiffs with test "ocsb" and a missing value gives 0 silently | the value is R's (experiments/w147/rel/01-nsdiffs-ocsb-na: forecast 9.0.2 gives 0 with the warning "The chosen seasonal unit root test encountered an error ..."); rStats.js has not given that warning since log 107 | left (1.47.x: the warning) |

Tests: test/review147.test.ts (6).
