# Independent review of rStats.js 1.49.2 (third reading)

rStats.js is a TypeScript statistics library with R's function names and conventions. You did not write it. Find where it gives WRONG RESULTS: a number that is wrong without an error or a warning, on data a person could have. Two parts to your work, on the files named in the request:
1. The code as a whole: read every file of your part completely, as if nobody had looked at it before.
2. The changes of 1.49.2 in those files (diff given): new faults come in with fixes. For each hunk, which inputs that were right before are now wrong, and are the sibling cases (other alternative, method, weights, offset, formula against matrix) fixed too?

Folder: /private/tmp/claude-501/s/026722924481/scratchpad/r3/ : lib/src (source), lib/new.mjs (all public functions, this version, bundled: import it), lib/old.mjs (1.49.1), lib/docs/differences-from-r.md (deliberate departures from R: grep it before you report), lib/CHANGELOG.md (section 1.49.2), diff/<part>.diff.

Ways to look: compare with an independent computation (definition, brute force, numerical integration, simulation, identities between functions of the library); change what must not matter (row order, units, level names, a duplicated row against weight 2, a missing row against the row removed); ties, zeros, one group, one row, unused levels, unbalanced data, weights, offsets, missing values in each argument, options in combination; every option and every branch that reading shows; results handed on (fit to predict, to tests, to format).

Rules:
- "confirmed" only what you ran, with the call, the output, the right value and WHY it is right. Otherwise "suspected". Many reports of earlier readers were rejected because the expected value was not derived.
- Severity: high = plausible data, wrong number, no warning; medium = wrong in special conditions, or a wrong error; low = the rest. Style is no finding. Where R does the same, still report it, and say so if you know.
- Do not read the source of R, of R packages or of GPL code. No network, git, docker, other agents, or package installs. Do not look at any file outside this folder (other folders hold earlier results: you are to be independent of them). Do not change lib. Write only in your own folder.
- Run with `fnm exec --using=v24.19.0 -- node x.mjs`: one process at a time, each under a minute; the machine is running the test suite.
- At most 90 minutes or 130 tool calls.

Report in your folder as report.md: a table (id, file:line, one line, confirmed/suspected, severity, new in 1.49.2 or older), then the evidence for each. Say also what you read and tested without finding a fault, and what you did not get to. Final message: the table and those two lists, short.
