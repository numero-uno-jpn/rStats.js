suppressPackageStartupMessages(library(pROC))
options(digits = 14)
d2 <- list(controls = c(1, 2, 2, 3, 5, 7, 4, 3), cases = c(2, 4, 5, 5, 8, 9, 10, 6))
r <- roc(controls = d2$controls, cases = d2$cases, quiet = TRUE)
for (n in c(3, 4, 10)) {
  s <- smooth(r, method = "fitdistr", n = n)
  print(s$sensitivities); print(s$specificities); print(auc(s))
}
sc <- smooth(r, method = "fitdistr", n = 3, bw = 0.5); print(sc$sensitivities)
sc <- smooth(r, method = "fitdistr", n = 3, adjust = 2); print(sc$sensitivities)
print(smooth(r, method = "density", n = 4)$sensitivities)
print(smooth(r, method = "density", n = 4)$specificities)
