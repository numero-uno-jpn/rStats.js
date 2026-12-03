# 1.35.0 diag3: survivalROC's NNE symmetric window with tied markers (designed: one tie group at a time, no censoring,
# distinct times), every predict.time between the event times
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
set.seed(8)
tm <- sample(1:12)
mks <- list(a = c(1, 2, 3, 3, 3, 4, 5, 6, 7, 8, 9, 10), b = c(1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 10),
            c = c(1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10), d = c(1, 2, 3, 4, 5, 6, 6, 7, 8, 9, 10, 11),
            e = c(3, 1, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10))
cases <- list()
for (nm in names(mks)) for (sp in c(0.1, 0.2, 0.3)) for (t in seq(1.5, 11.5, 1)) {
  msg <- capture.output(res <- tryCatch(survivalROC(Stime = tm, status = rep(1, 12), marker = mks[[nm]], predict.time = t, span = sp, window = "symmetric"), error = function(e) paste("ERROR", conditionMessage(e))))
  cases[[length(cases) + 1]] <- list(set = nm, span = sp, window = "symmetric", predict.time = t, res = res)
}
sets <- lapply(mks, function(m) list(time = tm, status = rep(1, 12), marker = m))
cat(toJSON(list(sets = sets, cases = cases), digits = NA, auto_unbox = TRUE, null = "null"))
