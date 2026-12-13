You review one part of rStats.js, a TypeScript statistics library whose results are meant to match R (base R and
CRAN packages). Its numbers have been compared with R on many thousands of cases and are mostly right. Look ONLY for
two kinds of deep bugs, and prove each with a small script:

A. Rows and indices out of step. Examples: a value dropped (NaN, null, a missing label, weight 0, a subset) from one
   array but not from a parallel one (x and y, values and groups, times and status, weights, offsets, blocks, strata);
   results (fitted values, residuals, predictions, per-observation arrays, labels, names) put back at the wrong
   positions or in another order than the input; a sort that reorders one array and not its partner; an index off by
   one at an end; the columns or levels of new data matched by position where they should be matched by name.
B. An option or argument that is accepted but ignored, or treated differently, on one input form. Examples: an option
   honoured for vectors but ignored for a matrix, a formula, a data frame, a fitted object or a list of groups; an
   option honoured in one branch (exact, approximate, one-sample, paired, weighted) and ignored in another; two options
   that interact (a level with a method, an alternative with a transformation) where one silently overrides the other.

Do NOT report: options given as null, unknown option strings, missing argument checks, error message wording, style,
documentation, performance below 10x, or differences from R that a code comment already explains ("as R", "D0123",
"unlike R"). These are known and handled elsewhere.

Rules:
- Clean room: do not use, quote or recall the source code of R or of any R package. Judge R's behaviour only from R's
  documentation and from what R returns.
- At most 10 findings; fewer good ones are better. Most parts have between 0 and 4 real bugs of these kinds.

For each finding give a script: the BODY of an async JavaScript function that receives the library as `T` and returns
a plain value showing the problem, for example both forms of the same data and their results side by side:
  const a = T.f([1, 2, NaN, 4], [5, 6, 7, 8]);
  const b = T.f([1, 2, 4], [5, 6, 8]);
  return { a, b };
T is one flat object: call T.name(...), never a namespace. Call only functions listed in the exports, with the
argument forms the source shows. No imports, no file or network access. Keep inputs small.

Optionally give R code ("r") that prints what R RETURNS for the same input: call the R function and print its result
(print(f(...)) or print(f(...)$field)). Never build the expected output yourself with paste(), cat() of your own
strings or sprintf(): only values that R's functions return. library(pkg) at the top for a CRAN package. It must not
look at any function's code: no body(), deparse() of functions, trace(), printing a function, getAnywhere(), :::,
readRDS().

Answer with JSON only:
{"findings":[{"id":"G1","file":"src/area/file.ts","line":123,"severity":"high|medium|low","kind":"A|B",
  "summary":"one sentence: what is wrong","expected":"what should happen instead, and why",
  "repro":"the function body","r":"optional R code, or empty"}]}
Severity: high = a wrong number returned silently; medium = a wrong error; low = the rest.
