# A1 照合の残り (1.48.0) の記録 (時系列)

依頼文 experiments/w148/request-agent-a1.ja.md。worktree .claude/worktrees/w148a、ブランチ dev/w148-a1、土台 0716827ba (確認済み)。
計画 briefs/w148/plan.ja.md、全体の記録 experiments/w148-log.md。一時ファイルは $CLAUDE_JOB_DIR/tmp/a1/ (= /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/a1/)。

## 判断待ち

- 項目 5 の「本物の残り 2 件」の読み方: 102 関数の調査の本物 4 関数 (直したのは 2 件) と、セッション 71 の候補 2 件 (glmConfint・dnbinom)
  のどちらも直っていた。推奨: 項目 5 は閉じる。ほかの案: 別の 2 件を指していたなら、その名前を教えてもらって調べる。

## 残り

(なし)

## 2026-12-21 開始
- 決まりの変更 (コーディネーターから、作業中に): 新しい警告は英語の文を src に書くだけ。8 言語のカタログ・when・契約は
  P9 でメインのセッションが作る。新しい警告は changelog-lines.md の「## Warnings (to catalogue in P9)」に 1 行ずつ。
  warning:audit は流さない。

## 項目 6 RC4-1: forecastFromArima を R の 17 桁の係数で固定して照合 (直した: 試験)

- 02-rc41-arima-17.R (4.6.2-w147b, forecast 9.1.0): 試験の 2 つの当てはめ (AR(1)、ARIMA(2,1,1)) の係数・sigma2・forecast() の平均と
  区間を 17 桁で。係数を固定した当てはめ (fixed、transform.pars = FALSE) でも R の予測は同じ。
- c02-rc41.mts: rStats.js の arima を R の係数で固定すると sigma2 は AR(1) で一致、(2,1,1) で 2.5e-13、予測の平均・区間は 4.6e-14 以内
  (推定させた当てはめの係数は 5e-7 と 2.6e-5 ずれる: 0.0051 の許容はこの差の分)。
- oracle/forecastFromArimaStats.R → test/fixtures/forecastFromArimaStats.json (イメージ 4.6.2-w147b)。test/forecastFromArimaStats.test.ts に
  「R の 17 桁の係数で固定した当てはめで 1e-12 (相対)」の試験を足した (sigma2・平均・区間)。既存の許容 0.0051 の試験は当てはめの差の
  試験としてそのまま。R の実験 1 回。

## 項目 5 極端な尺度で黙って NaN の「本物の残り 2 件」(既に直っていた: 記録)

- HANDOFF-until-1.42.1 の節「極端な尺度で黙る 102 関数の調査と 2 件の修正」: 本物 (W) は 4 関数 (coxme・predict.coxme・anova.coxme と
  summary.tobit) で、直したのは 2 件 (coxme の時刻のまとめ、tobit の Log(scale) の z と p)。4 関数とも 1.41.1 で直っている
  (test/scalesilent.test.ts 3 件、今も通過)。節の中に「未対応 2 件」に当たるものはない。
- 同じ頃の「この版の外の候補」(セッション 71) の 2 件、(a) glmConfint の重み ×1e-10・×1e100 で NaN と (b) dnbinom(1e100, 1e300, mu 1e100, log)
  の −3.6e34 は 1.47.0 の W1 で直っている: c01-silent-candidates.mts で (b) は −116.048 (正しい)、(a) は重み ×1e100 で推定値そのもの
  (正しい: 必要な逸脱度の変化が 3.8e-100)、×1e-10 で NaN は当てはめが倍精度で計算できない所の NaN として D1495 (r-fails、R はエラー) と
  glmConfint の TSDoc に書いてある。
- 結末: 残りなし (どちらの読み方でも直っている)。判断待ちに書いた (読み方の確認)。
