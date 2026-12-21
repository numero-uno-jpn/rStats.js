# glm1421 probe 2: R's glm refitted on cases of fuzz135-models that test/fuzz135-models.test.ts accepts under
# D0087 (STEP_REASON), as experiments/fuzz135-models.R fits them: the deviance, convergence and iterations, to compare
# with rStats.js's fit (the follow-up functions' cases do not record R's deviance). Written by glm1421-gen1.mjs.
suppressPackageStartupMessages(library(jsonlite))
TRACE <- TRUE
CASES <- fromJSON('[{"id":1693,"input":{"formula":"cbind(s, f) ~ x2 + g:x1","small":"cbind(s, f) ~ x2","resp":"cbind","offset":false,"data":{"s":["2","1","1","1","3"],"f":["1","0","7","0","5"],"x1":["100000001.589","99999998.988999993","99999999.023000002","99999999.591999993","99999999.636999995"],"x2":["0.108","2.2509999999999999","-1.1950000000000001","1.879","0.443"],"g":["b","a","a","c","c"]},"weights":false,"newdata":{"x1":["100000001.263","99999999.158000007","100000000.04000001"],"x2":["-0.82299999999999995","1.74","-0.104"],"g":["b","a","a"]}},"opts":{"family":"binomial","type":"response"}},{"id":1291,"input":{"formula":"y ~ x1 + x3","small":"y ~ x1","resp":"y","offset":false,"data":{"y":["1.276","2.0630000000000002","1.3200000000000001","2.766","2.335","1.669","0.73899999999999999","2.323","1.218","2.0830000000000002","1.141","4.117","1.244","1.2","2.7290000000000001"],"x1":["63000000","103200000","41000000","159100000","24000000","-3900000","-177700000","175800000","-54100000","-49700000","-87700000","300300000","-55100000.000000007","-173200000","67400000"],"x3":["63000000.001000002","103200000","41000000.001000002","159100000.00099999","24000000.000999998","-3900000","-177700000","175800000","-54099999.998999998","-49699999.998999998","-87700000.001000002","300300000.00099999","-55100000.000000007","-173200000.00099999","67400000"]},"weights":false},"opts":{"family":"quasi","link":"identity","variance":"mu^3","epsilon":1e-10}},{"id":1619,"input":{"formula":"y ~ x1 + x3","small":"y ~ x1","resp":"prop","offset":true,"data":{"s":["1","2","5","2","3","5","1","1","5","6","4","2","3","4","3","0","5","0","2","5","3","0","1","6","2","5","3","2","2","2"],"nt":["2","5","5","6","3","8","7","6","7","6","7","2","3","5","6","1","7","2","3","5","4","4","1","7","3","6","4","4","3","3"],"x1":["-124000000","-185000000","84000000","-8700000","-52700000","61000000","-167400000","-226799999.99999997","37800000","50100000","80400000","11300000","86500000","36500000","-204300000.00000003","-91500000","-81100000","-232300000","45800000","-13100000","38600000","-121400000","-129200000","-14499999.999999998","-37700000","-25100000","-105600000","32000000","-54500000.000000007","44000000"],"x3":["-124000000","-185000000.00099999","83999999.998999998","-8699999.9989999998","-52699999.998999998","60999999.998999998","-167400000","-226800000.00099996","37799999.998999998","50100000.001000002","80400000","11300000.001","86499999.998999998","36500000.001000002","-204300000.00100002","-91500000","-81099999.998999998","-232300000.00099999","45800000","-13100000","38600000","-121400000.001","-129200000","-14499999.999999998","-37700000.001000002","-25100000","-105599999.999","31999999.999000002","-54500000.001000009","44000000"],"o":["0.29799999999999999","-0.41399999999999998","0.32300000000000001","0.19","0.186","-0.13600000000000001","0.44","-0.13700000000000001","0.32800000000000001","0.064000000000000001","-0.38600000000000001","0.14199999999999999","0.33900000000000002","0.433","-0.49399999999999999","-0.30499999999999999","-0.19","0.084000000000000005","0.17100000000000001","0.019","0.23100000000000001","0.47999999999999998","-0.39900000000000002","-0.062","0.40300000000000002","-0.33400000000000002","0.26400000000000001","0.41199999999999998","0.121","-0.27200000000000002"]},"weights":true},"opts":{"family":"quasibinomial","link":"cloglog","epsilon":1e-10,"type":"deviance"}}]', simplifyVector = FALSE)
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
  cat(sprintf("%d dev=%.17g conv=%s iter=%d warn=%s\n", cc$id, f$deviance, f$converged, f$iter, paste(unique(ws), collapse = "|")))
  if (TRACE) cat("coef", sprintf("%.10g", coef(f)), "rank", f$rank, "\n")
}
