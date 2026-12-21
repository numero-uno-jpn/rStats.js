# エージェントへの依頼文: b5 emmeans と順序のモデル (emmeans・ordinal) (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: b5 emmeans と順序のモデル (emmeans・ordinal)

- ブランチ: `dev/w148-b5` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b5/log.md、CHANGELOG の行は experiments/w148/b5/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b5/`
- 新しい差異の ID: 起動のときに書く
- 範囲の決定: briefs/w147/completion-triage.ja.md (1.47.0 の見直しの表、ユーザーが推奨どおりに承認) の該当の行と、
  briefs/w147/completion-plan.ja.md の W8。差異の項目の本文は `node scripts/differences.mjs show <ID>`
- まず、何がもうあるかを確かめる (項目の一部は前の版で入っている可能性がある。あれば差異の項目を直すだけ)。
  experiments/w148/found.md にこの塊の項があれば、それも項目に入れる

**項目 (使い手に効く順):**

1. **D1541:** 交互作用の対比での exclude・include、simple をリストで、combine (experiments/w147/w4/log.md の 8.3)
2. **D0843:** emmeans の fac.reduce、weights "show.levels"、cov.reduce の式と名前、contr
3. **D1111:** 残差の自由度が応答の数より少ない多変量 lm の emmeans
4. **D1113:** 空のセルが入れ子にする jointTests の by
5. **D1230:** covKeep の共変量の入れ子の検出
6. **D0862:** clm の柔軟なリンク (Aranda-Ordaz・log-gamma)、convergence()、slice()。clm2/clmm2 はしない
