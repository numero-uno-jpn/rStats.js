# 1.35.0 diagnosis, agreement and power, part 2 (experiments/feat135-diag2-log.md): TOSTER's log_TOST, wilcox_TOST and
# boot_t_TOST on small data, printing every element of the results (no source).
suppressPackageStartupMessages(library(TOSTER))
p <- function(...) cat(..., "\n")
f <- function(v) paste(sprintf("%.17g", v), collapse = " ")
show <- function(lab, r) {
  p("==", lab)
  if (is.character(r)) { p("error", r); return(invisible()) }
  for (nm in names(r)) {
    v <- r[[nm]]
    if (is.data.frame(v)) { p("--", nm, paste(names(v), collapse = ",")); p(paste(rownames(v), collapse = ",")); for (cn in names(v)) p(" ", cn, if (is.numeric(v[[cn]])) f(v[[cn]]) else paste(v[[cn]], collapse = " | ")) }
    else if (is.list(v)) { p("--", nm); for (k in names(v)) { w <- v[[k]]; if (is.numeric(w)) p(" ", k, f(head(w, 6)), "len", length(w)) else p(" ", k, paste(unlist(w), collapse = " | ")) } }
    else p("--", nm, if (is.numeric(v)) f(v) else paste(v, collapse = " | "))
  }
}
go <- function(lab, expr) {
  msgs <- character(0); w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) conditionMessage(e)),
    message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") },
    warning = function(w0) { w <<- c(w, conditionMessage(w0)); invokeRestart("muffleWarning") })
  show(lab, r)
  if (length(msgs)) p("messages", paste(msgs, collapse = " | "))
  if (length(w)) p("warnings", paste(w, collapse = " | "))
}
x <- c(5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1)
y <- c(5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0)
go("log two", log_TOST(x, y))
go("log two var.equal", log_TOST(x, y, var.equal = TRUE, eqb = c(0.9, 1.2)))
go("log paired", log_TOST(x, y[1:8], paired = TRUE))
go("log MET", log_TOST(x, y, hypothesis = "MET", eqb = 1.05))
go("log one", log_TOST(x))
go("log null", log_TOST(x, y, null = 1.1))
go("wilcox two", wilcox_TOST(x, y, eqb = 0.5))
go("wilcox paired", wilcox_TOST(x, y[1:8], paired = TRUE, eqb = 0.5))
go("wilcox one", wilcox_TOST(x, eqb = c(5, 6)))
go("wilcox one mu", wilcox_TOST(x, eqb = 0.5, mu = 5.5))
go("wilcox odds", wilcox_TOST(x, y, eqb = 0.5, ses = "odds"))
go("wilcox logodds", wilcox_TOST(x, y, eqb = 0.5, ses = "logodds"))
go("wilcox cstat", wilcox_TOST(x, y, eqb = 0.5, ses = "cstat"))
go("wilcox MET", wilcox_TOST(x, y, eqb = 0.2, hypothesis = "MET"))
set.seed(1); go("boot two stud", boot_t_TOST(x, y, eqb = 0.5, R = 20))
p("next", f(runif(2)))
set.seed(1); go("boot paired perc", boot_t_TOST(x, y[1:8], paired = TRUE, eqb = 0.5, R = 20, boot_ci = "perc"))
p("next", f(runif(2)))
set.seed(1); go("boot one basic", boot_t_TOST(x, eqb = c(5, 6), R = 20, boot_ci = "basic"))
p("next", f(runif(2)))
