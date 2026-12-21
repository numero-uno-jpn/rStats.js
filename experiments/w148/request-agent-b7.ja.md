# エージェントへの依頼文: b7 回帰 (glm.nb・rq・GEE・rlm・survey・weightit・regtest) (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: b7 回帰 (glm.nb・rq・GEE・rlm・survey・weightit・regtest)

- ブランチ: `dev/w148-b7` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b7/log.md、CHANGELOG の行は experiments/w148/b7/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b7/`
- 新しい差異の ID: 起動のときに書く
- 範囲の決定: briefs/w147/completion-triage.ja.md (1.47.0 の見直しの表、ユーザーが推奨どおりに承認) の該当の行と、
  briefs/w147/completion-plan.ja.md の W8。差異の項目の本文は `node scripts/differences.mjs show <ID>`
- まず、何がもうあるかを確かめる (項目の一部は前の版で入っている可能性がある。あれば差異の項目を直すだけ)。
  experiments/w148/found.md にこの塊の項があれば、それも項目に入れる

**項目 (使い手に効く順):**

1. **rq の推測** (W8): summary.rq の se "iid"・"ker"・"boot" (boot の方法の種類と R の乱数での再現)、rank の iid: false
2. **GEE の jack・j1s・fij** (W8): geepack の分散の推定 (jackknife の 3 種)
3. **glm.nb の epsilon** (W8) と **glm.nb の遅い交互の当てはめ** (W7: maxit 100 まで回る場合。速くできれば直す。結果のビットを変えないこと)
4. **rlm の init** (W8): MASS の rlm の init (ls・lts・値のベクトル)。MM の初期値も R と同じ値にできるか (D0531 の経緯は差異の DB)
5. **svyglm の負の二項** (D1418) と **survey の式・quasi 族・AIC** (D0732)。集落・層・有限母集団の修正の設計はしない
6. **weightit の cauchit・cloglog** (D1174)、**regtest の retFit** (D0971)
