x <- c(1.2345, 2.3456, 2.3461, 3.5, 4.123, 0.0004, 5.5551, 5.5559, 7.2, 2.3458)
y <- c(1.2349, 2.8, 3.5003, 3.5, 4.6, 6.1, 5.5555, 0.0003, 8.8, 2.3452)
cmp <- function(lab, a, b) {
  cat(lab, "digits.rank:", format(a$statistic), format(a$p.value, digits = 15), "| presignif:", format(b$statistic), format(b$p.value, digits = 15), "\n")
}
for (d in c(2, 3, 4)) {
  for (ex in c(FALSE, TRUE)) {
    cmp(paste("two d", d, "exact", ex), wilcox.test(x, y, digits.rank = d, exact = ex), wilcox.test(signif(x, d), signif(y, d), exact = ex))
    cmp(paste("paired d", d, "exact", ex), wilcox.test(x, y, paired = TRUE, digits.rank = d, exact = ex), wilcox.test(signif(x - y, d), exact = ex))
    cmp(paste("one d", d, "exact", ex), wilcox.test(x, mu = 2.3, digits.rank = d, exact = ex), wilcox.test(signif(x - 2.3, d), exact = ex))
  }
}
w <- wilcox.test(x, y, digits.rank = 3, conf.int = TRUE, exact = FALSE); print(w$conf.int, digits = 12); print(w$estimate, digits = 12)
w <- wilcox.test(signif(x, 3), signif(y, 3), conf.int = TRUE, exact = FALSE); print(w$conf.int, digits = 12); print(w$estimate, digits = 12)
w <- wilcox.test(x, y, digits.rank = 3, conf.int = TRUE, exact = TRUE); print(w$conf.int, digits = 12); print(w$estimate, digits = 12)
w <- wilcox.test(x, mu = 2.3, digits.rank = 3, conf.int = TRUE); print(w$conf.int, digits = 12); print(w$estimate, digits = 12); print(w$statistic)
w <- wilcox.test(x, y, paired = TRUE, digits.rank = 2, conf.int = TRUE); print(w$conf.int, digits = 12); print(w$estimate, digits = 12)
print(wilcox.test(x, y, digits.rank = Inf)$p.value, digits = 15); print(wilcox.test(x, y)$p.value, digits = 15)
print(try(wilcox.test(x, y, digits.rank = 0)$p.value))
print(try(wilcox.test(x, y, digits.rank = -1)$p.value))
print(try(wilcox.test(x, y, digits.rank = NA)$p.value))
print(try(wilcox.test(x, y, digits.rank = 2.5)$p.value, silent = TRUE))
# mu with digits
print(wilcox.test(x, mu = 2.3456, digits.rank = 3)$statistic); print(wilcox.test(x, mu = 2.3456)$statistic)
