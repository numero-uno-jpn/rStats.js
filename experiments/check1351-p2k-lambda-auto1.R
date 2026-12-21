# 1.35.1 P2k probe: the Box-Cox lambda that forecast's "auto" gives in auto.arima and Arima against BoxCox.lambda
# (fuzz1351-timeseries-fcarima: auto.arima's lambda -0.8999 where rStats.js's boxCoxLambda gives -0.9999). The series
# of that case (26 values of frequency 4) and a clean positive one. Each line: the call and its lambda.
x <- ts(c(1.7444610595703127e-05,2.6007652282714845e-05,2.0194053649902344e-05,1.8210411071777343e-05,1.6440391540527344e-05,2.654552459716797e-05,2.266216278076172e-05,0.00068658161163330077,1.7560958862304689e-05,1.2740135192871094e-05,1.3548851013183594e-05,1.632976531982422e-05,1.5443801879882812e-05,1.4635086059570313e-05,1.2957572937011719e-05,2.5466918945312501e-05,2.2603988647460939e-05,2.0664215087890624e-05,2.8768539428710938e-05,2.4993896484374998e-05,2.4925231933593749e-05,1.9383430480957031e-05,2.0496368408203126e-05,2.175617218017578e-05,2.1937370300292969e-05,1.6549110412597658e-05), frequency = 4)
z <- ts(c(21.172, 22.517, 20.106, 18.873, 21.649, 22.778, 19.761, 18.299, 21.026, 23.006, 20.468, 18.652, 20.437, 22.381,
  19.918, 17.716, 20.884, 22.663, 20.231, 18.988, 21.592, 23.389, 20.879, 19.204), frequency = 4)
for (nm in c("x", "z")) {
  y <- if (nm == "x") x else z
  cat(nm, "BoxCox.lambda", signif(forecast::BoxCox.lambda(y), 10), "\n")
  cat(nm, "BoxCox.lambda lower 0", signif(forecast::BoxCox.lambda(y, lower = 0), 10), "\n")
  cat(nm, "BoxCox.lambda lower -0.9", signif(forecast::BoxCox.lambda(y, lower = -0.9), 10), "\n")
  cat(nm, "auto.arima auto", signif(forecast::auto.arima(y, lambda = "auto")$lambda, 10), "\n")
  cat(nm, "auto.arima auto stationary", signif(forecast::auto.arima(y, lambda = "auto", stationary = TRUE)$lambda, 10), "\n")
  cat(nm, "Arima auto", signif(forecast::Arima(y, order = c(1, 0, 0), lambda = "auto")$lambda, 10), "\n")
}
