# UNRESOLVED-desc-1: density with from = to. Public calls only: y at the points for designed data with bw 0.5, n 1, 2
# and 3, from = to = 0 or 0.25, and from = 0, to = 1e-9 / 0.5, the data inside or outside [lo, up] = [from - 4 bw,
# to + 4 bw] and its extension to 2 m cells.
show <- function(lab, d) cat(lab, "|", sprintf("%.17g", d$y), "\n")
xs <- list(zero = 0, two = c(0, 1), below = c(0, -2.5), above = c(0, 2.5), far = c(0, 9), farbelow = c(0, -9), mixed = c(-2, 0, 0, 2, 4, 6, 100))
for (nm in names(xs)) for (ft in list(c(0, 0), c(0.25, 0.25), c(0, 1e-9), c(0, 0.5))) for (n in c(1, 2, 3)) {
  show(sprintf("%s from=%g to=%g n=%d", nm, ft[1], ft[2], n), density(xs[[nm]], bw = 0.5, from = ft[1], to = ft[2], n = n))
}
# points next to up = 2 (from = to = 0, bw 0.5: lo -2, 512 grid points, xdelta 4 / 511) and to lo
xd <- 4 / 511
for (off in c(-1.3, -0.3, 0.3, 1.3)) {
  show(sprintf("edge up%+g", off), density(c(0, 2 + off * xd), bw = 0.5, from = 0, to = 0, n = 1))
  show(sprintf("edge lo%+g", off), density(c(0, -2 + off * xd), bw = 0.5, from = 0, to = 0, n = 1))
}
