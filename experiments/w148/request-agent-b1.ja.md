# エージェントへの依頼文: b1 分布と乱数 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: b1 分布と乱数

- ブランチ: `dev/w148-b1` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b1/log.md、CHANGELOG の行は experiments/w148/b1/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b1/`
- 新しい差異の ID: 起動のときに書く
- 範囲の決定: briefs/w147/completion-triage.ja.md (1.47.0 の見直しの表、ユーザーが推奨どおりに承認) の該当の行と、
  briefs/w147/completion-plan.ja.md の W8。差異の項目の本文は `node scripts/differences.mjs show <ID>`
- まず、何がもうあるかを確かめる (項目の一部は前の版で入っている可能性がある。あれば差異の項目を直すだけ)。
  experiments/w148/found.md にこの塊の項があれば、それも項目に入れる

**項目 (使い手に効く順):**

1. **D0612:** 分布の引数のベクトルの使い回し (`rnorm(3, mean = [0, 10, 100])` など、r 関数すべてと、d・p・q 関数で R が使い回すもの)。
   型と TSDoc も。既存の呼び出しの結果のビットを変えないこと
2. **D0613:** R の既定以外の乱数の種類: Wichmann-Hill・Marsaglia-Multicarry・Super-Duper・Knuth-TAOCP・Knuth-TAOCP-2002、正規の Box-Muller・
   Ahrens-Dieter・Kinderman-Ramage。user-supplied はしない。R の set.seed(kind = ...) と同じ列を出す
3. **D0899:** psmirnov・qsmirnov の simulate と B、qsmirnov の exact = FALSE
4. **W8:** MASS の rnegbin と、当てはめの simulate (glm・glm.nb など、R の simulate のある当てはめで、まだないもの)
