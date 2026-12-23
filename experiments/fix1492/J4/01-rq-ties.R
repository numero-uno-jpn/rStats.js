# rq's rank intervals on tied data (R3) and anova.rq of fits without an intercept (R2)
library(quantreg)
show <- function(tag, e) { r <- tryCatch(e, error = function(x) paste("ERROR", conditionMessage(x))); cat("##", tag, "\n"); print(r, digits = 12) }
options(warn = -1)
y <- c(4,5,4,1,1,1,2,6,3,2,0,2); x1 <- c(0,3,1,3,2,2,4,1,2,0,2,0); x2 <- c(0,1,1,0,0,1,1,1,0,0,0,0)
show("report", summary(rq(y ~ x1 + x2, tau = .75), se = "rank")$coefficients)
show("report50", summary(rq(y ~ x1 + x2, tau = .5), se = "rank")$coefficients)
set.seed(1, sample.kind = "Rounding")
out <- list()
for (k in 1:40) {
  n <- c(20, 50)[k %% 2 + 1]
  tau <- c(.5, .25, .75, .9)[k %% 4 + 1]
  x <- sample(1:5, n, TRUE); y <- pmin(5, pmax(1, round(x / 2 + rnorm(n, 1.5)))); 
  if (k > 20) x <- round(rnorm(n), 2)
  if (k > 30) { y <- round(rnorm(n), 1); x <- rep(0:1, length.out = n) }
  r <- tryCatch(summary(rq(y ~ x, tau = tau), se = "rank")$coefficients, error = function(e) conditionMessage(e))
  cat("CASE", k, tau, "|", paste(x, collapse = ","), "|", paste(y, collapse = ","), "|", paste(format(as.vector(r), digits = 15), collapse = ","), "\n")
}
set.seed(2, sample.kind = "Rounding")
x <- round(rnorm(80), 2); y <- round(1 + x + rnorm(80) * (1 + abs(x)), 2); one <- rep(1, 80); g <- factor(rep(c("a","b"), 40)); z <- round(runif(80), 2)
cat("DATA", paste(x, collapse = ","), "|", paste(y, collapse = ","), "|", paste(z, collapse = ","), "\n")
tt <- c(.25, .75)
for (f in c("y ~ x", "y ~ 0 + one + x", "y ~ 0 + x + one", "y ~ 0 + x", "y ~ g", "y ~ 0 + g", "y ~ 0 + x + z", "y ~ 0 + z + x", "y ~ x + z"))
  for (j in c(TRUE, FALSE)) show(paste(f, j), { a <- anova(rq(as.formula(f), tau = tt), joint = j); as.matrix(a$table) })
