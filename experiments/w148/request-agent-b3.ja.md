# エージェントへの依頼文: B3 混合 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: B3 混合モデル (lme4・lmerTest)

- ブランチ: `dev/w148-b3` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b3/log.md、CHANGELOG の行は experiments/w148/b3/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b3/`
- 新しい差異の ID: 起動のときに書く
- 範囲の決定: briefs/w147/completion-triage.ja.md (1.47.0 の見直しの表、ユーザーが推奨どおりに承認) の D0617・D0618 の行と、
  briefs/w147/completion-plan.ja.md の W8。差異の項目の本文は `node scripts/differences.mjs show <ID>`
- 既存のコード: src/models/lmer.ts・lmerTest.ts・lmerAnova.ts・lmerHypotheses.ts・glmer*.ts・mixed*.ts (mixedBoot・mixedConfint・
  mixedSimulate など)。まず、何がもうあるかを確かめる (項目の一部は前の版で入っている可能性がある。あれば差異の項目を直すだけ)

**項目 (使い手に効く順):**

1. **lmer の weights と offset** (D0617)。lme4 の意味どおり (weights は残差の分散の逆数の重み、offset は線形予測子に足す)。
   REML と ML、lmerTest の Satterthwaite と Kenward-Roger、emmeans、予測、要約、anova までつながるか
2. **lmer と glmer の subset・na.action** (D0617・D0618)。na.action は rStats.js の naAction (1.43.0、na.omit・na.exclude・na.fail) の規則に合わせる。
   今は「欠測のある行は常に落とす」
3. **lmer の start と control、glmer の control・mustart・etastart** (D0617・D0618)。control は lme4 の lmerControl・glmerControl のうち、
   結果を変えるもの (最適化の手法を選ぶものは rStats.js の最小化の手法と対応が取れる範囲で。取れないものはエラーと TSDoc で明記)
4. **lmerTest の ranova・ls_means・step** (D0617)。ranova は変量効果の尤度比検定、ls_means は lmerTest の最小二乗平均 (emmeans の結果と
   どう違うかも)、step は後ろ向きの削除 (変量効果 → 固定効果)
5. **lmer の simulate・confint・profile** (D0617)。glmer にある simulateGlmer・confintGlmer・bootMerGlmer に合わせた形で。既にあれば記録を直す
6. **glmer の分散の profile** (D0618・D0674、W8 の「glmer の .sigma の profile」): Gamma・逆ガウス・gaussian の当てはめの dispersion の profile。
   **先に基準を決める**: lme4 の profile が .sigma に使う尺度と、profile の偏差の定義を R の出力から確かめ、ログに書いてから実装する
7. **bootMer の semiparametric** (W8)。lme4 の bootMer の type "semiparametric" (残差の再標本化と use.u)。R の乱数と同じ再標本を作れるかを確かめる
   (同じにできなければ、種を固定した分布の性質で照合して差異に記録)
8. **見つかったもの** (experiments/w148/found.md の B3 の項): 同じ 4 行を ML (REML: false) で当てはめると lmer が "the minimisation of the
   criterion over theta did not converge" で止まる。lme4 の結果と比べ、直すか記録する

D1000 (変量効果でほぼ当たる応答) は 1.35.1 から収束しているので、ここではしない (差異の DB の分類と置き場所が古ければ直すだけ)。

**しないこと:** lme4 2.0 の共分散の構造 (diag・cs・ar1)、glmer の quasi 族 (lme4 にもない)、nlmer。
