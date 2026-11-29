# issue: 573
# oracle-platform: amd64
# Public outputs of emmeans 2.0.4 on the edges (R 4.6.2) for test/fixtures/emmeans123edge.json (1.23.0): the cases of
# experiments/emmeans123-edge.R (experiment 7 of experiments/emmeans123-log.md), run from its copy
# oracle/_emmeans123-edge.R (checked with scripts/r-experiment-check.mjs) with its final cat() replaced.
library(jsonlite)
env <- new.env()
env$cat <- function(...) invisible(NULL)
sys.source("/oracle/_emmeans123-edge.R", envir = env)
writeLines(toJSON(env$out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/emmeans123edge.json")
