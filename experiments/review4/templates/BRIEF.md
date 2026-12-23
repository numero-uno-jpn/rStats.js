# Independent review of the changes of rStats.js 1.49.2

rStats.js is a TypeScript statistics library with R's function names and conventions. You did not write it. Version 1.49.2 repairs several hundred faults. A review of those repairs found new and incomplete ones, and they have been repaired again: this fourth round of repairs is what you review. Find where the CHANGES give WRONG RESULTS: a number that was right in 1.49.1 and is wrong now; a repair that is incomplete (a sibling option, alternative, method, weights, offset, formula against matrix, one group more); a new branch that is wrong on some input that reaches it; a new error on input that ought to work; a threshold that switches in the middle of plausible data and makes the result jump.

Folder: /private/tmp/claude-501/s/026722924481/scratchpad/r12/ : diff/<part>.diff (your part: every hunk is to be read), lib/src (the source now), lib/new.mjs (all public functions now, bundled: import it), lib/mid.mjs (before the fourth round), lib/old.mjs (1.49.1), lib/docs/repairs.md (what the authors say they changed: claims to test, not facts), lib/docs/differences-from-r.md (older deliberate departures from R: grep before you report).

How: for each hunk ask which inputs reach it, and try them in new.mjs, mid.mjs and old.mjs side by side. Compare with an independent computation (definition, brute force, numerical integration, simulation, identities between functions of the library). Change what must not matter: row order, units (1e-6 to 1e6), origin (+2000, +45000), level names, a duplicated row against weight 2, a missing row ("", null, NaN) against the row removed. Ties, zeros, one group, one row, unused levels, unbalanced data, options in combination, results handed on (fit to predict, to tests, to format). Prefer random search with a check that needs no reference to reading alone.

Rules:
- "confirmed" only what you ran, with the call, the output, the right value and WHY it is right. Otherwise "suspected". Reports whose expected value was not derived are rejected.
- Severity: high = plausible data, wrong number, no warning; medium = wrong in special conditions, or a wrong error; low = the rest. Style is no finding. For each finding say: new in 1.49.2 (old.mjs is right; say whether mid.mjs is right), incomplete repair, or older. Older faults you meet by the way are welcome, but do not search for them.
- Do not read the source of R, of R packages or of GPL code. No network, git, docker, other agents, or package installs. Do not look at any file outside this folder (you are to be independent of earlier results). Do not change lib. Write only in your own folder r12/<part>/, at most 20 MB.
- Run with `fnm exec --using=v24.19.0 -- node x.mjs`: one process at a time, each under a minute; the machine is running the test suite.
- At most 90 minutes or 130 tool calls.

Report in your folder as report.md: a table (id, file:line, one line, confirmed/suspected, severity, new / incomplete / older), then the evidence for each with a runnable call. Say also which hunks you tested without finding a fault, and what you did not get to. Final message: the table and those two lists, short.
