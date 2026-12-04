# 1.35.1 P2 (smoothing): the warnings of supsmu with missing values (one and two), ksmooth's n.points of 0.5 and 2.5,
# loess.smooth with a missing y. Public calls only; one line per call.
say <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(conditionMessage(e), class = "perr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  msg <- if (inherits(v, "perr")) paste("ERROR:", v) else paste("ok", paste(format(unlist(v)), collapse = " "))
  cat(label, "|", gsub("\n", " ", msg), if (length(w)) paste("| W:", paste(gsub("\n", " ", w), collapse = " / ")) else "", "\n")
}
x <- c(1, 2, 3, 4, 5, 6, 7, 8)
y <- c(1.2, 0.8, 2.5, 1.9, 3.3, 2.7, 4.1, 3.6)
say("supsmu 1 NA", supsmu(x, replace(y, 3, NA)))
say("supsmu 2 NA", supsmu(x, replace(y, c(3, 6), NA)))
say("supsmu NaN x", supsmu(replace(x, 2, NaN), y))
say("ksmooth n.points 0.5", ksmooth(x, y, n.points = 0.5))
say("ksmooth n.points 2.5", ksmooth(x, y, n.points = 2.5))
say("ksmooth n.points 0", ksmooth(x, y, n.points = 0))
say("loess.smooth NA y", loess.smooth(x, replace(y, 3, NA), evaluation = 4))
say("loess.smooth NA x", loess.smooth(replace(x, 3, NA), y, evaluation = 4))
say("loess.smooth", loess.smooth(x[-3], y[-3], evaluation = 4))
say("lowess NA y", lowess(x, replace(y, 3, NA)))
