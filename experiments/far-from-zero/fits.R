# Rscript fits.R < cases.json > r.json
cases <- jsonlite::fromJSON("/dev/stdin", simplifyVector = FALSE)
one <- function(g) {
  y <- unlist(g); f <- factor(rep(seq_along(g), lengths(g))); y2 <- y + ((seq_along(y) - 1) * 7) %% 5
  p <- suppressWarnings(pairwise.t.test(y, f, p.adjust.method = "none")$p.value)
  list(oneway = oneway.test(y ~ f, var.equal = TRUE)$statistic[[1]], welch = oneway.test(y ~ f)$statistic[[1]],
    tWelch = t.test(g[[1]], g[[2]])$statistic[[1]], tEqual = t.test(g[[1]], g[[2]], var.equal = TRUE)$statistic[[1]],
    tukey = unname(TukeyHSD(aov(y ~ f))$f[, 4]), pairwise = as.vector(t(p))[!is.na(as.vector(t(p)))],
    wilks = tryCatch(summary(manova(cbind(y, y2) ~ f), test = "Wilks")$stats[1, 2], error = function(e) "error"))
}
out <- lapply(cases, function(c) { g <- lapply(c$groups, unlist); list(home = one(g), far = one(lapply(g, `+`, c$offset))) })
cat(jsonlite::toJSON(out, digits = NA, auto_unbox = TRUE))
