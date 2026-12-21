# A1 照合の残り (1.48.0) の記録 (時系列)

依頼文 experiments/w148/request-agent-a1.ja.md。worktree .claude/worktrees/w148a、ブランチ dev/w148-a1、土台 0716827ba (確認済み)。
計画 briefs/w148/plan.ja.md、全体の記録 experiments/w148-log.md。一時ファイルは $CLAUDE_JOB_DIR/tmp/a1/ (= /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/a1/)。

## 判断待ち

(なし)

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
