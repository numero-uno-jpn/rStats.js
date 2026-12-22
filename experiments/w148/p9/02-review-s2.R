# Review of 1.48.0 (S2): wilcox.test's exact conditional interval with mu != 0 and ties of |x - mu| (R-devel)
p <- function(label, v) cat(label, paste(format(v, digits = 17), collapse = " "), "\n")
x <- c(-0.5, 1.5, 2, 3, 4, 6)
for (mu in c(0, 0.5)) {
  w <- suppressWarnings(wilcox.test(x, mu = mu, conf.int = TRUE, exact = TRUE))
  p(paste0("mu", mu, ".ci"), w$conf.int); p(paste0("mu", mu, ".level"), attr(w$conf.int, "conf.level")); p(paste0("mu", mu, ".est"), w$estimate)
  p(paste0("mu", mu, ".V"), w$statistic); p(paste0("mu", mu, ".p"), w$p.value)
}
y <- c(0.5, 1, 1, 2.5, 3)
for (mu in c(0, 0.5)) {
  w <- suppressWarnings(wilcox.test(x, y, mu = mu, conf.int = TRUE, exact = TRUE))
  p(paste0("two.mu", mu, ".ci"), w$conf.int); p(paste0("two.mu", mu, ".level"), attr(w$conf.int, "conf.level")); p(paste0("two.mu", mu, ".est"), w$estimate)
}
cat("version", R.version.string, R.version$`svn rev`, "\n")
