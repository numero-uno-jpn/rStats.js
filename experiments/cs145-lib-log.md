# cs145-lib: A4 の否定された主張からライブラリ側の欠陥を仕分ける (1.45.0)

対象は experiments/cs145-verify-summary.md の候補 (落ちる pretty・tabulate、エンジンの "Invalid array length"、
「無効のはずの値を受け付けた」113 件、試走の mvrnorm n・pairs ref・clmm nAGQ、TSDoc と実装の既定値の 4 件)。R の probe は
experiments/cs145-lib/p1〜p7 (.R と .txt)。ライブラリ側は esbuild で src を 1 つにまとめた束で呼んだ (git の外の .tmp-cs145/)。

## 2026-12-15 (セッション 84)

- p1 (落ちる・配列の長さ・試走): 最初は pretty n=2^27 と tabulate 2^27 を入れて docker (1200m) が OOM で落ち、1 行しか出なかった
  → 2^24・2^25 に下げて流し直した。R は 2^31-1 で "cannot allocate vector of size 13.9 Gb" / "8.0 Gb" で止まる (メモリ次第)。
  V8 は new Array(2^27).fill(0) は通り 2^28 で落ちる → 上限は既存の約束 (D0439・D0463) と同じ 2^27 (D1475)。
  smooth.spline の小数 nknots は R が "bvalue() mflag != 0: should never happen!" (最初の tryCatch は警告で値を捨てた → p2 で
  withCallingHandlers に直して値を読んだ: df は 3.208 で nknots によらない) → R の誤り、rStats.js はエラー (D1476)。
  diffinv は R が lag・differences を切り捨てる (xi の長さも切り捨て後) → 同じに。clmm の nAGQ は R が丸める (既存の
  check1351 と同じ)、ただし 99・100・−100 で R は "NA/NaN/Inf in foreign function call" (50 は動く) → D1478 (rStats.js は
  50 と同じ logLik)。emmeans の contrast(trt.vs.ctrl/dunnett) の小数 ref は R がエラー、rStats.js は "a - undefined" を返した
  (本物)。pairs の ref はどちらも無視 (一致)。
- 「受け付けた」の仕分け (p2〜p5、分野ごとに 1 本): 大半は R も NaN・警告・値を返す、または検証の基準の呼び出しで
  その選択肢が効かない場所 (qcc の nsigmas は confidence.level があると無視、ciAuc/covRoc の bootN は delong で無視、
  rocTest の specificity は delong で無視、survivalROC の lambda は KM で無視: どれも R と同じ)、または LLM の主張の誤り
  (sfTest の x は値の範囲ではなく標本の大きさ、densityPlotData の bw の式は矛盾、glmer の nAGQ 100.0001 は R も切り捨てて受ける、
  rmst2・survreg の不正な status は Surv と同じく警告して除く)。pracma・extraDistr (gammainc・erfinv・rkumar など) は
  イメージにないので probe せず、文書どおりの NaN (perm は R の関数でない)。
- 本物と判断したもの: epiSs* の type (R は "unused argument")、alpha 0/1 (D1314 は誤りと書くのに受けた、supb の検出力 2)、metafor の level の範囲 (R は [0, 100] の外で
  エラー、0 と 100 は受ける)、rmaMv の Rscale (R なしでも検査)、loglin/loglm の負の start (逸脱度が負、0 は R も受ける)、
  mleProfile の alpha (1, 2) (R はエラー、1 は推定値だけ、0 は fuzz1351 で R が値を返す例があるのでそのまま)、
  multinom/polr の文字列の contrasts (R の multinom は警告して無視、polr は失敗; 共通の buildDesign で TypeError → lm なども、D1477)、
  lmDiagnosticsData の idN (plot.lm は切り捨てて 0..n)、funnelPlotData の reference、powerRocTest の focus (pROC は無視; D1477)、
  ocsbTest の maxlag (R はエラー)、monthdays/bizdays/easter の小数 (2000.5 年をうるう年に)、ppr の optlevel (R は切り捨て、
  rStats.js は丸め: nterms 2 で 0.5 と 1.5 の gof が R と別の段階)。
- R の誤りとして記録だけ: uniroot の小数 maxiter (R は警告の文の書式で止まる; D1479)。ndiffs は R が範囲外の alpha を
  警告して丸める、rStats.js は警告なしで同じ値 (数を返す関数なので警告を持てない、そのまま)。
- 試験 (test/cs145Lib.test.ts) を先に書き、古いコードで流した: 落ちる 2 件を除く 18 件すべて失敗。直した後は全部通過。
- 外れ: mvrnorm の小数 n を p2 の 2 次元の結果 ("non-conformable arguments") からエラーにしたら、fuzz1351 の 1 次元 n = 4.7
  (R は値を返す) で失敗した。p7 で次元ごとに見ると、R は floor(p n) 個の乱数が floor(n) 行を埋めるとき切り捨てと同じ乱数を返し
  (1 次元は常に、2 次元の 2.4)、ほかは止まる → 前の切り捨てが正しい。変更を戻し D1480 (r-fails) に記録、LB 番号を詰めた。
- 全体の試験を後ろで流している間に git stash で src を一時的に戻してしまい (api-ja-extract が HEAD でも 21 ファイル・約
  5100 行を足すことの確認)、その回の結果は使えない → 止めて流し直した。docs/ja/api はその既存の差分を持ち込まず、qmvt の
  要約 1 項目 (en・hash・ja「df が負: エラー」) だけ直した。
- 候補 5 (p6): escalc の add (1/2)、forwardsolve の upperTri (false)、kappa の norm (exact なら "2"、他は "1" = "O")、
  survregPredict の type ("lp"、R の既定 "response" との違いは D0974) は TSDoc・実装・R が一致。scaffold の解析が "1/2" の
  "1"、条件つきの既定値の最初の値、R の既定の言及を拾っただけ → TSDoc は変えない。
- 外れ 2: qmvt の負の df を p2 (2 次元、"f.lower = f(lower) is NA" で止まる) からエラーにしたら、全体の試験で fuzz1351 の
  qmvt 6 ファイルが失敗した: R は 1 次元や既定の corr では "NaNs produced" の NaN を返し、2 次元以上で uniroot が止まる。
  前の NaN (1.35.1 の注釈) は R の値のある場合と同じ → 戻した (既知の違いとして試験の表に既にある)。LB 番号をもう一度詰めた
  (最終: LB1〜LB18)。
- 全体の試験 (1 回目) のほかの失敗: (1) 作業用の束 .tmp-cs145/ が repo の中にあり categories・rNames・rIndexDoc が
  その export を数えた → repo の外へ移した (この 3 つは HEAD でも 7 件失敗する、既存)。(2) unknownOptions: modelMatrix の
  `options.contrasts === null` を option-keys.mjs が null を扱う印と読み、nullableOptions.ts に design の contrasts が
  足された → 局所変数に書き換え、生成物は元のまま。(3) fuzz1351-timeseries-urtest: ocsb.test の D0808・D0810 の既知の
  違いが「もう違わない」(違っていた例は maxlag -1 で、今は R と同じくエラー) → 表から ocsb.test を外した。
  (4) fuzzCoverage: 検査を足した mleProfile・monthdays・easter・bizdays の因子の組が機械の値と違う → その 4 関数の
  groups だけ書き換え (--write-factors は無関係の 13 ファイルを書き換えるので使わない)、新しい三つ組 4 件を todo.json に。
  metacont・metainc の 2 件は HEAD でも失敗する (既存)。
