# 1.44.3: 独立レビューの続き (CSV の読み込み → 混合モデル → 回帰 → メタ分析) — 作業の記録

デバッグの段階の計画 (~/.claude/plans/fancy-fluttering-nova.md) の段階 3 の続き。HANDOFF の順に 1 分野ずつ、文脈のない
エージェント 1 体 (エージェントは起動しない・R と GPL のソースは読まない)。2 分野続けて確認済みの誤りが 0 なら止める。
作業ブランチ dev/review-1.44.3 (main 2730fd3a から、手元だけ)。

## 1. CSV の読み込み (2026-12-12、セッション 77)
- 範囲: src/io/delim.ts・encoding.ts・errors.ts・types.ts (約 1200 行。readTable・readCsv・readCsv2・readDelim・
  readDelim2・makeNames)。R の公開の出力との比較は許した (r-experiment-check.mjs を通してから docker の R 4.6.2)。
- 報告: experiments/review1443-csv.md
