# Q between subgroups (random effects, Hartung-Knapp) where the effects of a subgroup are all equal, so that its standard
# error is 0 or a rounding residue: the limit as that error goes to 0 is sum((TE - TE0)^2 / se^2) over the others
show <- function(name, te, se, g) {
  m <- suppressWarnings(meta::metagen(te, se, subgroup = g, method.random.ci = "HK"))
  cat(name, "| se.w", format(m$seTE.random.w, digits = 6), "| TE.w", format(m$TE.random.w, digits = 6),
      "| Q.b", format(m$Q.b.random, digits = 8), "| p", format(m$pval.Q.b.random, digits = 6), "\n")
}
show("one zero, exact", c(1, 2, 2), c(0.5, 0.25, 0.25), c("a", "b", "b"))
show("one zero, rounding", c(-1.9, -0.8, -0.8), c(0.1117, 0.1822, 0.2149), c("a", "b", "b"))
show("one zero of three", c(1, 2, 2, 2.5), c(0.5, 0.25, 0.25, 0.5), c("a", "b", "b", "c"))
show("two zeros, same effect", c(2, 2, 2, 2), c(0.5, 0.5, 0.25, 0.25), c("a", "a", "b", "b"))
show("two zeros, other effects", c(1, 1, 2, 2), c(0.5, 0.5, 0.25, 0.25), c("a", "a", "b", "b"))
show("no zero", c(1, 2, 2.2), c(0.5, 0.25, 0.25), c("a", "b", "b"))
