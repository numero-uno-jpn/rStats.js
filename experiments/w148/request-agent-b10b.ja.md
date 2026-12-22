# エージェントへの依頼文: B10b 層と計数過程の Cox からの survfit (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミットは起動のときに書き込む。

---

## この塊: B10b 層と計数過程の Cox からの survfit

- ブランチ: `dev/w148-b10b` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b10b/log.md、CHANGELOG の行は experiments/w148/b10b/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b10b/`
- 新しい差異の ID: `differences.mjs add` が次の番号を振る
- ユーザーの決定 (2026-12-22): 層 (strata) のある coxph からの survfit (survfitCoxph) と、計数過程 (start, stop] の coxph からの曲線を入れる。
  offset のある Cox からの曲線、frailty・tt の id、id で集落化した曲線は「対応しない」で閉じた (触らない)
- 前の塊 B4 の記録 experiments/w148/b4/log.md の「残り」と、差異 D0834・D1017・D1493 に今の状態がある。B4 は「基準ハザードの中心の書き直しと出力の形の
  変更、1〜2 日」と見込んだ

**項目:**

1. **層のある coxph からの survfitCoxph:** survival の `survfit(coxph(Surv(t, s) ~ x + strata(g)), newdata)`。層ごとの基準ハザード、層ごとの曲線 (newdata の行 ×
   層)、表 (n・events・median・信頼区間)、ties の efron・breslow、重み。出力の形は今の survfitCoxph の結果に層の欄を足す形で、層のない当てはめの出力は変えない
2. **計数過程の coxph からの survfitCoxph:** (start, stop] のデータ (時間依存の共変量)。リスク集合が start で入る。id のある場合の個人の曲線
   (`survfit(fit, newdata, id = ...)`) は R の出力で確かめられる範囲で
3. 1 と 2 を合わせた当てはめ (層 + 計数過程) と、R の summary の times・censored の扱い
