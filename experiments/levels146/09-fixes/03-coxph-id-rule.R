# levels 1.46.0 (b) fixes, probe 3 (after probe 2: an id shared by rows without start made the variance robust,
# clustered by id): when the id decides the robust variance and its clusters. Public calls and documented values only.
suppressPackageStartupMessages(library(survival))
options(digits = 15)
run <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(sprintf("%-52s %s%s\n", label, if (is.character(r)) paste(r, collapse = " ") else paste(sprintf("%.15g", r), collapse = " "),
    if (length(w)) paste0("  [W] ", paste(unique(w), collapse = " | ")) else ""))
}
# var, naive.var (NA: none), n, n.id
v <- function(f) c(f$var, if (is.null(f$naive.var)) NA else f$naive.var, f$n, if (is.null(f$n.id)) NA else f$n.id)
C <- data.frame(time = c(5, 3, 8, 1, 9, 4, 7, 6), ev = c(1, 1, 0, 1, 0, 1, 1, 0), x = c(1.2, 0.3, -0.5, 2, 0.7, 0.1, 0.9, -0.2))
# 1. right censored, ids shared, at most one event per id (rows 1-2: one event; 3-4; 5-6; 7-8)
C1 <- C; C1$ev <- c(1, 0, 0, 1, 0, 1, 1, 0); C1$id <- c(1, 1, 2, 2, 3, 3, 4, 4)
run("1 shared id, <=1 event per id: var naive n n.id", v(coxph(Surv(time, ev) ~ x, data = C1, id = id)))
run("1 the same with cluster(id)", v(coxph(Surv(time, ev) ~ x + cluster(id), data = C1)))
run("1 the same with robust = TRUE, id", v(coxph(Surv(time, ev) ~ x, data = C1, id = id, robust = TRUE)))
run("1 no id, robust = TRUE (per row)", v(coxph(Surv(time, ev) ~ x, data = C1, robust = TRUE)))
# 2. right censored, id 1 with two events (as probe 2's D)
C2 <- C; C2$id <- c(1, 1, 2, 2, 3, 3, 4, 4)
run("2 shared id, id 1 two events: var naive n n.id", v(coxph(Surv(time, ev) ~ x, data = C2, id = id)))
run("2 robust = FALSE", v(coxph(Surv(time, ev) ~ x, data = C2, id = id, robust = FALSE)))
# 3. right censored, unique id, robust = TRUE (each row its own cluster either way)
C3 <- C; C3$id <- 1:8
run("3 unique id, robust = TRUE", v(coxph(Surv(time, ev) ~ x, data = C3, id = id, robust = TRUE)))
# 4. the two events of id 1 in C2, one row dropped for a missing x: the events counted among the rows used?
C4 <- C2; C4$x[2] <- NA
run("4 id 1's second event row dropped (NA x)", v(coxph(Surv(time, ev) ~ x, data = C4, id = id)))
run("4 the same with cluster(id)", v(coxph(Surv(time, ev) ~ x + cluster(id), data = C4)))
# 5. counting process: subject 1 with two events, one of the two rows dropped (NA x)
A <- data.frame(id = c(1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 8),
  start = c(0, 5, 0, 4, 0, 3, 0, 0, 0, 0, 0), stop = c(5, 9, 4, 8, 3, 7, 6, 5, 4, 10, 2),
  ev = c(1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1), x = c(1, 1.5, 2, 2.2, 3, 3.5, 0.4, 5, 2.5, -1, 0.8))
A5 <- A; A5$x[1] <- NA
run("5 counting process, an event row of id 1 dropped", v(coxph(Surv(start, stop, ev) ~ x, data = A5, id = id)))
# 6. strata with an id: an id with two events in two strata
C6 <- C2; C6$s <- c(1, 2, 1, 2, 1, 2, 1, 2)
run("6 strata, id 1 one event in each stratum", v(coxph(Surv(time, ev) ~ x + strata(s), data = C6, id = id)))
run("6 the same with cluster(id)", v(coxph(Surv(time, ev) ~ x + strata(s) + cluster(id), data = C6)))
# 7. case weights 2 (integers) with an id and no repeated events: robust?
C7 <- C1; w7 <- c(2, 1, 1, 2, 1, 1, 2, 1)
run("7 integer weights, id, <=1 event per id", v(coxph(Surv(time, ev) ~ x, data = C7, id = id, weights = w7)))
# 8. the score and the Wald test of probe 2's D (summary: robust se, z, p), to compare
run("8 D summary coefficients", summary(coxph(Surv(time, ev) ~ x, data = C2, id = id))$coefficients)
run("8 D robscore", summary(coxph(Surv(time, ev) ~ x, data = C2, id = id))$robscore)
