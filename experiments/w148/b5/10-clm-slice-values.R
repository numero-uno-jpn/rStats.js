library(ordinal)
cat("wine:", jsonlite::toJSON(list(rating = as.character(wine$rating), temp = as.character(wine$temp), contact = as.character(wine$contact), judge = as.character(wine$judge))), "\n")
js <- function(x) jsonlite::toJSON(as.numeric(x), digits = I(12))
emit <- function(label, fm, ...) {
  sl <- slice(fm, ...)
  cat("----", label, "\n")
  for (nm in names(sl)) { cat("name:", nm, "\n"); cat("value:", js(sl[[nm]][[1]]), "\n"); cat("logLik:", js(sl[[nm]]$logLik), "\n"); if (!is.null(sl[[nm]]$quad)) cat("quad:", js(sl[[nm]]$quad), "\n") }
}
fm <- clm(rating ~ temp + contact, data = wine)
emit("logit", fm, lambda = 2, grid = 5)
emit("parm-nquad", fm, parm = "tempwarm", lambda = 3, grid = 7, quad.approx = FALSE)
fm2 <- clm(rating ~ temp, scale = ~ contact, nominal = ~ contact, data = wine, link = "probit")
emit("scale-nominal-probit", fm2, lambda = 1.5, grid = 5)
fm3 <- clm(rating ~ temp + contact, data = wine, threshold = "symmetric")
emit("symmetric", fm3, lambda = 2, grid = 5)
cat("---- convergence\n")
for (f in list(fm, fm2, fm3)) { cv <- convergence(f); cat("condH:", cv$info$cond.H, "\neigen:", js(cv$eigen.values), "\nestimate:", js(cv$coefficients[, "Estimate"]), "\nstderr:", js(cv$coefficients[, "Std.Err"]), "\n") }
