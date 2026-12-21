# 1.35.1 P2 (experiments/check1351-p2-log.md): test/sampleSize.test.ts's McNemar fixture case labelled
# {strict = TRUE, tsmethod = "blaker"} records 0.2266975281, the non-strict power, while rStats.js (since
# check1351-pilot-paired2.R) gives the strict rule's 0.2268620927. oracle/samplesize.R's call for that case omits strict.
# Does R give the strict rule's power when strict = TRUE is passed? Public calls only.
suppressPackageStartupMessages(library(exact2x2))
for (st in c(FALSE, TRUE)) for (ts in c("central", "minlike", "blaker")) {
  p <- powerPaired2x2(pb = .50, pc = .30, npairs = 40, strict = st, tsmethod = ts)$power
  cat(sprintf("strict %-5s %-8s %.16g\n", st, ts, p))
}
cat(sprintf("exact2x2 %s\n", as.character(packageVersion("exact2x2"))))
