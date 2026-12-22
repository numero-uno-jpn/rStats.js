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

## 2026-12-22 — 試しの実行と仕分け (関数ごとに分けて R、一時の場所の try1〜3)

- 実験の作りの直し: fz_alone の空の選択肢 (startsWith(NULL))、ranova の当て直しが REML を局所変数から読めない (GREML)、
  glmer の etastart (リンクが平均を受けないとき)、lme4 が標準出力に書く "(5!=1)" (glmer の nAGQ 0 など。capture.output)。
  largeN の記録が大きい (34 件で 19 MB): fitted・residuals は先頭 20 行だけ、predict は newdata を必ず、数は 1/4 の倍数。
- 見つかった rStats.js の誤り (直した。changelog-lines.md の Fixed):
  1. lsMeans: emmeans の入れ子の検出で、空のセルのある A * B で lmerTest の NA (推定できない) のところに値を出していた。
     pairwise で推定できない差があると TypeError ("s.data.t.ratio is not iterable": emmeans が z.ratio の名前にする)。
     → emmeans(nesting: null) と列の名前の両方を読む。
  2. lmer: θ によらない基準 (REML で n − p = 1、Z の列が X の列の中) で θ = 1e8 の丸めが見つけた点より低く出て
     "criterion decreases without bound" のエラーになっていた (1.34.0 からの検査)。→ θ 1e4 でも見つけた点より低いことを
     条件に (限りなく下がる基準・極限に下がる基準 (D1108 の型) はどちらも 1e4 で既に低い)。1e8 で分解できないときは 1e6。
  3. lmerTest の Kenward-Roger の Sum Sq・Mean Sq: B3 は F σ² (尺度づけ後) としたが、lmerTest は尺度づけ前の Wald の F × σ²
     (02-kr-mean-sq.mts: 2 自由度の項で R の Sum Sq = rStats.js の値 / λ、λ 0.9963・0.9961・0.9242 で 1e-9 まで。直す前の
     rStats.js の値は 0.62531・1.70428・0.13190、R は 0.62763・1.71102・0.14272)。B3 の 03 の例は λ 0.99999 で見分けられなかった。
  4. lmerStep: 固定効果の表に keep の項と別名の項 (検定のない NaN) を出していなかった (lmerTest は Eliminated 0 で出す)。
     別名の項が最初にあると NaN の p で除去が止まっていた (R の which.max は NA を飛ばす)。
  5. glmer の subset が mustart・etastart を絞っていなかった ("variable lengths differ (found for '(mustart)')")。
  6. glmer: 与えた start (固定効果 -6.5e5 など) から最小化が終わらないとき、glmer の既定の出発点からやり直す (lme4 は
     そこから当てはめる。rStats.js の基準の方が低い)。
- R の実験: 03-nagq-weight0-typeII (nAGQ 0.5 は lme4 の "theta size mismatch"、1.5・2.5 は 1・2 として扱う → D1574。
  gaussian・log の glmer で重み 0 の行があると lme4 の基準は Inf で出発点のまま → D1575。lmerTest の Type II の x (x * A) は
  x の尺度で変わる → D1576)。04-predict-sefit-aliased (新しい水準の行の se.fit: 下の未解明 2)。
- 新しい差異: D1574 (r-fails)、D1575 (r-fails)、D1576 (r-bug)、D1577 (意図的: lmerStep の alpha は [0, 1] だけ。lmerTest は
  どんな数も受ける。B3 の試験 lmerStep148 が決めていた RangeError をそのまま)、D1578 (r-fails: se.fit と式の re.form で
  lme4 の predict が止まる)。D0988 の文に「境界の局所最小で警告なしに止まる」と検査の条件を足した。
- 未解明 (KNOWN に UNRESOLVED として):
  - UNRESOLVED-B3b-1 (実験 3 回、js/gfail・g1208・g1208b): 応答が中央値の 100 倍 (inverse.gaussian の sqrt・log) や事前重み
    1e8 (gaussian の sqrt・logit、Gamma の cloglog) の glmer で、rStats.js の PIRLS か最小化が終わらない (外れの行を除くか
    重みを 5 にすると当てはまる)。lme4 は値を返す (出発点のままや基準 -1.7e9 のものも)。
  - UNRESOLVED-B3b-2 (実験 3 回、04 と js/pred4): lme4 の新しい水準の行の se.fit は固定部分の標準誤差より小さい (釣り合った
    データで 0.4377 と 0.4657。既知の水準の行は 1e-9 まで一致)。6 行・別名の列・外れ値の例では lme4 が全行に同じ 35.612 を出す。
- 既知の差異の規則 (test/helpers/fuzzMixedW148.ts): D1099・D0542/D0555 (基準)・平らな基準・境界・D0556 (収束の警告は比べない:
  fuzzMixedNew と同じ)・D1567・D1571・D0988・D0548・D1095・D1551・D1093・D1094・D1092・D0565・D0558・D0559・D1536・D1102・
  D0618・ブートストラップの当て直し (fuzzMixedNew の replicates を写した)、ranova・step の当て直しの止まり方 (1e-3)、境界の
  項の LRT の p 値 (1 の近く)。

## 2026-12-22 — 全体の試験 1 回目 (Node 24、計算の直しの後、984aeeaf1 と TSDoc)

- 13821 件のうち失敗 11: 新しい試験 fuzz1351-mixed-w148* (fixture がまだない) と fuzzCoverage (todo の未記入)。ほかの計算の
  試験の失敗は 0 (lmer・glmer・mixedSubset・lmerStep・lmerTest の直しでの退行なし)。

## 2026-12-22 — 本番の実行と仕分けの仕上げ

- 全体の実行 (24 分、2658 件) → fuzz-array --check で全関数・全種の組がそろう。網羅の数 (一時の場所の tools/newitems.sh、
  --from-experiments) で新しい組の残り: lmer 4 (offset × weights × optionsCombined no: 2 つ与えれば optionsCombined)、
  lmerStep 8 (alphaFixed × reduceFixed × optionsCombined no: 同じ)、bootMer 24 (type × useU の数の水準: 配列が useU を
  true/false に絞っていた)、lmerPredict 4 (newoffset × reForm true/false)。
  → factors の forbidden に「2 つの選択肢は optionsCombined」を足し、bootMer の useU を全部の水準に、predict の reForm に
  false (R の NA) を足した (fn-map の re.form の値 NA → false)。lmerPredict の reForm true は型にない (false か文字列か null)
  ので error の水準 (edited)。predict と bootMer だけ R で流し直して出力に差し込んだ (配列の作りは決まっているので全体の
  実行と同じ。差し込みは一時の場所の full2.json)。
- 値の残り: check.conv.singular を文字列で与える形 (lmer・glmer の ignore・message・stop・warning) → 実験の最後に各 1 件
  (計 8 件) を足して流し、出力の後ろに足した。
- 網羅: B3 の関数の新しい組はすべて 0。B3 の前からの未網羅も大きく減った (lmer 304 → 35、glmer 5438 → 388、
  lmerPredict 419 → 42、bootMer 188 → 43 など)。options・values・functions の残りは 0、problems 0。
- 仕分けの続き (本番の出力で): lmerTest の ls_means が x = 1e8 + x で全部 NA → D1579 (r-fails)。random.only と se.fit で
  newdata なしのとき lme4 の se.fit が欠けた行も含む長さ → D1580 (r-bug)。nAGQ > 1 の glmer は D0557 (基準を比べない)。
  ブートストラップの当て直しが rStats.js で推定なし (D1108 の型)。応答や重みが極端な glmer の "not positive definite" も
  未解明 1 に。未解明 2 (新しい水準の se.fit) は predict の配列の作り直しで出なくなったので規則を外した (記録 04 は残す)。
- 既知の差異の規則は使われる関数だけに絞った (ON: 古い規則で使われないものが stale になるため)。4 つの部分の試験が
  FUZZ_FROM_EXPERIMENTS=1 で通る (lmer 3 秒、glmer 34 秒、post 5 秒、post-large 73 秒)。
- 道具の変更: scripts/fuzz-coverage.mjs に exempt.json の options の "combinations": true (その因子の組と三つ組も外す)。
  lme4 の最適化の control のキー 28 件 (lmer 14・glmer 14) に使った。ほかの分野の todo は変わらない (既存の項目は使わない)。

## 判断待ち

- (道具) exempt.json の options に "combinations": true (その因子の組と三つ組も外す) を足した (scripts/fuzz-coverage.mjs に
  12 行)。ほかの案: combos に (キー × ほかの因子) を 1 つずつ書く (lmer・glmer で約 1300 件、照合の時間も増える)、因子の水準を
  既定だけに edited で書き換える (見えにくい)。理由: 依頼の「exempt.json に理由つきで」のまま、組の除外も同じ項目に書ける。
  既存の項目は "combinations" を持たないので、ほかの分野の数は変わらない。
- (D1577) lmerStep の alpha が [0, 1] の外は RangeError のまま (B3 の決め)。ほかの案: lmerTest と同じくどんな数も受ける
  (2 はすべて残す、-1 はすべて除く)。理由: 有意水準の外の値は誤りの可能性が高く、同じ結果は reduceRandom/reduceFixed で
  書ける。
- (glmer) 与えた start から最小化が終わらないとき、既定の出発点からやり直す (黙って)。ほかの案: エラーのまま、警告つきで
  やり直す。理由: 推定値は出発点によらない (極小が 1 つなら) し、lme4 もその start から当てはめる。
- (lmer) 「限りなく下がる」のエラーの条件に θ 1e4 でも見つけた点より低いことを足した (1e8 で評価できなければ 1e6)。
  θ によらない基準 (D1551、Z が X の中) は当てはめになる (θ は出発点 1 のまま、n − p = 1 だけ D1551 の警告)。ほかの案:
  Z が X の中のときも警告を出す。理由: 新しい警告は今回足さない (依頼の範囲)。lme4 は "Hessian is numerically singular"。
- (lsMeans) emmeans の入れ子の検出を切った (lmerTest は全部の水準の組み合わせで、空のセルの平均は NA)。
- (KR の Sum Sq) lmerTest に合わせて尺度づけ前の Wald の F × σ² に直した (F・df・p は変わらない)。
- (factors/mixed.json) 人の修正を足した: forbidden (重みの軸と重みなし、1 行と数行・同順位・定数・位置・外れ値・1e4 行、
  newoffset と newdata なし、ddf と比較の refit・names、2 つの選択肢と optionsCombined no) と error の水準 (lmer の control の
  glmer のキー 4 つ、lmerPredict の reForm true)。B3 の前からの組も一部この forbidden で外れる (減るだけ)。
- (実験の出力) experiments/fuzz1351-mixed-w148.json は 30 MB (largeN 54 件で 23 MB)。predict・bootMer の流し直しと
  check.conv.singular の 8 件は、全体の出力に差し込んだ (fixture は oracle が全体を流して作る)。ほかの案: largeN の行を
  減らす (B3 の新しい水準ごとに n = 10000 が 1 件は要る)。

## 残り

- UNRESOLVED-B3b-1: 極端な応答 (中央値の 100 倍) や重み (1e8) の glmer で rStats.js の PIRLS か最小化が終わらない
  (inverse.gaussian の sqrt・log、gaussian の sqrt・logit、Gamma の cloglog・logit)。外れの行を除くと当てはまる。PIRLS の
  一歩の大きさか作業重みの尺度の扱いを調べる必要 (半日〜1 日の見込み)。
- UNRESOLVED-B3b-2 (今の配列には出ない): lme4 の新しい水準の行の se.fit が固定部分の標準誤差より小さい (04)。lme4 の
  定義が出力から分からない。外部の読み手 (ChatGPT) に聞く候補。
- D1576 (lmerTest の Type II の尺度) と D1580 (se.fit の長さ) は R の誤り: 報告の候補 (裏取りはまだ)。
- 気づいたこと: emmSummary は df に NaN があると列の名前を z.ratio・asymp.LCL にする (lsMeans で見つけた。R の emmeans の
  同じ場合は調べていない: B5 の候補)。

## 2026-12-22 — fixture・todo・全体の試験 (仕上げ)

- oracle (FUZZ1351_ONLY='^fuzz1351-mixed-'、約 2 時間): mixed.json 3.8 → 14.0 MB、mixed-large.json.gz 1.1 → 2.7 MB。
  fuzz-fixture-check: mixed の 5 実験すべて same (fuzz1351-mixed-w148 の 2790 件は差し込みの出力と同じ)。ほかの分野の DIFF
  (numerics・smoothing・timeseries など) は前からのもの (触っていない)。
- fuzz-coverage --write-todo: functions・options・values 0。pairs の関数 342・triples 87 (B3 の前と同じ関数の集まり)。
  B3 の関数の組は B3 の前の文の部分集合 (lmer 304 → 35、glmer 1252 → 89・三つ組 4186 → 299、lmerPredict 419 → 42、
  lmerSummary 174 → 38、lmerAnova 320 → 82、lmerContest 62 → 45、bootMer 188/186 → 43、glmerPredict は同じ 179・87、
  lmerStep・lsMeans・ranova は 0)。ほかの分野の項目は B3 の前と同じ。fuzzCoverage の試験は通る。
- 全体の試験 (Node 24、todo のコミット 36b33a5be): 13821 件、失敗 0。変えた分野の試験は Node 22 でも通る (72 件)。
- spec:validate の 22 件の不一致 (B3 の新しい選択肢と ranova・lsMeans・lmerStep の契約がない) は B3 からのもの (P9 で
  Claude が作る)。この塊で直したのは lmerAnova・lmerContest の Sum Sq・Mean Sq の説明だけ。
- api-ja-extract: 未訳 114・stale 50 (B3 の後は 114・47。mixed-models 88・31、estimated-marginal-means 1・1)。docs/ja/api は戻した。
