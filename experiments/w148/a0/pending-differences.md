# A0: differences entries to add after A1 is merged (A1 has the IDs from D1555)

## D-A0-1 (after D1254; classification design-choice; functions nsdiffs; tags area:time-series pkg:forecast topic:warnings topic:degenerate)

en:
- **nsdiffs' warning when the test fails** (`nsdiffs`; 1.48.0): as forecast, a test that fails ends the differencing
  with the warning "The chosen seasonal unit root test encountered an error when testing for the first difference.
  From ...(): ... 0 seasonal differences will be used. Consider using a different unit root test." (the difference
  being tested and the differences kept). For a series too short for the OCSB test (at most m + 5 values), forecast's
  middle line names an error inside R that depends on the length ("<-(): invalid time series parameters specified
  (1)" at m + 5 values, "if(): missing value where TRUE/FALSE needed" at 8 values with m = 4, "ts(): 'ts' object must
  have one or more observations" at 5 in forecast 9.1.0); rStats.js's says what is wrong ("ocsbTest(): 9 values are too few for the test
  with up to 3 lags (more than m + 5 = 9 are needed)"). For an internal missing value ("na.omit.ts(): time series
  contains internal NAs") and the seasonal-strength test below two periods ("stl(): series is not periodic or has
  less than two periods") the warning is R's. experiments/w148/a0/01-nsdiffs-ocsb-fail.R (forecast 9.0.2 and 9.1.0).

ja:
- **検定が失敗したときの nsdiffs の警告** (`nsdiffs`; 1.48.0): forecast と同じく、検定が失敗すると差分をそこで止め、
  警告 "The chosen seasonal unit root test encountered an error when testing for the first difference. From ...(): ...
  0 seasonal differences will be used. Consider using a different unit root test." (調べていた差分と、残す差分の数) を
  出します。OCSB 検定には短すぎる系列 (m + 5 個以下) では、forecast の中の行は長さによって変わる R の内部のエラーを
  示します (m + 5 個で "<-(): invalid time series parameters specified (1)"、m = 4 の 8 個で "if(): missing value where
  TRUE/FALSE needed"、forecast 9.1.0 の 5 個で "ts(): 'ts' object must have one or more observations")。rStats.js の行は何が足りないかを示します
  ("ocsbTest(): 9 values are too few for the test with up to 3 lags (more than m + 5 = 9 are needed)")。内側の欠測
  ("na.omit.ts(): time series contains internal NAs") と、2 周期に満たない季節の強さの検定 ("stl(): series is not
  periodic or has less than two periods") では R と同じ警告です。experiments/w148/a0/01-nsdiffs-ocsb-fail.R (forecast 9.0.2 と 9.1.0)。
