# clusteredge probe 12 (session 69, 2026-12-10): D1400, a self-contained reproduction for e1071's bclust (probe 11:
# e1071::bclust alone on classIntervals' second, jittered data damages R's heap). The 37 values of probe 2 times 1e300,
# three copies jittered, clustered by bclust with the default arguments and 7 centres, then gc(); seeds in turn (the
# first one that aborts R is the last printed). PROBE_STEP=hclust: hclust alone on distances with Inf (four methods),
# then gc(). Public calls only. Written for rStats.js (no ported code).
suppressPackageStartupMessages(library(e1071))
raw <- c(-9.808,-2.698,0.787,-0.816,-1.074,2.075,-5.056,-1.038,7.017,3.406,0.904,1.195,0.399,-0.735,-1.821,-0.506,-1.839,1.513,-2.013,1.205,0.773,-2.233,0.66,3.709,6.338,6.316,-1.048,2.181,0.788,-0.899,1.962,-0.614,-2.179,-28.521,0.625,0.523,-1.6)
scale <- as.numeric(Sys.getenv("PROBE_SCALE", "1e300"))
if (Sys.getenv("PROBE_STEP") == "hclust") {
  for (m in c("average", "complete", "single", "ward.D2")) {
    set.seed(1)
    d <- dist(c(sample(raw, 200, TRUE) * 1e301, raw * 1e300))
    message("hclust ", m, ": finite distances ", all(is.finite(d)))
    r <- tryCatch(hclust(d, method = m), error = function(e) paste("error:", conditionMessage(e)))
    message("  ", if (is.character(r)) r else "returned")
    for (g in 1:5) invisible(gc())
    message("  gc ok")
  }
  quit(save = "no")
}
for (s in 1:30) {
  set.seed(s)
  y <- jitter(rep(raw, 3)) * scale
  message("seed ", s)
  r <- tryCatch(bclust(y, centers = 7, verbose = FALSE), error = function(e) paste("error:", conditionMessage(e)))
  message("  ", if (is.character(r)) r else "returned")
  for (g in 1:5) invisible(gc())
  message("  gc ok")
}
message("END")
