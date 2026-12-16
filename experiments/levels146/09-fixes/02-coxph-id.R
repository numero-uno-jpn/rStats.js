# levels 1.46.0 (b) fixes, probe 2: what survival's coxph(..., id = id) changes, for rStats.js's formula form (the
# option id): n.id, the coefficients, the variance (robust or not, clustered by id or not) and the printout, in the
# counting process form and in one row per subject. Public calls and their documented values only.
suppressPackageStartupMessages(library(survival))
options(digits = 15)
run <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(sprintf("%-40s %s%s\n", label, if (is.character(r)) paste(r, collapse = " ") else paste(sprintf("%.15g", r), collapse = " "),
    if (length(w)) paste0("  [W] ", paste(unique(w), collapse = " | ")) else ""))
}
show <- function(label, f) {
  cat("==", label, "\n")
  if (is.character(f)) { cat(f, "\n"); return(invisible()) }
  run("  coef", coef(f))
  run("  var", f$var)
  run("  naive.var (NULL: none)", if (is.null(f$naive.var)) "NULL" else f$naive.var)
  run("  n, nevent", c(f$n, f$nevent))
  run("  n.id (NULL: none)", if (is.null(f$n.id)) "NULL" else f$n.id)
  run("  loglik", f$loglik)
  run("  score, wald", c(f$score, f$wald.test))
  run("  robscore (NULL: none)", if (is.null(f$rscore)) "NULL" else f$rscore)
  s <- summary(f)
  cat("  summary columns:", colnames(s$coefficients), "\n")
  run("  summary coefficients", s$coefficients)
  run("  summary conf.int", s$conf.int)
  run("  waldtest", s$waldtest)
  run("  robscore in summary (NULL: none)", if (is.null(s$robscore)) "NULL" else s$robscore)
  cat("  print:\n"); cat(paste0("    ", capture.output(print(f))), sep = "\n")
}
fit <- function(expr) tryCatch(withCallingHandlers(expr, warning = function(m) { cat("  [W]", conditionMessage(m), "\n"); invokeRestart("muffleWarning") }),
  error = function(e) paste("ERROR:", conditionMessage(e)))

# A. counting process, every subject with at most one event (subjects 1-3 split in two rows)
A <- data.frame(id = c(1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 8),
  start = c(0, 5, 0, 4, 0, 3, 0, 0, 0, 0, 0), stop = c(5, 9, 4, 8, 3, 7, 6, 5, 4, 10, 2),
  ev = c(0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1), x = c(1, 1.5, 2, 2.2, 3, 3.5, 0.4, 5, 2.5, -1, 0.8))
show("A without id", fit(coxph(Surv(start, stop, ev) ~ x, data = A)))
show("A with id", fit(coxph(Surv(start, stop, ev) ~ x, data = A, id = id)))
show("A with cluster(id) (no id)", fit(coxph(Surv(start, stop, ev) ~ x + cluster(id), data = A)))
show("A with id, robust = TRUE", fit(coxph(Surv(start, stop, ev) ~ x, data = A, id = id, robust = TRUE)))
show("A robust = TRUE, no id", fit(coxph(Surv(start, stop, ev) ~ x, data = A, robust = TRUE)))

# B. counting process, subject 1 with two events
B <- A; B$ev[1] <- 1
show("B without id", fit(coxph(Surv(start, stop, ev) ~ x, data = B)))
show("B with id", fit(coxph(Surv(start, stop, ev) ~ x, data = B, id = id)))
show("B with cluster(id)", fit(coxph(Surv(start, stop, ev) ~ x + cluster(id), data = B)))
show("B with id, robust = FALSE", fit(coxph(Surv(start, stop, ev) ~ x, data = B, id = id, robust = FALSE)))
# id and a different cluster: which clusters the robust variance
B$cl <- c(1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3)
show("B with id and cluster(cl)", fit(coxph(Surv(start, stop, ev) ~ x + cluster(cl), data = B, id = id)))

# C. one row per subject (right censored), id unique
C <- data.frame(id = c(11, 12, 13, 14, 15, 16, 17, 18), time = c(5, 3, 8, 1, 9, 4, 7, 6),
  ev = c(1, 1, 0, 1, 0, 1, 1, 0), x = c(1.2, 0.3, -0.5, 2, 0.7, 0.1, 0.9, -0.2))
show("C without id", fit(coxph(Surv(time, ev) ~ x, data = C)))
show("C with id", fit(coxph(Surv(time, ev) ~ x, data = C, id = id)))
# D. right censored, an id shared by two rows (no start)
D <- C; D$id <- c(1, 1, 2, 2, 3, 3, 4, 4)
show("D with a shared id (no start)", fit(coxph(Surv(time, ev) ~ x, data = D, id = id)))
show("D with cluster(id) (no start)", fit(coxph(Surv(time, ev) ~ x + cluster(id), data = D)))

# E. a missing id: the row dropped (na.omit), an error with na.fail
E <- A; E$id[4] <- NA
show("E missing id", fit(coxph(Surv(start, stop, ev) ~ x, data = E, id = id)))
run("E missing id, na.fail", coxph(Surv(start, stop, ev) ~ x, data = E, id = id, na.action = na.fail)$n)
run("E missing id, na.action length", length(coxph(Surv(start, stop, ev) ~ x, data = E, id = id)$na.action))
# F. a missing x in a subject's only row: n.id counts the subjects with a row used
F <- A; F$x[7] <- NA
run("F n, n.id", { f <- coxph(Surv(start, stop, ev) ~ x, data = F, id = id); c(f$n, f$n.id) })
# G. id given as a character column
G <- A; G$id <- paste0("s", A$id)
run("G character id coef, n.id", { f <- coxph(Surv(start, stop, ev) ~ x, data = G, id = id); c(coef(f), f$n.id) })
# H. B with a subject's two events at overlapping rows? (not tried: survival checks the intervals only for multi-state)
