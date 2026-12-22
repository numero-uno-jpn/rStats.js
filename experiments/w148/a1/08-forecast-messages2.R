# A1 item 1 (08, after 04): the other forecast messages that rStats.js gives (stlm, stlf, seasonaldummy, tslm, ets's
# nmse, InvBoxCox's fvar, dm.test's h, stlm's etsmodel), each triggered by a designed call, on 9.1.0 and 9.0.2
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
cap <- function(expr) {
  w <- character(0)
  e <- withCallingHandlers(tryCatch({ force(expr); NULL }, error = function(e) conditionMessage(e)),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  list(warnings = w, error = e)
}
set.seed(1)
x48 <- 10 + cumsum(rnorm(48)) / 4 + rep(c(1, -1, 2, -2), 12)
out <- list(
  forecast = as.character(packageVersion("forecast")),
  stlm_nonseasonal = cap(stlm(x48)),
  stlf_nonseasonal = cap(stlf(x48)),
  seasonaldummy_nonseasonal = cap(seasonaldummy(x48)),
  tslm_season = cap(tslm(y ~ season, data = data.frame(y = x48))),
  tslm_season_ts = cap(tslm(ts(x48) ~ season)),
  ets_nmse = cap(ets(x48, nmse = 31)),
  invboxcox_fvar = cap(InvBoxCox(c(1, 2, 3), lambda = 0.5, biasadj = TRUE)),
  dm_h = cap(dm.test(c(1, -1, 2), c(0.5, 0.2, 1), h = 5)),
  stlm_AAA = cap(stlm(ts(x48, frequency = 4), etsmodel = "AAA")),
  hw_short = cap(hw(ts(x48[1:6], frequency = 4))),
  snaive_nonseasonal = cap(snaive(x48[1:3]))
)
cat(toJSON(out, auto_unbox = TRUE, null = "null"), "\n")
