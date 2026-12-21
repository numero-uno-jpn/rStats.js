# 1.35.1 small remnants: UNRESOLVED-ts-10 (auto.arima's "NaNs produced") — explained (2026-12-06, session 59)

Case 836 of fuzz1351-timeseries-fcarima (seed 1351005): auto.arima(stepwise = FALSE, lambda = 0, biasadj = TRUE) warns
"NaNs produced" and chooses the model rStats.js chooses. It had been read as the warning of a model the full search
rejects.

Designed probe experiments/check1351-ts10-probe1.{R,txt} (black-box, the case's first 12 values, two of them
negative): BoxCox(x, 0) warns "NaNs produced" (NaN at the negative values), BoxCox(abs(x), 0) and BoxCox(x, 0.5) do
not; auto.arima with lambda 0 warns in both searches (stepwise or not), on abs(x) not at all; Arima(x, order 0,
lambda 0) warns too. So the warning is the log of the Box-Cox transformation at negative values, not a rejected model.

rStats.js's boxCox gives the same NaN (silently) and its fits treat it as missing, as R's: the same model. Nothing
fixed; the entry is NEW-ts-50 (warning, D0926's kind: a NaN as R's without R's warning). The predicate now asks for
lambda 0 and a negative value (not for the full search).

For the owner: add R's warning "NaNs produced" where a Box-Cox transformation with lambda 0 meets a negative value
(boxCox has no warnings field; autoArima, arima with lambda, ets, stlm, forecast and the others that take lambda do)?
Recommended: not now (the result is R's; D0926 is the same choice), a P6 entry.

The owner's decision (2026-12-06, as recommended): the warning is not added; a P6 entry of D0926's kind.
