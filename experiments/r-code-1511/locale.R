# Whether the order of the treatments of netmeta and mjca's levels follow the locale of R
cat(Sys.getlocale("LC_COLLATE"), sort(c("a", "B", "c")), "\n")
suppressMessages(library(netmeta))
n <- netmeta(c(1, 2, 1.5), c(1, 1, 1), c("a", "B", "a"), c("B", "c", "c"), c("s1", "s2", "s3"))
print(n$trts)
print(n$TE.random)
