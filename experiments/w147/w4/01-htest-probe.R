# W4 probe: wilcox.test's correct as a number, tol.root; chisq.test and fisher.test with simulate.p.value and odd B;
# exact2x2's fisher.exact(midp = TRUE); pairwise.wilcox.test with paired, mu and conf.level
set.seed(1)
x <- round(rnorm(12, 1, 1), 1); y <- round(rnorm(10, 0, 1), 1)
for (cc in list(TRUE, FALSE, 0, 1, 2, 3)) {
  r <- tryCatch(wilcox.test(x, y, correct = cc, exact = FALSE, conf.int = TRUE, tol.root = 0.5), error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w))
  print(if (is.character(r)) r else c(r$statistic, r$p.value, r$conf.int, r$estimate))
}
print(tryCatch(wilcox.test(x, y, tol.root = -1, conf.int = TRUE, exact = FALSE)$conf.int, error = function(e) conditionMessage(e)))
print(tryCatch(wilcox.test(x, y, tol.root = -1, exact = FALSE)$p.value, error = function(e) conditionMessage(e)))
print(tryCatch(wilcox.test(x, y, tol.root = 0, conf.int = TRUE, exact = FALSE)$conf.int, error = function(e) conditionMessage(e)))
m <- matrix(c(3, 5, 2, 7, 1, 4), 2)
for (B in list(2000, 2, 0.5, 0, -1, 2.7)) { set.seed(3); print(tryCatch(chisq.test(m, simulate.p.value = TRUE, B = B)$p.value, error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w))) }
for (B in list(2000, 2, 0.5, 0, -1)) { set.seed(3); print(tryCatch(fisher.test(m, simulate.p.value = TRUE, B = B)$p.value, error = function(e) conditionMessage(e), warning = function(w) conditionMessage(w))) }
suppressPackageStartupMessages(library(exact2x2))
t2 <- matrix(c(3, 5, 7, 1), 2)
r <- fisher.exact(t2, midp = TRUE); print(c(r$p.value, r$conf.int, r$estimate))
r <- fisher.exact(t2, midp = TRUE, alternative = "less", conf.level = 0.9); print(c(r$p.value, r$conf.int, r$estimate))
g <- rep(c("a", "b", "c"), each = 6); v <- round(rnorm(18), 1)
print(pairwise.wilcox.test(v, g, paired = TRUE)$p.value)
print(pairwise.wilcox.test(v, g, mu = 0.5, conf.level = 0.5, tol.root = 0.5, correct = 2, exact = FALSE)$p.value)
print(pairwise.t.test(v, g, paired = TRUE)$p.value)
