# エージェントへの依頼文: A1 照合の残り (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。

---

## この塊: A1 照合の残り

- ブランチ: `dev/w148-a1` (worktree w148a、土台は dev/1.48 の先端。コミットは「この塊」を渡すときに書く)
- 記録: experiments/w148/a1/log.md、CHANGELOG の行は experiments/w148/a1/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/a1/` (コミットしない scratch はここに)
- 新しい差異の ID: D1555 から
- 前の版の記録 (読むのは関係する節だけ。grep で探す): experiments/w147/w3/log.md (W3 の 4 回)、experiments/w147/w4/log.md (W4)、
  experiments/w147-log.md、HANDOFF.md の「残りの作業 (W ごと)」

**項目 (上から順に。各項目の結末は「直した」「差異の DB に理由つきで記録した」「未解明 (理由と実験の回数)」のどれか):**

1. **forecast の fixture を 9.1.0 に上げる。** イメージ rstats-oracle-amd64:4.6.2-w147b (forecast だけ 9.0.2 → 9.1.0、
   experiments/w147/w3/forecast91/)。
   - forecast を使う oracle と網羅の配列の実験を 9.1.0 で作り直す
   - 1.47.0 の見込みでは新しい差が約 40 件、古い KNOWN が 13 件。それぞれ仕分ける
   - ets の文言 "No model able to be fitted" が 9.1.0 で "No model could be fitted." に変わった。D1242 の正規表現に足す
   - R008・R044・D0801・D1442 は 1.47.0 で 9.1.0 と一致済み (w3/log.md の「forecast 9.1.0」の節)
   - 終わったら、forecast の fixture のタグをどれにしたかを報告する
2. **W3 の残り** (w3/log.md の節 mv-2・plot-2):
   - mv-2: mjca の部分集合の行の座標・indicator・adjusted (Burt は一致済み)
   - plot-2: clm の当てはめの組合せの残り 19 件
   - D1553: rqSummary の se "rank" で、推定値での頂点が退化した (すべての行で厳密に当てはまる) ときの経路の追跡。
     直せれば quantreg と同じく推定値を両端にする
3. **W4 の残り:** UNRESOLVED-W4-1〜7 (w4/log.md)、網羅の配列での 1e±150 の値と多数の水準 (見直しの表 briefs/w147/completion-triage.ja.md の 2 節)。
   D1541 (exclude/include・simple のリスト・combine) は B5 の機能なので、ここではしない
4. **special1b1 の深い点検** (gamma・不完全ガンマ。experiments/review1444-log.md の special1b1 の節と experiments/review1443-glm-special1b1.md):
   浅い型は済み。深い型の点検 (極の近く・大きな引数・不完全ガンマの両側・桁落ち) を、R の値と比べて行う
5. **極端な尺度で黙って NaN になる本物の残り 2 件** (briefs/handoff/HANDOFF-until-1.42.1.md の「極端な尺度で黙る 102 関数の調査と 2 件の修正」の節と
   experiments/edgeall-scale-silent.txt。どの 2 件が残りかはその節に書いてある)
6. **RC4-1:** report の試験で、17 桁の手本に広い許容差 (0.0051) を使っているもの (experiments/w147/a/review-a-verified.md)。
   R で係数と sigma2 を 17 桁で出し、当てはめを固定して厳しい許容で照合する
7. **W1 の外部の読み手が要らないもの** (briefs/w147/completion-plan.ja.md の W1 と HANDOFF.md の W1 の行):
   - D0135 (omega の Heywood の場合): 判断が未決。直すか記録で閉じるかを推奨で決める
   - tobit の numericState、arima0 の scaledFit: 判断が未決。中身を見て決める
   - R018: wilcox の同順位の正確な区間を R-devel の直しに合わせる (イメージ rstats-rdevel-amd64:latest。NEWS の記述も見てよい)
   - rocTest の 2 曲線の dataUsage の読みやすさ

ほかに気づいた未解明の差は、着手せずに「残り」に書く。

**しないこと (ほかの塊でする):**
- D1551 (lmer の REML で残差の df 1) の警告、nsdiffs の ocsb の警告、TSDoc の重複、道具の直し (A0、Claude)
- 新しい機能 (B1〜B8)
- D1046・D0909・lmer の df2・mcr の TS の同順位・D0942 (外部の読み手が要る。C で ChatGPT に頼む)
