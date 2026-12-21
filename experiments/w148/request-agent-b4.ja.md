# エージェントへの依頼文: b4 生存時間解析 (survival) (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: b4 生存時間解析 (survival)

- ブランチ: `dev/w148-b4` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b4/log.md、CHANGELOG の行は experiments/w148/b4/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b4/`
- 新しい差異の ID: 起動のときに書く
- 範囲の決定: briefs/w147/completion-triage.ja.md (1.47.0 の見直しの表、ユーザーが推奨どおりに承認) の該当の行と、
  briefs/w147/completion-plan.ja.md の W8。差異の項目の本文は `node scripts/differences.mjs show <ID>`
- まず、何がもうあるかを確かめる (項目の一部は前の版で入っている可能性がある。あれば差異の項目を直すだけ)。
  experiments/w148/found.md にこの塊の項があれば、それも項目に入れる

**項目 (使い手に効く順):**

1. **coxph の残差** (D0621・W8): martingale・deviance・score・Schoenfeld (scaled も)・dfbeta・dfbetas・partial。strata・重み・同順位の方法 (efron・breslow)・計数過程の形・frailty の当てはめで
2. **coxph の ties "exact"** (D0621): 組合せの部分尤度 (離散の時間の条件つきロジスティック)。大きな同順位での計算量に注意し、上限があればエラーと TSDoc で
3. **coxph の concordance** (D0621): survival の concordance の値と標準誤差 (重み・strata・同順位の扱い)
4. **Cox の曲線の scale** (W8): survfit の Cox の曲線の時間の尺度 (scale の引数)
5. **survfit の残り** (D0834・D1007・D1017・D1493): strata・集落・計数過程の Cox からの survfit、offset のある Cox からの survfitCoxph、表の n.id、
   frailty・tt のある coxph の id と、id で集落化した survfitCoxph
6. **survreg の cluster と、D0834 の残り** (offset のない当てはめの offset、aggregate の呼び出し、逆引用符の名前)
