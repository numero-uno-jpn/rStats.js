# 1.35.1 P2e (NEW-num-13): where R refuses a control value, does it evaluate the objective (and where), and when
# does it warn "NA/NaN function evaluation"; public calls only
calls <- 0; seen <- list()
f <- function(x) { calls <<- calls + 1; seen[[calls]] <<- x; if (x[1] > 3) NaN else sum(x * x) }
show <- function(lab, expr) {
  calls <<- 0; seen <<- list()
  w <- character(0)
  r <- withCallingHandlers(expr, warning = function(wn) { w <<- c(w, conditionMessage(wn)); invokeRestart("muffleWarning") })
  cat(lab, ": msg", r$message, "| par", r$par, "| obj", r$objective, "| calls", calls, "| at", unlist(lapply(seen, paste, collapse = ",")), "| warnings", w, "\n")
}
show("start 5 upper 3 diff.g 2", nlminb(c(5, 1), f, upper = 3, control = list(diff.g = 2)))
show("start 5 no bounds diff.g 2", nlminb(c(5, 1), f, control = list(diff.g = 2)))
show("start 1 diff.g 2", nlminb(c(1, 1), f, control = list(diff.g = 2)))
show("start NA diff.g 2", nlminb(c(NA, 1), function(x) sum(x * x), control = list(diff.g = 2)))
show("start NA, x2 only diff.g 2", nlminb(c(NA, 1), function(x) x[2] * x[2], control = list(diff.g = 2)))
show("start 5 lower 4 scale 2 diff.g 2", nlminb(c(5, 1), f, lower = 4, scale = 2, control = list(diff.g = 2)))
show("gradient given", nlminb(c(5, 1), f, function(x) 2 * x, control = list(sing.tol = 2)))
show("start 1 no refusal", nlminb(c(1, 1), f, control = list(iter.max = 1)))
