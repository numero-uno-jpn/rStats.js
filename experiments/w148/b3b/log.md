# B3b 混合の新しい選択肢の網羅の配列 (fuzz1351) の記録 (時系列)

依頼文: experiments/w148/request-agent-b3b.ja.md (起動のときの補足つき)。ブランチ dev/w148-b3b (worktree w148a)、土台 b512e3a15。
新しい差異の ID は D1574 から。CHANGELOG の行は changelog-lines.md。一時ファイルは ~/.claude/jobs/e76da9c2/tmp/b3b/。

## 2026-12-22 — 始め: 目標の数え方

- 土台のコミットは b512e3a15 (依頼文どおり)。
- todo.json の B3 の分 (土台): functions 3・options 83・values 97。pairs と triples は B3 の前 (4e5de2277) と比べて
  bootMerGlmer・bootMerLmer・glmer・glmerPredict・lmer・lmerAnova・lmerContest・lmerPredict・lmerSummary が変わり、
  lmerStep・lsMeans・ranova が新しい。
- 数え方: todo.json の pairs・triples は (数, ハッシュ) で、ハッシュは因子の番号で書いた組の一覧のもの。B3 で lmer などに因子が
  挟まったので、B3 の前と同じ組が残っても番号が変わりハッシュは戻らない (glmerPredict は組が同じでも因子の順が変わってハッシュが
  違う)。そこで「B3 の前からある項目だけ」は、`fuzz-coverage.mjs --list <fn>` の文 (因子=水準 × ...、各組の中を並べ替えて比べる)
  で、今の未網羅が B3 の前 (4e5de2277 の briefs・scripts・src を一時の場所に出して同じ fixture で数えた) の部分集合であること
  と読む。道具は一時の場所の tools/cmp.py・cat.py。
- 土台で B3 の前に無かった組 (新しい組): lmer 11091 (うち @single 120・@largeN 120、三つ組 1297)、glmer 21231 (三つ組 9274:
  family × link × 新しい因子、family × nAGQ × 新しい因子)、lmerPredict 53、lmerSummary 22、lmerAnova 82、lmerContest 81、
  bootMerLmer 85、bootMerGlmer 85、ranova 286、lsMeans 639、lmerStep 822 + 三つ組 510。B3 の前の未網羅もかなりある
  (lmer 304、glmer 5438 など: @single・@largeN・lmer そのものの軸など)。

## 2026-12-22 — 実験 01 (設計の前に確かめること)

- 01-probes.R/.txt: (1) lmerTest の anova(f0, f1, ddf = ...) は ddf を黙って無視する (表は同じ)。(2) step の alpha.fixed・
  alpha.random は [0, 1] の外も受ける (2 は何も除かない、-1 はすべて除く)。rStats.js の lmerStep は RangeError (B3 の試験
  lmerStep148 がそう決めている)。(3) offset を配列で与えた lmer の predict(newdata) は offset 0 (列の名前で与えたときも 0:
  D0565 のとおり)。(4) lmerControl(tolPwrss・compDev・check.response.not.const) は "unused argument" のエラー (glmer の
  キー)。(5) check.conv.singular = list(action, tol) は受ける。(6) 1 行の lmer は "grouping factors must have > 1 sampled
  level" (checks を外すと "objective in x0 returns NA")。(7) n = 10000 (50 群) の Kenward-Roger は R で 47 秒、
  rStats.js で 14 秒 (一時の場所の js/kr-large.mts)。メモリ 1200m で足りる → largeN の KR は除外せず照合する。

## 2026-12-22 — 配列の設計

- 仕様 briefs/check-1.35.1/arrays/fuzz1351-mixed-w148.json: 11 関数 (lmer.w148・glmer.w148・summary/anova/contest/predict
  .lmer.w148・bootMer.lmer/glmer.w148・ranova・ls_means・step.w148)。行数 (種ごと): lmer 約 83 (+ エラーの水準 11)、glmer 約 421
  (family × link × 新しい因子と family × nAGQ × 新しい因子の三つ組)、step 75 (alphaFixed × reduceFixed × ほかの三つ組)、
  ほかは 8〜28。
- 配列の後: fz_alone (各水準を単独で、optionsCombined no の組)、fz_oneway (実験の中の関数): 1 行のデータ (single) と
  n = 10000 (largeN) で、B3 の新しい因子の各水準を 1 回ずつ (lmer は weights × offset を全部、step は alphaFixed ×
  reduceFixed を全部: group の三つ組 (offset, weights, @largeN) などのため)。新しい関数 (ranova・ls_means・step) は軸も
  yes と no を交互に。largeN の数は 1/16 の倍数 (R の 17 桁の文字列が短くなる)。
- factors/mixed.json の人の修正 (理由つき):
  - lmer の control.tolPwrss・compDev・nAGQ0initStep・check.response.not.const: 既定以外の水準を error (R の lmerControl に
    ないキー、rStats.js も RangeError)。
  - forbidden: lmer・glmer の weights 既定 × 重みの軸 (重みがなければ重みの軸はない。causal と同じ文)、@single ×
    @weightsExtreme (1 行に重みの比はない)。ranova・lsMeans・lmerStep の @single × smallN・largeN・ties・constant・offset・
    outlier と smallN × largeN (1 行・数行では成り立たない)。lmerPredict の newoffset given × newdata 既定 (newdata がないと
    エラー、R に newoffset はない)。lmerAnova の ddf (KR・Satterthwaite) × refit・names (ddf は 1 つの当てはめの表のもの:
    比較では lme4 が無視し rStats.js は受けない。01 の (1))。
- lmerPredict の newoffset (rStats.js 独自): R の値は predict (新しい行の offset は 0) に newoffset を足したもの
  (lmer のリンクは恒等、random.only では足さない)。exempt にせずこの形で照合する。
- glmer の fz_alone は family 既定 (gaussian・恒等) なので rStats.js はエラー (D0559)。optionsCombined no の組のための行で、
  照合は D0559 だけ。fz_oneway の glmer は family binomial を土台にした。
