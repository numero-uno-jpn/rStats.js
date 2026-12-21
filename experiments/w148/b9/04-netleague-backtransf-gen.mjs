// b9 item 3: writes experiments/w148/b9/04-netleague-backtransf.R: the 70 netleague cases of the covering array
// fuzz1351-tests-Cnet (test/fixtures/fuzz1351/tests.json; all its axes: scale to 1e+-300, ties, constant, NA, small n,
// offset, outlier) with the inputs inline, run in R with sm "OR" and backtransf = TRUE (netmeta's back transformation),
// the case's options as the array gave them. Written for rStats.js.
import { readFileSync, writeFileSync } from "node:fs";
const fx = JSON.parse(readFileSync(new URL("../../../test/fixtures/fuzz1351/tests.json", import.meta.url), "utf8"));
const cases = fx.experiments["fuzz1351-tests-Cnet"].cases.filter((c) => c.fn === "netleague");
const num = (v) => `c(${v.map((x) => (x === "NA" ? "NA" : x === "NaN" ? "NaN" : x === "Inf" ? "Inf" : x === "-Inf" ? "-Inf" : x)).join(", ")})`;
const str = (v) => `c(${v.map((x) => JSON.stringify(x)).join(", ")})`;
const opt = (o) => Object.entries(o).map(([k, v]) => `${k} = ${typeof v === "string" ? JSON.stringify(v) : Array.isArray(v) ? (typeof v[0] === "string" ? JSON.stringify(v[0]) : String(v[0]).toUpperCase() === "TRUE" ? "TRUE" : String(v[0]).toUpperCase() === "FALSE" ? "FALSE" : v[0]) : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : v}`).join(", ");
const lines = [
  "# b9 item 3: netleague with sm \"OR\" and backtransf = TRUE on the 70 netleague cases of the covering array",
  "# fuzz1351-tests-Cnet (inputs inline; written by 04-netleague-backtransf-gen.mjs). One JSON line per case.",
  "suppressPackageStartupMessages({ library(netmeta); library(jsonlite) })",
  "one <- function(id, TE, seTE, t1, t2, st, o) {",
  "  r <- tryCatch(suppressWarnings({",
  "    f <- netmeta(TE, seTE, t1, t2, st, sm = \"OR\")",
  "    rnd <- !isFALSE(o$random)",
  "    al <- c(list(f), o, list(backtransf = TRUE))",
  "    if (!is.null(o$random)) al$common <- !o$random",
  "    lg <- do.call(function(...) netleague(...), al)",
  "    t <- if (rnd) lg$random else lg$common",
  "    list(table = I(as.vector(t(as.matrix(t)))))",
  "  }), error = function(e) list(error = conditionMessage(e)))",
  "  cat(toJSON(c(list(id = id), r), auto_unbox = TRUE, digits = NA), \"\\n\", sep = \"\")",
  "}",
];
cases.forEach((c, k) => {
  const i = c.input;
  lines.push(`one(${k}, ${num(i.TE)}, ${num(i.seTE)}, ${str(i.treat1)}, ${str(i.treat2)}, ${str(i.studlab)}, list(${opt(Array.isArray(c.opts) ? {} : c.opts)}))`);
});
writeFileSync(new URL("./04-netleague-backtransf.R", import.meta.url), lines.join("\n") + "\n");
// the oracle (the same cases and code; the results gathered into test/fixtures/netleagueBacktransf.json)
const oracle = [
  "# oracle-platform: amd64",
  "# netleague with sm \"OR\" and backtransf = TRUE on the 70 netleague cases of the covering array fuzz1351-tests-Cnet, for",
  "# test/fixtures/netleagueBacktransf.json (1.48.0 B9; written by experiments/w148/b9/04-netleague-backtransf-gen.mjs from",
  "# the experiment experiments/w148/b9/04-netleague-backtransf.R, the same cases). test/netleagueBacktransfFuzz.test.ts.",
  ...lines.slice(2).map((l) => l.replace('  cat(toJSON(c(list(id = id), r), auto_unbox = TRUE, digits = NA), "\\n", sep = "")', "  out[[id + 1]] <<- c(list(id = id), r)")),
  "writeLines(toJSON(list(cases = out), auto_unbox = TRUE, digits = NA), file.path(\"/out\", \"netleagueBacktransf.json\"))",
];
oracle.splice(5, 0, "out <- list()");
writeFileSync(new URL("../../../oracle/netleagueBacktransf.R", import.meta.url), oracle.join("\n") + "\n");
console.log(`${cases.length} cases`);
