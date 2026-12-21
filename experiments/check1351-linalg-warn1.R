# 1.35.1 P2 (experiments/check1351-p2-log.md, NEW-linalg-5): the conditions of R's warnings that rStats.js does not
# give yet, from R's output on designed grids. matrix: the data length x nrow x ncol x byrow; kappa: the matrix shape
# x exact x norm x method x triangular; chol(pivot = TRUE): matrices of known rank and tol; Matrix::lu: square and
# rectangular matrices with exact zero pivots. One line per call: the arguments | the value's summary | warnings |
# error. Public calls only.
suppressPackageStartupMessages(library(Matrix))
rec <- function(expr) {
  ws <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) list(err = conditionMessage(e))),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  list(v = v, w = paste(ws, collapse = " ## "))
}
out <- function(tag, r, show) {
  if (is.list(r$v) && identical(names(r$v), "err")) cat(tag, "\t|\t\t|", r$w, "\t| ERROR", r$v$err, "\n")
  else cat(tag, "\t|", show(r$v), "\t|", r$w, "\t|\n")
}
# matrix
for (len in 0:7) for (nr in list(NULL, 0, 1, 2, 2.7, 3, 4)) for (nc in list(NULL, 0, 1, 2, 3, 4)) for (br in c(FALSE, TRUE)) {
  a <- list(data = as.numeric(seq_len(len)), byrow = br)
  if (!is.null(nr)) a$nrow <- nr
  if (!is.null(nc)) a$ncol <- nc
  r <- rec(do.call(function(...) matrix(...), a))
  out(sprintf("matrix len=%d nrow=%s ncol=%s byrow=%s", len, if (is.null(nr)) "-" else format(nr), if (is.null(nc)) "-" else format(nc), br), r,
    function(v) paste(dim(v), collapse = "x"))
}
# kappa
ms <- list(full = matrix(c(2, 1, 0.5, -1, 3, 0.25, 0.75, -0.5, 4), 3), zero1 = matrix(0, 1, 1),
  sing = matrix(c(1, 2, 3, 2, 4, 6, 1, 0, 1), 3), tall = matrix(c(1, 2, 3, 4, 5, 7), 3), wide = matrix(c(1, 2, 3, 4, 5, 7), 2))
for (mn in names(ms)) for (ex in c(FALSE, TRUE)) for (nm in list(NULL, "1", "O", "o", "I", "i", "2", "F", "f", "M", "m", "E", "e"))
  for (me in list(NULL, "qr", "direct")) for (tr in list(NULL, FALSE, TRUE)) {
    a <- list(exact = ex)
    if (!is.null(nm)) a$norm <- nm
    if (!is.null(me)) a$method <- me
    if (!is.null(tr)) a$triangular <- tr
    r <- rec(do.call(function(...) kappa(...), c(list(ms[[mn]]), a)))
    out(sprintf("kappa %s exact=%s norm=%s method=%s triangular=%s", mn, ex, if (is.null(nm)) "-" else nm, if (is.null(me)) "-" else me,
      if (is.null(tr)) "-" else tr), r, function(v) format(v, digits = 6))
  }
# chol with pivoting
cms <- list(pd = matrix(c(4, 2, 1, 2, 3, 0.5, 1, 0.5, 2), 3), psd1 = matrix(1, 3, 3), psd2 = crossprod(matrix(c(1, 2, 0, 1, 1, 3), 2)),
  zero = matrix(0, 2, 2), indef = matrix(c(1, 2, 2, 1), 2), negdiag = matrix(c(-1, 0, 0, 2), 2), one = matrix(5, 1, 1), onezero = matrix(0, 1, 1),
  nearpsd = matrix(c(1, 1, 1, 1 + 1e-12), 2))
for (mn in names(cms)) for (tl in list(NULL, -1, 0, 1e-8, 0.5, 10)) {
  a <- list(pivot = TRUE)
  if (!is.null(tl)) a$tol <- tl
  r <- rec(do.call(function(...) chol(...), c(list(cms[[mn]]), a)))
  out(sprintf("chol %s tol=%s", mn, if (is.null(tl)) "-" else format(tl)), r, function(v) sprintf("rank=%d n=%d", attr(v, "rank"), ncol(v)))
}
# Matrix::lu
lms <- list(sq0 = matrix(0, 2, 2), sq2 = matrix(c(1, 2, 2, 4), 2), sq3 = matrix(c(1, 0, 0, 0, 0, 0, 0, 1, 1), 3),
  sqm0 = matrix(c(1, 2, -0, -0), 2), tall0 = matrix(c(1, 2, 3, 2, 4, 6), 3), tallcol0 = matrix(c(0, 0, 0, 1, 2, 3), 3),
  wide0 = matrix(c(0, 0, 1, 2, 3, 4), 2), wide2 = matrix(c(1, 2, 2, 4, 3, 5), 2), widelast = matrix(c(1, 2, 3, 6, 0, 0), 2),
  tallok = matrix(c(1, 2, 3, 4, 5, 7), 3), two0 = matrix(c(0, 0, 0, 0, 0, 0, 1, 1, 1), 3))
for (mn in names(lms)) {
  r <- rec(expand(lu(lms[[mn]])))
  out(sprintf("lu %s %dx%d", mn, nrow(lms[[mn]]), ncol(lms[[mn]])), r, function(v) paste("diagU", paste(format(diag(as.matrix(v$U))), collapse = ",")))
}
