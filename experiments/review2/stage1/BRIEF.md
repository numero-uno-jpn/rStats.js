# Independent review of a statistics library

rStats.js is a TypeScript library whose results are meant to match R. Find functions that silently give a wrong answer.

Where things are (in /private/tmp/claude-501/s/026722924481/scratchpad/stage1/):
- `lib/src/`: the source (a fixed copy). `lib/rstats.mjs`: every public function, already bundled; import it in scripts.
- `lib/spec/rstats-cs/functions/`: one JSON per function (arguments, options, defaults, error conditions). `lib/docs/guide/`: the guide.
- `lib/docs/differences-from-r.md` (large: grep it, do not read it whole): the known, deliberate differences from R. Before you report something, grep the function's name there; what it explains is not a finding.
- `lib/test/`: the tests, to see what is already checked.
- Your own folder (named in your task) for your scripts and your report. Write nowhere else.

The usual cases have been compared with R many thousands of times and are mostly right. Look for what such comparisons miss:
1. Rows and indices: a row dropped (missing value, weight 0, subset) in one array but not in a parallel one; residuals, fits or predictions at the wrong positions; new data whose columns or levels differ in order or number from the fit's.
2. Special inputs: NaN, null, undefined, Infinity; empty, one row, two rows; a constant or duplicated column; ties; an unused group; more variables than observations.
3. Options: accepted but ignored on one input form (matrix or formula, vector or data frame); two options that interact; a default that differs from its documentation.
4. A result returned where an error or a warning is due (lengths that differ, a value out of range, no convergence).
5. Scale: data times 1e8, 1e-8, 1e200 or 1e-200, or with a large mean: is the result what the formula implies?
6. Internal consistency: two functions, or two forms of one function, that must agree; documented identities (sums, normalisations, symmetry, order of rows irrelevant); the examples in the doc comments, run.
7. Arguments changed in place, state kept between calls, a call that never returns.
8. Work clearly done twice inside one call (only where it costs a noticeable part of the time).

Rules:
- Report as confirmed only what you ran and saw go wrong, with a reason why the expected value is right: a formula, an identity, a hand calculation or the documentation. "R would probably differ" is a suspicion, not a finding.
- Clean room: do not read or fetch source code of R, of any R package or any GPL code, and do not quote it from memory; definitions from textbooks, papers and R's help pages are fine. No network, no R, no docker.
- Do not start other agents. No git. Do not change the library copy.
- Node: `fnm exec --using=v24.19.0 -- node script.mjs`. One process at a time, each under about 60 seconds (other heavy work runs on this machine).
- Read your files completely, one at a time, and test your suspicions on the way. About 60 tool calls, 60 minutes at most.

Report in `REPORT.md` in your folder, and return the same text as your final message:
- a table: id, file:line, one-line summary, confirmed or suspected, severity (high: a wrong number returned silently for plausible input; medium: a wrong error, a missing warning, a wrong number only for unusual input; low: the rest);
- for each confirmed finding: the minimal call, its output, the expected output and why, and the cause in the code (at most 15 lines each);
- which files you read completely, and which functions you ran; what you could not cover;
- the last line: the number of confirmed findings by severity.
If a file has no fault, say so; do not pad the list. Not findings: style, naming, comments.
