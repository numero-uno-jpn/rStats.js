# b9 item 3 (continued): netmeta's sm when it is not given; netleague's cells with backtransf at rStats.js's defaults
# (digits 2, "(", " to ") and netmeta's ("[", "; ", 4); and whether meta's metabias and metareg back transform
# (their printouts with sm "OR", and the arguments of their help pages)
suppressPackageStartupMessages({ library(netmeta); library(meta) })
TE <- c(0.2, 0.4, 0.1, 0.3); seTE <- c(0.1, 0.12, 0.15, 0.11)
t1 <- c("A", "A", "B", "A"); t2 <- c("B", "C", "C", "C"); s <- c("s1", "s2", "s3", "s4")
f0 <- netmeta(TE, seTE, t1, t2, s, reference.group = "A")
cat("sm not given: '", f0$sm, "' backtransf ", f0$backtransf, "\n", sep = "")
fit <- netmeta(TE, seTE, t1, t2, s, sm = "OR", reference.group = "A")
for (bt in c(TRUE, FALSE)) {
  l <- netleague(fit, common = FALSE, random = TRUE, backtransf = bt, digits = 2, bracket = "(", separator = " to ")
  cat("netleague random backtransf", bt, "digits 2:\n"); print(as.matrix(l$random))
  l <- netleague(fit, common = TRUE, random = FALSE, backtransf = bt)
  cat("netleague common backtransf", bt, "netmeta's defaults:\n"); print(as.matrix(l$common))
}
m <- metagen(c(0.3, 0.1, 0.5, 0.2, 0.4), c(0.2, 0.15, 0.3, 0.1, 0.25), sm = "OR")
cat("\n==== metabias(m, k.min = 3)\n"); print(metabias(m, k.min = 3))
cat("\n==== metareg(m, ~ x)\n"); x <- c(1, 2, 3, 4, 5); print(metareg(m, ~ x))
options(help_type = "text", pager = "cat")
h <- capture.output(print(help("metabias", package = "meta")), print(help("metareg", package = "meta")))
cat("\n==== help lines naming backtransf in metabias and metareg:", sum(grepl("backtransf", h)), "\n")
cat(h[grepl("backtransf", h)], sep = "\n")
