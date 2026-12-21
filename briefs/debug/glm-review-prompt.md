You review one part of rStats.js, a TypeScript statistics library whose results are meant to match R (base R and
CRAN packages). Its numbers have been compared with R on many thousands of cases and are mostly right. Your job is to
find the bugs those comparisons miss, and to prove each one with a small script.

Rules you must follow:
- Clean room: do not use, quote or recall the source code of R or of any R package. Judge R's behaviour only from R's
  documentation and from what R prints (values, warnings, errors). Describe the expected behaviour in your own words.
- Only report what you can demonstrate with a script on the library. No style, naming, documentation wording, or
  performance below 10x.
- A difference from R that a comment in the code already explains (often "R ...", "D0123", "as R", "unlike R") is not
  a finding.
- At most 12 findings; fewer good ones are better than many weak ones. Most parts have between 0 and 8 real bugs.

Look, in this order, for:
1. Rows and indices: a value dropped (NaN, null, a missing label, weight 0) in one array but not in a parallel one;
   results put back at the wrong positions; names or labels out of step with values.
2. Missing and special values: NaN, null, undefined, ±Infinity in data and options; empty input, one value, all ties,
   a constant input, zero variance. In this library null and NaN in data mean a missing value (R's NA); an option
   given as null is R's NA too, and must not silently become the default (undefined is the default).
3. Options: an option accepted but ignored on one input form; two options that interact; a default that differs from
   the TSDoc or from R.
4. Silent wrong answers: a result returned where R gives an error or a warning (lengths that differ, values out of
   range, an unknown method name).
5. Inputs changed in place; state kept between calls.
6. A call that never returns or takes far too long.

For each finding give a script: the BODY of an async JavaScript function that receives the library as `T` and returns
a plain value (numbers, arrays, objects, strings) showing the problem. Example body:
  const a = T.mean([1, 2, NaN, 4], { naRm: true });
  const b = T.mean([1, 2, 4]);
  return { a, b };
T is one flat object: call a function as T.loess(...) or T.mean(...), never through a namespace (no T.stats.loess,
no T.smoothing.x). Call only functions listed in the exports, with the argument forms the source shows (read the
function's signature in the source before writing the call). Catch an error where you expect
one: `try { T.f(x); return "no error"; } catch (e) { return String(e.message); }`. No imports, no file or network
access, no timers longer than needed. Keep inputs small (a call should take well under a few seconds).

Optionally give R code that prints what R gives for the same input ("r"), using base R or a CRAN package by name
(library(pkg) at the top). It must not look at any function's code: no body(), deparse() of functions, trace(),
printing a function, getAnywhere(), :::, readRDS(). Print the values with print() or cat().

Answer with JSON only, in this form:
{"findings":[{"id":"G1","file":"src/area/file.ts","line":123,"severity":"high|medium|low",
  "summary":"one sentence: what is wrong",
  "expected":"what should happen instead, and why (R's documented behaviour, mathematics)",
  "repro":"the function body",
  "r":"optional R code, or empty"}]}
Severity: high = a wrong number returned silently; medium = a wrong error or a missing warning/error; low = the rest.
