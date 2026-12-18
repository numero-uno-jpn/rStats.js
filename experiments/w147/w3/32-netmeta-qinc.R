# W3 batch 3, UNRESOLVED-Cnet-1: netmeta's Q.inconsistency with a three-arm study whose contrasts do not close (within
# tol.multiarm): case 130 as recorded, with the multi-arm rows in another order, and with the treatments renamed so
# that the alphabetical first is another arm. Public calls only.
suppressPackageStartupMessages(library(netmeta))
g <- function(x) paste(sprintf('%.16g', x), collapse = ' ')
TE <- c(0.122, 0.335, 0.029, -0.917, 0.812, -0.524, 0.885, 0.373, 0.634, 0.262)
se <- c(0.332, 0.131, 0.279, 0.133, 0.103, 0.262, 0.163, 0.29325756597230357, 0.29495762407505249, 0.31464265445104544)
t1 <- c("A", "B", "C", "C", "A", "B", "A", "A", "A", "B"); t2 <- c("B", "C", "D", "A", "B", "A", "C", "B", "C", "C")
st <- c("s01", "s02", "s03", "s04", "s05", "s06", "s07", "multi", "multi", "multi")
q <- function(label, TE, se, t1, t2, st) {
  r <- netmeta(TE, se, t1, t2, st)
  cat(label, "| Q", g(r$Q), "| Q.het", g(r$Q.heterogeneity), "| Q.inc", g(r$Q.inconsistency), "\n")
}
q("as recorded", TE, se, t1, t2, st)
o <- c(1:7, 10, 8, 9)
q("multi rows B-C, A-B, A-C", TE[o], se[o], t1[o], t2[o], st[o])
o2 <- c(1:7, 9, 10, 8)
q("multi rows A-C, B-C, A-B", TE[o2], se[o2], t1[o2], t2[o2], st[o2])
# rows written the other way round (B-A for A-B etc.)
f <- c(rep(FALSE, 7), TRUE, TRUE, TRUE)
q("multi rows reversed (B-A, C-A, C-B)", ifelse(f, -TE, TE), se, ifelse(f, t2, t1), ifelse(f, t1, t2), st)
# A renamed Z (alphabetical: B, C, D, Z)
rn <- function(x) ifelse(x == "A", "Z", x)
q("A renamed Z", TE, se, rn(t1), rn(t2), st)
q("A renamed Z, multi rows B-C first", TE[o], se[o], rn(t1)[o], rn(t2)[o], st[o])
