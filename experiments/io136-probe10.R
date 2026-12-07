# io136 probe 10: read.csv on files: the warning on a missing final newline by the file's length, unclosed quotes where
# they begin, flush with and without names. Written for rStats.js (no ported code).
rd <- function(tag, text, ...) {
  p <- tempfile(); writeChar(text, p, eos = NULL, useBytes = TRUE)
  w <- character(0)
  r <- withCallingHandlers(tryCatch(read.csv(p, ...), error = function(e) paste("ERROR", conditionMessage(e))),
    warning = function(x) { w <<- c(w, sub(" on '.*'$", "", conditionMessage(x))); invokeRestart("muffleWarning") })
  if (is.character(r)) cat(sprintf("%-26s %s\n", tag, r)) else
    cat(sprintf("%-26s %dx%d rows=[%s] warn=[%s]\n", tag, nrow(r), ncol(r), paste(apply(r, 1, paste, collapse = "|"), collapse = " / "), paste(w, collapse = " // ")))
}
for (n in c(1, 4, 5, 6, 7, 10)) rd(paste("no newline, rows", n), paste0("a,b\n", paste(rep("1,2", n), collapse = "\n")))
rd("no newline header only", "a,b")
rd("quote open start row1", "a,b\n\"x,2\n3,4\n")
rd("quote open mid row1", "a,b\nab\"c,2\n")
rd("quote open start row3", "a,b\n1,2\n3,4\n\"x,5\n6,7\n")
rd("quote open mid row3", "a,b\n1,2\n3,4\nx\"y,5\n6,7\n")
rd("quote open start row8", paste0("a,b\n", paste(rep("1,2", 7), collapse = "\n"), "\n\"x,5\n6,7\n"))
rd("quote open mid row8", paste0("a,b\n", paste(rep("1,2", 7), collapse = "\n"), "\nx\"y,5\n6,7\n"))
rd("quote mid closed", "a,b\nab\"c\"d,2\n")
rd("quote mid closed sep", "a,b\nab\"c,d\",2\n")
rd("ragged 7th line", "a,b\n1,2\n1,2\n1,2\n1,2\n1,2\n1,2,3,4,5\n")
