# netcomb() on a network without sample sizes. Results of R only.
go <- function(name, e) cat(name, tryCatch({ v <- e; paste(format(v$Comp.common, digits = 7), collapse = " ") }, error = function(err) paste("ERROR", conditionMessage(err))), "\n")
te <- c(0.01, -0.11, -0.13, 0.06, -0.09, 0.73, 0.94, 0.76, -0.21, 0.44, 0); se <- c(0.35, 0.14, 0.32, 0.27, 0.33, 0.39, 0.31, 0.34, 0.34, 0.49, 0.37)
a <- c("A", "B", "A+B", "A", "A+B", "C", "A+C", "A+C", "A+B", "A", "C"); b <- c("P", "P", "P", "B", "A", "P", "C", "C", "A", "B", "P"); s <- paste0("s", 1:11)
n <- netmeta::netmeta(te, se, a, b, s, reference.group = "P")
go("all", netmeta::netcomb(n, inactive = "P")); print(traceback())
for (i in 1:11) go(paste("without", i), netmeta::netcomb(netmeta::netmeta(te[-i], se[-i], a[-i], b[-i], s[-i], reference.group = "P"), inactive = "P"))
