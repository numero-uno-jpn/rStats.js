# エージェントへの依頼文: b6 メタ分析 (metafor・meta) (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: b6 メタ分析 (metafor・meta)

- ブランチ: `dev/w148-b6` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b6/log.md、CHANGELOG の行は experiments/w148/b6/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b6/`
- 新しい差異の ID: 起動のときに書く
- 範囲の決定: briefs/w147/completion-triage.ja.md (1.47.0 の見直しの表、ユーザーが推奨どおりに承認) の該当の行と、
  briefs/w147/completion-plan.ja.md の W8。差異の項目の本文は `node scripts/differences.mjs show <ID>`
- まず、何がもうあるかを確かめる (項目の一部は前の版で入っている可能性がある。あれば差異の項目を直すだけ)。
  experiments/w148/found.md にこの塊の項があれば、それも項目に入れる

**項目 (使い手に効く順):**

1. **D0884・W8:** rma.mv の cvvc と gcd (sp はイメージ 4.6.2-w147 にある)、confintRma の HT、rma.mh・rma.peto の leave1out と cumul。
   rma.glmm のほかの当てはめのパッケージはしない
2. 前の版の metafor の照合の残り (差異の DB の area:meta の UNRESOLVED や suspected があれば、項目として扱うかを「判断待ち」に)
