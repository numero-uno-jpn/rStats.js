# the exact one-sample interval with zero differences, for d and for -d (an interval of a location must change its sign only)
cat(R.version.string, "\n")
s <- list(c(1,4,4,2,0,5,2,5,2), c(0,-1,0,3,0,0,4,4,0,0,0,2,4,0,1,0), c(0,2,4,-2,4,4,-1,2), c(3,1,4,2,-1,5,2,6))
for (d in s) for (k in c(1, -1)) {
  r <- try(suppressWarnings(wilcox.test(k * d, conf.int = TRUE, exact = TRUE)), silent = TRUE)
  if (inherits(r, "try-error")) cat("error\n") else
    cat(if (k > 0) " d" else "-d", "interval", format(k * r$conf.int[if (k > 0) 1:2 else 2:1]), "level", format(attr(r$conf.int, "conf.level")), "p", format(r$p.value), "\n")
}
r <- suppressWarnings(wilcox.test(s[[2]], mu = 0.25, exact = TRUE)); cat("p at 0.25:", format(r$p.value), "\n")
