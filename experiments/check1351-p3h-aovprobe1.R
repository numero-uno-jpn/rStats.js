# 1.35.1 P3h: what R's line, proj, model.tables, se.contrast, alias, dummy.coef and replications take; public calls only
set.seed(3)
show <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  cat(label, ": "); if (is.character(v) && length(v) == 1) cat(v, "\n") else print(v)
  if (length(w)) cat(" | WARN:", paste(unique(w), collapse = " / "), "\n")
}
x <- round(rnorm(12), 3); y <- round(2 + x + rnorm(12), 3)
for (it in c(-1, 0, 0.5, 1, 2, 2.5)) show(paste("line iter", it), coef(line(x, y, iter = it)))
d <- data.frame(y = round(rnorm(12, 10), 3), A = factor(rep(c("a", "b", "c"), 4)), B = factor(rep(c("p", "q"), each = 6)), x = round(runif(12), 3))
f <- aov(y ~ A * B, data = d)
show("model.tables cterms A", model.tables(f, cterms = "A"))
show("model.tables se means", model.tables(f, type = "means", se = TRUE))
show("se.contrast coef", se.contrast(f, list(d$A == "a", d$A == "b", d$A == "c"), coef = c(-1, 0.5, 0.5)))
show("se.contrast coef bad", se.contrast(f, list(d$A == "a", d$A == "b", d$A == "c"), coef = c(-1, 0.5, 0.4)))
show("proj onedf", proj(f, onedf = TRUE))
fw <- aov(y ~ A + B, data = d, weights = rep(1:3, 4))
show("proj unweighted.scale", proj(fw, unweighted.scale = TRUE))
d$x2 <- d$x * 2
show("alias complete partial", alias(lm(y ~ x + x2 + A, data = d), partial = TRUE))
show("alias complete FALSE", alias(lm(y ~ x + x2 + A, data = d), complete = FALSE, partial = TRUE))
show("dummy.coef use.na", dummy.coef(lm(y ~ A * B + x + x2, data = d), use.na = TRUE))
show("dummy.coef helmert", dummy.coef(lm(y ~ A * B, data = d, contrasts = list(A = "contr.helmert"))))
show("replications", replications(y ~ A * B, data = d))
dn <- d; dn$y[2] <- NA
show("replications na", replications(y ~ A * B, data = dn))
show("model.tables na", model.tables(aov(y ~ A * B, data = dn)))
