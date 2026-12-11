// glm1421-gen1.mjs: writes experiments/glm1421-probe<N>.R (N from PROBE, default 1), R's glm refitted on chosen cases
// of fuzz135-models (as experiments/fuzz135-models.R fits them), for the cases whose R result does not record the
// deviance; TRACE=1 adds glm.control's trace (the deviance of each iteration), the coefficients and the rank.
//   [PROBE=2] [TRACE=1] node experiments/glm1421-gen1.mjs <case index>...
import { readFileSync, writeFileSync } from "node:fs";
const d = JSON.parse(readFileSync(new URL("./fuzz135-models.json", import.meta.url), "utf8")).cases;
const ids = process.argv.slice(2).map(Number);
const cases = ids.map((i) => ({ id: i, input: d[i].input, opts: d[i].opts }));
const json = JSON.stringify(cases).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
writeFileSync(new URL("./glm1421-probe" + (process.env.PROBE ?? "1") + ".R", import.meta.url), `# glm1421 probe ${process.env.PROBE ?? "1"}: R's glm refitted on cases of fuzz135-models that test/fuzz135-models.test.ts accepts under
# D0087 (STEP_REASON), as experiments/fuzz135-models.R fits them: the deviance, convergence and iterations, to compare
# with rStats.js's fit (the follow-up functions' cases do not record R's deviance). Written by glm1421-gen1.mjs.
suppressPackageStartupMessages(library(jsonlite))
TRACE <- ${process.env.TRACE ? "TRUE" : "FALSE"}
CASES <- fromJSON('${json}', simplifyVector = FALSE)
mkfam <- function(name, link, variance) {
  lk <- if (is.null(link)) NULL else link
  switch(name,
    gaussian = if (is.null(lk)) gaussian() else gaussian(link = lk),
    binomial = if (is.null(lk)) binomial() else binomial(link = lk),
    quasibinomial = if (is.null(lk)) quasibinomial() else quasibinomial(link = lk),
    poisson = if (is.null(lk)) poisson() else poisson(link = lk),
    quasipoisson = if (is.null(lk)) quasipoisson() else quasipoisson(link = lk),
    Gamma = if (is.null(lk)) Gamma() else Gamma(link = lk),
    inverse.gaussian = if (is.null(lk)) inverse.gaussian() else inverse.gaussian(link = lk),
    quasi = do.call(function(...) quasi(...), list(link = if (is.null(lk)) "identity" else lk, variance = variance)))
}
for (cc in CASES) {
  D <- lapply(cc$input$data, function(v) { v <- unlist(v); if (all(grepl("^[a-z]$", v))) v else as.numeric(v) })
  D <- as.data.frame(D, stringsAsFactors = FALSE)
  if (identical(cc$input$resp, "prop")) { D$y <- D$s / D$nt; D$w <- D$nt }
  op <- cc$opts
  fm <- as.formula(cc$input$formula)
  fam <- mkfam(op$family, op$link, op$variance)
  ctl <- glm.control(epsilon = if (is.null(op$epsilon)) 1e-8 else op$epsilon, maxit = if (is.null(op$maxit)) 25 else op$maxit, trace = TRACE)
  wt <- if (isTRUE(cc$input$weights) || identical(cc$input$resp, "prop")) D$w else NULL
  of <- if (isTRUE(cc$input$offset)) D$o else NULL
  ws <- character(0)
  f <- withCallingHandlers(glm(fm, family = fam, data = D, weights = wt, offset = of, control = ctl),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  cat(sprintf("%d dev=%.17g conv=%s iter=%d warn=%s\\n", cc$id, f$deviance, f$converged, f$iter, paste(unique(ws), collapse = "|")))
  if (TRACE) cat("coef", sprintf("%.10g", coef(f)), "rank", f$rank, "\\n")
}
`);
