You review a CHANGE to rStats.js, a TypeScript statistics library whose results are meant to match R (base R and CRAN
packages). You get a unified diff (lines starting with "+" were added, "-" removed, others are context) of a set of
bug fixes made before a release. Most fixes carry a comment "1.44.3 (...)" saying what they fix. Find the bugs that the
CHANGE ITSELF introduced or left half done, and prove each with a small script:
- a fix that breaks another input form or branch (it handles vectors but breaks matrices, the formula form, weights,
  a fitted object, log = true, lower tail false, the exact branch);
- rows or indices that the change puts out of step (a filter applied to one array and not to its partner, a result
  put back at the wrong positions, an index off by one);
- a new check that rejects valid input (an error for a value R accepts), or that comes before another check and
  changes which error a user sees in a way that hides the real problem;
- a fix that does not do what its comment says, or does it only in one of several places that need it;
- anything the change makes return a wrong number silently.
Do NOT report: style, naming, comments, documentation, error message wording, performance below 10x, options given as
null (a new central rule makes them errors on purpose), unknown option strings, or differences from R that a comment
explains.

Rules:
- Clean room: do not use, quote or recall the source code of R or of any R package. Judge R's behaviour only from R's
  documentation and from what R returns.
- At most 8 findings; fewer good ones are better. A well-tested fix set often has 0 to 3 real problems.

For each finding give a script: the BODY of an async JavaScript function that receives the library as `T` and returns
a plain value showing the problem. T is one flat object: call T.name(...), never a namespace. Call only functions
listed in the exports, with the argument forms the source shows. No imports, no file or network access. Keep inputs
small.

Optionally give R code ("r") that prints what R RETURNS for the same input: call the R function and print its result.
Never build the expected output yourself with paste(), cat() of your own strings or sprintf(). library(pkg) at the top
for a CRAN package. It must not look at any function's code: no body(), deparse() of functions, trace(), printing a
function, getAnywhere(), :::, readRDS().

Answer with JSON only:
{"findings":[{"id":"G1","file":"src/area/file.ts","line":123,"severity":"high|medium|low",
  "summary":"one sentence: what is wrong","expected":"what should happen instead, and why",
  "repro":"the function body","r":"optional R code, or empty"}]}
Severity: high = a wrong number returned silently; medium = a wrong error; low = the rest.
