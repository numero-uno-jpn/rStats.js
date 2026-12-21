# 1.35.1 P3s probe: when does BTm warn "Player ability saturated - equivalent to fitting separate abilities." in place
# of "Ability modelled by predictors but no random effects"? Players 2 to 5 (all pairs played, 3 contests each,
# outcome cbind(win1, win2)), the models ~ x[..] and ~ x[..] + z[..], with and without (1 | ..); the warnings, sigma
# and the coefficients. Public calls only.
suppressPackageStartupMessages(library(BradleyTerry2))
set.seed(7)
warn_of <- function(expr) { w <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) conditionMessage(e)), warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }); list(v = v, w = w) }
for (np in 2:5) {
  lev <- sprintf("p%d", seq_len(np)); pr <- t(combn(np, 2))
  w1 <- c(2, 1, 3, 0, 2, 1, 2, 3, 1, 2)[seq_len(nrow(pr))]
  D <- data.frame(win1 = w1, win2 = 3 - w1); D$player1 <- factor(lev[pr[, 1]], lev); D$player2 <- factor(lev[pr[, 2]], lev)
  P <- data.frame(x = round(rnorm(np), 3), z = round(rnorm(np), 3))
  dat <- list(contests = D, predictors = P)
  for (m in c("x", "xz", "xR", "xzR")) {
    r <- warn_of(switch(m,
      x = BTm(cbind(win1, win2), player1, player2, ~ x[..], data = dat),
      xz = BTm(cbind(win1, win2), player1, player2, ~ x[..] + z[..], data = dat),
      xR = BTm(cbind(win1, win2), player1, player2, ~ x[..] + (1 | ..), data = dat, tol = 1e-10, maxiter = 500),
      xzR = BTm(cbind(win1, win2), player1, player2, ~ x[..] + z[..] + (1 | ..), data = dat, tol = 1e-10, maxiter = 500)))
    cf <- if (is.character(r$v)) r$v else paste(sprintf("%.6g", coef(r$v)), collapse = " ")
    sg <- if (is.character(r$v) || is.null(r$v$sigma)) "" else sprintf("sigma %.6g", r$v$sigma)
    cat(np, "players", m, "| coef", cf, sg, "| warnings:", paste(r$w, collapse = " / "), "\n")
  }
}
