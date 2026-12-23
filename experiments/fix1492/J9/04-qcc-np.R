# np chart, equal calibration sizes, new groups of another size (P11): center, limits and violating runs of qcc
library(qcc)
q <- qcc(c(5,7,6,4,8,6,5,7,6,6), type = "np", sizes = 50, newdata = c(12,11,13,12,10,14,12,11,13,3), newsizes = c(rep(100, 9), 30), plot = FALSE)
print(q$center)
print(unname(q$limits))
print(q$violations)
