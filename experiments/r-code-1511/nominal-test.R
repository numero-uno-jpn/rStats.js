# When nominal_test gives an empty row: the setting of the control, the attached package, the scope.
library(ordinal)
w <- wine
f <- clm(rating ~ temp + contact, data = w)
print(nominal_test(f))
print(nominal_test(f, scope = ~ temp))
f <- clm(rating ~ temp + contact, data = w, control = clm.control(gradTol = 1e-10))
print(nominal_test(f)); print(scale_test(f))
f <- clm(rating ~ temp + contact, data = w, control = clm.control(gradTol = 1e-8))
print(nominal_test(f))
print(summary(clm(rating ~ temp, nominal = ~ contact, data = w))$convergence)
