# R's values for exported functions that were compared with R only through another function until 1.34.0 (found
# with test/comparisons.json, the ledger of comparisons with R), for test/fixtures/compare134.json
# (test/compare134.test.ts):
#   specTaper  stats: spec.taper(x, p), the split cosine bell (specPgram, compared with R, uses it)
source("/oracle/_common.R")
suppressPackageStartupMessages(library(jsonlite))

v17 <- function(x) I(num2str(x))
cases <- list()

# specTaper: x of several lengths (some p * n below 1, where nothing is tapered), p at both ends of [0, 0.5]
taper <- function(x, p) list(x = v17(x), p = num2str(p), value = v17(as.numeric(spec.taper(x, p))))
xs <- list(c(2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2, 1.9, 1.7), rep(1, 10), c(-3, 5), 7,
  seq(-1, 2, length.out = 41))
cases$specTaper <- list()
for (x in xs) for (p in c(0, 0.05, 0.1, 0.2, 0.25, 1 / 3, 0.5)) cases$specTaper[[length(cases$specTaper) + 1]] <- taper(x, p)
cases$specTaperError <- tryCatch(spec.taper(1:10, 0.6), error = function(e) conditionMessage(e))

fixture <- c(list("function" = "compare134", r_version = R.version.string, arch = R.version$arch,
  generated = format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z")), cases)
writeLines(toJSON(fixture, auto_unbox = TRUE, null = "null", digits = NA), "/out/compare134.json")
cat(sprintf("compare134: %d specTaper cases -> /out/compare134.json (%s)\n", length(cases$specTaper), R.version.string))
