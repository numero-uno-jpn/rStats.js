# B3 混合モデル (lme4・lmerTest) の記録 (時系列)

依頼文: experiments/w148/request-agent-b3.ja.md (起動のときの補足つき)。ブランチ dev/w148-b3 (worktree w148a)、土台 4e5de2277。
新しい差異の ID は D1567 から。CHANGELOG の行は changelog-lines.md。

## 2026-12-22 — 始め: 何がもうあるか

- 土台のコミットは 4e5de2277 (依頼文どおり)。
- もうあるもの: lmer・glmer の `naAction` (1.43.0、omit・exclude・fail)。glmer の `weights`・`offset`・`start` (θ と固定効果)。
  `simulateLmer`・`confintLmer` (profile・Wald・boot)・`bootMerLmer` (parametric)・`kenwardRoger` (emmeans 用、1.23.0)。
  → D0617 の「na.action (欠測のある行は常に除く)」「simulate・confint・profile」と D0618 の「na.action」は古い記述。
- ないもの: lmer の weights・offset (offset() の項も RangeError)・subset・start・control、glmer の subset・control・mustart・etastart、
  lmerSummary などの ddf "Kenward-Roger" (lmerTest の)、ranova・ls_means・step、glmer の .sigma の profile、bootMer の semiparametric。

## 判断待ち

(下に順に足す)

## 残り

(下に順に足す)
