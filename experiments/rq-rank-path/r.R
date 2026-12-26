suppressMessages(library(quantreg)); D <- jsonlite::fromJSON(file("stdin"), simplifyDataFrame = FALSE)
o <- lapply(D, function(z) { d <- as.data.frame(lapply(z$d, function(v) { if (is.list(v)) v <- sapply(v, function(a) if (is.null(a)) NA else a); v })); r <- tryCatch({ fit <- suppressWarnings(eval(parse(text = z$f))); suppressWarnings(eval(parse(text = z$s))) }, error = function(e) conditionMessage(e)); list(id = z$id, r = if (is.character(r)) r else unname(split(r, row(r)))) })
writeLines(jsonlite::toJSON(o, digits = NA, auto_unbox = TRUE))
