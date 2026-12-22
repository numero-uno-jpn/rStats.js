# A1 item 7 (R018): experiments/r018-144/probe.R on R-devel r91121 (the image rstats-rdevel-src-arm64, after the fix of
# PR#19404 in r91087), without jsonlite (not installed there): the same designed cases, the exact conditional interval
# with ties of wilcox.test, its reported conf.level and the p-value, printed as JSON by hand
two <- list(list(c(1,2,3), c(3,4,5)), list(c(1,2,2,4), c(2,3,5,5)), list(c(1,1,2,3,5), c(2,4,4,6,7)),
  list(c(3,5,5,7,8,9), c(1,2,2,4,5,6)), list(c(1,2,3,4), c(4,5,6,7)), list(c(2,2,2,3), c(1,2,3,3)),
  list(c(10,12,12,15,18,20,21), c(8,9,12,13,15,15,16)), list(c(1,3,3,6), c(2,3,8,9,9)))
one <- list(c(1,2,2,3,-1), c(0,1,2,2,3,4), c(-2,1,1,3,3,5,6), c(1,2,3,3), c(2,2,2,4,-1,5), c(-1,0,0,1,2,3,3,4))
alts <- c("two.sided", "less", "greater")
levs <- c(0.8, 0.9, 0.95)
num <- function(v) ifelse(is.infinite(v), ifelse(v > 0, '"Inf"', '"-Inf"'), sprintf("%.17g", v))
rows <- character(0)
rec <- function(kind, i, a, l, r) sprintf('{"kind":"%s","i":%d,"alt":"%s","level":%s,"ci":[%s],"achieved":%s,"p":%s}', kind, i, a,
  sprintf("%.17g", l), paste(num(as.numeric(r$conf.int)), collapse = ","), num(attr(r$conf.int, "conf.level")), num(r$p.value))
for (i in seq_along(two)) for (a in alts) for (l in levs) {
  r <- suppressWarnings(wilcox.test(two[[i]][[1]], two[[i]][[2]], conf.int = TRUE, exact = TRUE, alternative = a, conf.level = l))
  rows <- c(rows, rec("two", i, a, l, r))
}
for (i in seq_along(one)) for (a in alts) for (l in levs) {
  r <- suppressWarnings(wilcox.test(one[[i]], conf.int = TRUE, exact = TRUE, alternative = a, conf.level = l))
  rows <- c(rows, rec("one", i, a, l, r))
}
cat(sprintf('{"R":"%s r%s","out":[%s]}\n', R.version.string, R.version[["svn rev"]], paste(rows, collapse = ",")))
