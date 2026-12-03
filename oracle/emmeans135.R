# issue: none (1.35.0, the remaining parts of emmeans)
# oracle-platform: amd64
# Public outputs of emmeans 2.0.4 (R 4.6.2) for test/fixtures/emmeans135.json (1.35.0): the cases of
# experiments/feat135-emmeans-bias.R, -specs.R, -cf.R and -edge.R (experiments 1-4 of experiments/feat135-emmeans-log.md)
# and experiments/feat135-emmfix-1.R to -5.R (experiments/feat135-emmfix-log.md: the counterfactuals with prior weights,
# the (confounded) df2 of lmer fits, the joint tests of y ~ A:x, proportional weights with nested covariates), whose
# behaviour they fix. Each is a copy of its experiment (oracle/_emmeans135-*.R, checked with
# scripts/r-experiment-check.mjs as the experiments), run in the global environment (emmeans' counterfactuals look
# for the fit's data there) with its final cat() replaced, so that the fixture holds exactly the values of the
# experiments.
library(jsonlite)
fixture <- list(R = R.version.string, arch = R.version$arch)
cat <- function(...) invisible(NULL)
for (nm in c("bias", "specs", "cf", "edge", "emmfix1", "emmfix2", "emmfix3", "emmfix4", "emmfix5")) {
  sys.source(file.path("/oracle", paste0("_emmeans135-", nm, ".R")), envir = globalenv())
  fixture[[nm]] <- out
}
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/emmeans135.json")
