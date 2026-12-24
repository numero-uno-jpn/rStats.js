# Review across functions of a statistics library

rStats.js is a TypeScript statistics library with R's function names (camelCase) and R's conventions. Read-only copy to review:
/private/tmp/claude-501/s/026722924481/scratchpad/g/lib : `rstats.mjs` (every public function in one module: `import * as R from ".../rstats.mjs"`), `src/`, `docs/` (docs/differences-from-r.md: intended departures from R; not faults), `CHANGELOG.md`.
`known.md` beside it lists about 240 faults that a review by reading file by file has found; they are fixed in this copy. Your work is not to read files again but to find what that review cannot see: the same kinds of fault in other functions, and faults between functions.

Rules
- Do not change anything outside your own folder (named in the request). Do not start other agents, use the network, git or docker, run the library's test suite, or read the source of R, R packages or any GPL program. At most 2 processes at a time; keep output files small.
- Run code with `fnm exec --using=v24.19.0 -- node file.mjs`. Write programs that try many functions systematically, and look at what fails; do not only pick examples by hand.
- A finding counts only with a short program that shows it and a reason, independent of the code, why the result is wrong (definition, closed form, invariance, an equivalent call, brute force). A clear error for an unsupported call is not a fault. Rounding in the last digits is not a fault. What differences-from-r.md or a comment in the source states on purpose is not a fault; if it gives a wrong number without a word, list it under "suspected".
- Severity: high = a wrong number or conclusion, without a warning, on data people really have; medium = wrong in unusual input, or a crash of a valid call; low = the rest.
- Also a fault: the same expensive calculation repeated needlessly (say what and how much time).
- Write the report as you go, to report.md in your folder: a table (id, function, one line, confirmed or suspected, severity), then per finding the program, what it gives, what is right and why, and the cause in src if you found it (file:line). At the end: what you covered (functions tried, by which program), what you did not cover, and the number of findings by severity. Keep the programs in your folder.
- Stop after about 90 minutes or 120 tool calls. Final message: at most 40 lines, the table only and the coverage in short.
