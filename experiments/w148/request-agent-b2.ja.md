# エージェントへの依頼文: b2 検定と ROC (htest・pROC・TOSTER・epiR・powerSurvEpi・survivalROC) (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: b2 検定と ROC (htest・pROC・TOSTER・epiR・powerSurvEpi・survivalROC)

- ブランチ: `dev/w148-b2` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b2/log.md、CHANGELOG の行は experiments/w148/b2/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b2/`
- 新しい差異の ID: 起動のときに書く
- 範囲の決定: briefs/w147/completion-triage.ja.md (1.47.0 の見直しの表、ユーザーが推奨どおりに承認) の該当の行と、
  briefs/w147/completion-plan.ja.md の W8。差異の項目の本文は `node scripts/differences.mjs show <ID>`
- まず、何がもうあるかを確かめる (項目の一部は前の版で入っている可能性がある。あれば差異の項目を直すだけ)。
  experiments/w148/found.md にこの塊の項があれば、それも項目に入れる

**項目 (使い手に効く順):**

1. **pROC の残り** (D0891・W8): ci.thresholds・ci.se・ci.sp、coords の入力 (x・input の種類)、平滑化 (binormal・density・fitdistr・logcondens。
   logcondens はイメージ 4.6.2-w147 にある)
2. **D0614:** fisher.test の hybrid、wilcox.test の digits.rank、Kendall の O(n log n) の数え方 (結果のビットを変えないこと)。workspace はしない
3. **D0891 の残り:** ScheffeTest の複数の項、power.williams.test。Williams の α = 0.01 はしない (PMCMRplus にも表がない)
4. **D0615:** kappa (行列の条件数) の inv_z。複素行列・EISPACK・LINPACK はしない
5. **W8:** TOSTER の boot_log_TOST、epiR のほかの族、powerSurvEpi、survivalROC の NNE
