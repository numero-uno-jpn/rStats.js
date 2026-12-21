# 1.48.0 と rstats-ui 0.4.0 の記録 (時系列。決定もここ)

計画は [briefs/w148/plan.ja.md](../briefs/w148/plan.ja.md)。作業ブランチ dev/1.48 (worktree .claude/worktrees/w148)、エージェント用の
worktree .claude/worktrees/w148a (detached、毎回 dev/1.48 に合わせる)。塊ごとの記録は experiments/w148/<塊>/。

## 2026-12-21 — セッション 91: 範囲の決定と準備

- **ユーザーの決定:**
  - 1.47.0 の後の残りを全部 1 回で公開する。版は 1.48.0 (機能の追加を再開)
  - 実装は Claude の独立エージェントが分野ごとに 1 体ずつ行う
  - rstats-ui 0.4.0 を同じ日に公開する
  - emmeans への報告 D1548・D1549・D1554 の裏取りは ChatGPT に頼む (送るのはユーザー)
  - 計画を承認した (塊 A0・A1・B1〜B8・C、順序 A1 → B3 → B4 → B7 → B5 → B2 → B6 → B1 → B8)
- 状態の確認: 対応しない 35 件のうち D0616 は 1.47.0 で済み。1.47.0 で D1541・D1553 が加わった。見直しの表の D1443・D1436・D0678 は
  1.47.0 で直っている。照合のイメージ 4.6.2-w147 (statmod・sp・clubSandwich・logcondens) と 4.6.2-w147b (forecast 9.1.0) は手元にある。
- worktree w148 (dev/1.48) と w148a (detached) を main 1b788c9d2 から作った。node_modules は本体への symlink。
