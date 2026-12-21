# p3i 照合の試験の時間 (途中で打ち切り、未完)

土台 e8a12f89 (確認済み)。コミットなし。p3h の変更には触れていない。

## 1. 所要時間 (Node 24、FUZZ_FROM_EXPERIMENTS=1、1 本ずつ、load 6〜8)
- 120 秒超え: distributions-misc 2936 s (p3e の値)、mixed-new 172 s。60 秒超え: emmixed 104 s、realdata 60 s。ほかの 57 本は 41 s 以下。
- 後: emmixed 47 s (通過)、mixed-new 126 s (通過、ほかの重い処理と同時に流した値)。misc は全体を流し直していない (1 種 1351011 の測定は 496 s → 197 s)。
- regression-gee は失敗 (p3h の作業中、未追跡)。

## 2. 原因
- misc: 時間の 9 割が qmvt・qmvnorm。(1) 最後の根探しの Illinois 法が毎回反対側の値を半分にしていて、端が交互に替わると収束が 1 次 (残差が半分ずつ) になり、点数いっぱい (abseps ≤ 0 なら 1 シフト 83333 点 × 12) の確率を約 22 回計算していた。(2) 試験の参照の確率 quantileProb が abseps 1e-8 で、ほぼ毎回点数いっぱい (1 ケース 2 回)。(3) probCall が値と誤差の推定のために確率を 2 回計算。(4) 重い組 (maxpts 既定・25000・1e5 × abseps <0・0・1e-6・既定、3・5 次元) は群 [abseps, maxpts] の 3 個の組の網羅で種ごとに必ず数行ずつ入る。
- emmixed・mixed-new: 既知の違いの判定が違ったケースの呼び出しをもう一度計算 (emmixed で 21 s)。mixed-new の残りは confint.glmer の profile (nAGQ 5、cbind) 2 件で約 35 s。どちらも R は「unused argument (seed = …)」でエラーの行 (配列の制約で避けるべき組) で、rStats.js は profile を全部計算する。

## 3. 縮め方 (した所)
- src/distributions/mvt.ts: (a) 被積分関数を整理 (正規の最初の変数の区間を 1 回だけ計算、最後の変数の分位点は決まる行がなければ計算しない)。**ビットは不変** (pmvnorm・pmvt の全 1558 件と軽い分位点 1077 件で旧版と完全一致を確認)。(b) 最後の根探しを本来の Illinois 法に (同じ端が 2 回続けて残ったときだけ半分に)。重いケースで 3〜4.5 倍速い。**ビットが変わる**: 分位点が相対 2e-11 程度 (根の許容 1e-10 の内側、例 23362.627915018 → 23362.627915411)。粗い段階は変えていないので点数 n は同じ。
- test/helpers/fuzz.ts: `onceEach` (ケースごとに 1 回だけ計算して結果か例外を再利用) を追加。emmixed と mixed-new の CALLS に適用。
- misc の probCall: 1 ケース 1 回の計算に (WeakMap)。
- 上限を既定に戻した: emmeans-new (19 s)、plot-emmip (3 s)、emmixed (47 s)。misc (60 分) と mixed-new (30 分) は**まだ戻していない**。

## 4. 網羅の数
配列・R の実験・fixture は変えていない (網羅の数は前と同じ)。fuzz-coverage の --no-write の結果は前のものだけ (tmp の cov-before.txt)。

## 5. 未完・残り
- misc は 5 種で約 1000 s の見込みで 120 s に届かない。quantileProb の abseps を 1e-6 にする案を検討中だった (許容の式は同じ、参照の誤差 ≤ 2e-6 は最小の許容 1e-3 の 1/500。判定が変わらないかを確かめる実験 ref-<種>.json を流していた、結果未確認。採否は所有者の判断)。それでも重い組 (maxpts 既定 × abseps ≤ 0 など) が種ごとに入るので、(b) 配列から外して配列の外の少数のケース (別の試験) に移すか、(c) 種ごとに分けるかが必要。どちらも R の流し直しや分け方の決定が要る。
- mixed-new は R がエラーにする seed × profile の行を配列の制約で避けるのが (b) の候補 (mixed の factors と配列の変更、R の流し直し)。
- 変えた関数を使う既存の試験 (tmp の mvt-tests.txt、47 本) と Node 22 は**まだ流していない**。misc 本体も Illinois の変更後に全体で流していない。
- 事故: `node scripts/fuzz-coverage.mjs --help` が引数を無視して briefs/check-1.35.1/coverage.json を書いた。直前まで変更なしだったので `git show HEAD:` の内容で戻した (git status で変更なしを確認)。

## 6. 変更したファイル
src/distributions/mvt.ts、test/helpers/fuzz.ts、test/fuzz1351-distributions-misc.test.ts、test/fuzz135-emmixed.test.ts、test/fuzz1351-mixed-new.test.ts、test/fuzz1351-emmeans-new.test.ts、test/fuzz1351-plot-emmip.test.ts、この報告。oracle/fuzz1351.R に関係することはなし (実験・配列は不変)。一時ファイルは /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/p3i/。

## 続き (p3j、2026-12-05)

土台 e8a12f89 (確認済み、作業中に他の担当のコミットで HEAD が 8e38d33d・35c18e42 に進んだ。どちらも私のファイルを含まない)。コミットなし。p3h・p3k・p3l の変更には触れていない。記録 `experiments/check1351-p3j-log.md`、一時ファイル `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/p3j/`。

**所要時間** (Node 24、FUZZ_FROM_EXPERIMENTS=1、1 本ずつ、既定の上限 120 s、load 3〜5、前は p3i の load 6〜8): misc 2936 s (1 本) → 16 本に分けて最長 74 s (合計 809 s)。mixed-new 172 s → 3 本 23・55・63 s。emmixed 104 → 39 s、realdata 60 → 45 s。fuzz135・fuzz1351 の全 79 本が通過、120 s 以上 0 本、60 s 以上 6 本 (misc の分割 5 本と mixed-new-heavy)。

**縮め方**: (1) misc の参照確率を abseps 1e-6 に (前の担当の 5 種の結果で 1e-8 と判定が 1548 件すべて同じ、境目に最も近いケースで 4.3e-5 の余裕)。R が止まるケースは参照を abseps 1 で (throw の有無だけが比べられ、引数の検査は積分の前)。(2) misc の重い組: 配列で abseps {既定, <0, 0} × maxpts 既定 × 3・5 次元を禁止 (spec の forbidden)、配列の中の値は軽く (abseps 1e-3・1e-4、maxpts 1・100)、配列の外に abseps {既定, −1, 0, 1e-6} × maxpts {既定, 25000, 1e5} × 3・5 次元を 1 回ずつ (各関数 24 件、R の上限 300 s)。(3) mixed-new: seed × (既定・profile) を factors/mixed.json の forbidden に (R が止まる)、配列の外 2 件でエラーを照合。(4) それでも 120 s を超えるので試験を part に分割 (owner の承認済み): `checkFuzz` に part (ケースの選別)、`checkFuzzPart`・`checkFuzzParts` (全ケースがちょうど 1 つの part に入ること、各既知の違いの stale はその owner の part 1 つだけで判定) を test/helpers/fuzz.ts に。misc は arrays・qmvnorm 3 本 (種 2+2+1)・qmvt 5 本 (種ごと)・heavy 7 本 (関数・次元・maxpts)、mixed-new は main・glmer・heavy (配列の外と、R が止まる nAGQ > 1 の glmer の profile: case 460 が単独 50 s)。owner は全 part を全既知の違いを厳しくして流した結果で決めた (例外は NEW-mixed-2 → heavy)。上限は既定に戻した (misc・mixed-new とも第 3 引数なし)。

**網羅の数** (`--no-write --from-experiments` 相当で関数ごとに数えた): misc の 10 関数は前と同じ (pmvnorm・pmvt pairs 69/69 triples 140/140、qmvnorm・qmvt 125/125・256/256、ほか不変)。配列の必須の組は種ごとに 6 個減り (pmvnorm 976 → 970 など、禁止した 3 個の組) それは配列の外で 1 回ずつ。mixed の confint は R が止まる組を除外にしたので母数が減る: confintLmer pairs 1074/1512 → 1079/1504、triples 625/780 → 594/748 (未照合 438 → 425、155 → 154)、confintGlmer pairs 1078/1512 → 1063/1504 (未照合 434 → 441: 配列の外の要因の組が偶然で変わった)、triples 未照合 156 → 157。todo.json のこの 2 関数の hash が変わるので fuzzCoverage は所有者の `--write-todo` 待ち。

**変えた src とビット**: `src/distributions/mvt.ts` (前の担当: 被積分関数の整理はビット不変、Illinois 法で分位点が相対 2e-11 程度変わる)。`src/models/mixedConfint.ts` (誤りの修正 3 つ): ① 推定で 0 の標準偏差を profile の中で 0 に固定していた → 0.03〜3 倍の尺度で試し、低ければ解放 (case 154 で rStats.js の端は ζ −1.654・±1.839、尤度そのもので確認)。② sigma の下限が 0 に達すると theta 0/0 で例外 → 0 は逸脱度 ∞ として bracket。③ REML の profile 用の ML 再当てはめが θ 0 の局所解に止まっていた (case 197: 46.64 対 74.5 付近の 36.79) → REML の θ̂ からも最小化し低い方。`src/models/lmer.ts` は内部の `extraStart` を足しただけで通常の lmer はビット不変。ビットが変わるのは、ML 推定で標準偏差 0 の当てはめ (と ML の局所解) の profile の区間だけ。

**既知の違いの追加・変更** (既存の試験の期待値は変えていない): mixed-new に PROFILE_GRID (D0672、level 0.5: 142・240・266、細かい格子で R が rStats.js に寄る)、NEW-mixed-11 (r-inaccurate、標準偏差 0 の profile: 311・393・410・467・563・592、R の端は根でない)、NEW-mixed-12 (D0988 の類、case 174 の bootstrap)、D0555 (case 434 の Wald、有限差分のヘッシアン)、UNBOUNDED を confint.lmer にも (172・329)。NEW-mixed-8・-9 は行が配列から消え配列の外にもないので削除。misc に NEW-misc-10 (r-inaccurate、2 次元の t の遠い裾で df 89651: R 3.54e-14、正規の極限 1.915e-14) と NEW-misc-11 (rStats.js の限界、maxpts < 1000 の遠い裾で誤差の推定が小さすぎる)。根拠は experiments/check1351-p3j-mixedprobe1〜5.{R,txt} (probe 1 は case 197 で 1 時間を超え止めた、残りは probe 5)。

**既存の試験**: mvt を使う 46 本は Node 24・22 とも通過 (mixed の修正の前)。修正の後、回帰の一覧 88 本 (mvt の 46 本 + mixed を使う試験 (mixedConfint・mixedProfileAgq・mixed135Edge・mixedBoot・emmeans・guide・docExamples・demo など) + misc・mixed-new の全 part、`--maxWorkers=3`): Node 24 は 88 本すべて通過 (2669 件)。Node 22 は 87 本通過、mixed-new-glmer だけが 3 並列と他の担当の負荷 (load 7〜8) で 120 s を超えた (単独では Node 22 で 50 s で通過)。fuzzCoverage は fixture を読むのでこの変更はまだ反映されない (今落ちている 7 件は qcc の groups と p3h の gee・tobit の分)。

**変更したファイル**: src/models/mixedConfint.ts、src/models/lmer.ts、test/helpers/fuzz.ts、test/helpers/fuzzDistributionsMisc.ts (新)、test/helpers/fuzzMixedNew.ts (新)、test/fuzz1351-distributions-misc.test.ts と -misc-{qmvnorm-1351011-1351012, qmvnorm-1351013-1351014, qmvnorm-1351015, qmvt-1351011〜15, heavy-p, heavy-qmvnorm-3, heavy-qmvnorm-5-default, heavy-qmvnorm-5-maxpts, heavy-qmvt-3, heavy-qmvt-5-default, heavy-qmvt-5-maxpts}.test.ts (新 15)、test/fuzz1351-mixed-new.test.ts と -mixed-new-{glmer,heavy}.test.ts (新 2)、experiments/fuzz1351-distributions-misc.{R,json}・oracle/_fuzz1351-distributions-misc.R、experiments/fuzz1351-mixed-new.{R,json}・oracle/_fuzz1351-mixed-new.R、briefs/check-1.35.1/arrays/fuzz1351-distributions-misc.json、briefs/check-1.35.1/factors/mixed.json、experiments/check1351-p3j-{log.md, mixedprobe1〜5.R, mixedprobe1〜5.txt} (新)、この報告。(前の担当の分: src/distributions/mvt.ts、test/fuzz135-emmixed・fuzz1351-emmeans-new・fuzz1351-plot-emmip.test.ts。)

**残り**: (a) misc の実験の JSON は、全体の R の実行の配列のケースに、重いケースだけを上限 300 s で流し直した分を継いだもの (同じ順・同じ R、85 件は一致) なので、fixture を作るとき oracle で全体が流れ直る (重いケースで最長 +40 分程度)。(b) todo.json の confintLmer・confintGlmer の hash と coverage.json は所有者の `--write-todo` で。(c) 差異 DB の案: NEW-misc-10・-11、NEW-mixed-11・-12 と、mixed の profile の修正 2 つ (標準偏差 0 の解放、ML の局所解) は CHANGELOG の候補。(d) lmer の ML 当てはめ自体が θ 0 の局所解に止まる (case 197、lme4 も同じ): profile では直したが lmer(REML: false) 自体は未対応。(e) NEW-misc-11 は rStats.js の 2 次元 t を厳密な方法にすれば消える (未着手)。(f) case 592 は lme4 の offset の再当てはめが失敗し R で未確認。(g) 1 本 120 s の余裕: 単独では最長 74 s だが、全体の試験を多数の並列と重い負荷で流すと 50〜75 s の part が 120 s を超えうる (上の Node 22 の 1 件)。
