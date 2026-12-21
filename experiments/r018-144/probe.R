# R018 (1.44.2): the conf.level that wilcox.test reports for the exact conditional interval with ties, on designed data
# (experiments/r018-144/cases.json, written out below): two samples and one sample, each alternative, three levels.
# Only the public output (conf.int and its attribute conf.level).
suppressPackageStartupMessages(library(jsonlite))
cases <- fromJSON('{"two":[[[1,2,3],[3,4,5]],[[1,2,2,4],[2,3,5,5]],[[1,1,2,3,5],[2,4,4,6,7]],[[3,5,5,7,8,9],[1,2,2,4,5,6]],[[1,2,3,4],[4,5,6,7]],[[2,2,2,3],[1,2,3,3]],[[10,12,12,15,18,20,21],[8,9,12,13,15,15,16]],[[1,3,3,6],[2,3,8,9,9]]],"one":[[1,2,2,3,-1],[0,1,2,2,3,4],[-2,1,1,3,3,5,6],[1,2,3,3],[2,2,2,4,-1,5],[-1,0,0,1,2,3,3,4]]}', simplifyVector = FALSE)
alts <- c("two.sided", "less", "greater")
levs <- c(0.8, 0.9, 0.95)
out <- list()
for (i in seq_along(cases$two)) for (a in alts) for (l in levs) {
  x <- unlist(cases$two[[i]][[1]]); y <- unlist(cases$two[[i]][[2]])
  r <- suppressWarnings(wilcox.test(x, y, conf.int = TRUE, exact = TRUE, alternative = a, conf.level = l))
  out[[length(out) + 1]] <- list(kind = "two", i = i, alt = a, level = l, ci = as.numeric(r$conf.int), achieved = attr(r$conf.int, "conf.level"), p = r$p.value)
}
for (i in seq_along(cases$one)) for (a in alts) for (l in levs) {
  x <- unlist(cases$one[[i]])
  r <- suppressWarnings(wilcox.test(x, conf.int = TRUE, exact = TRUE, alternative = a, conf.level = l))
  out[[length(out) + 1]] <- list(kind = "one", i = i, alt = a, level = l, ci = as.numeric(r$conf.int), achieved = attr(r$conf.int, "conf.level"), p = r$p.value)
}
cat(toJSON(list(R = R.version.string, out = out), auto_unbox = TRUE, digits = NA))
