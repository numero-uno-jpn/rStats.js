a <- tryCatch(format(car::yjPower(c(-2, 0, 1), 0.5), digits = 10), error = function(e) conditionMessage(e))
print(a)
print(b)
