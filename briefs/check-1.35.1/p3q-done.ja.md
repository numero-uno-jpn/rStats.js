# p3q: 重い照合の試験を単独で 40 秒未満に (2026-12-05)

土台 081b6f82 (確認済み)。コミットなし。p3p (回帰) と p3r (clm・polr) の変更には触れていない。一時ファイル `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/p3q/`。R は流していない (配列・実験・fixture は不変)。

**所要時間** (Node 24、`FUZZ_FROM_EXPERIMENTS=1`、vitest で 1 本ずつ、壁時計の秒、p3p の R (VM が 2 コア) で load 4〜7)。前に 40 秒以上だった 23 本 → 後:

| 前 | 秒 | 後 (秒) |
|---|---|---|
| fuzz135-emmixed | 44.2 | 本体 19.6、-contrast-lm 18.3 |
| fuzz135-realdata | 44.5 | 本体 15.2、-ar-mle-a 17.2、-ar-mle-b 13.8 |
| misc-heavy-qmvnorm-3 / -5-default / -5-maxpts | 56.2 / 46.4 / 66.9 | -3-default 13.1、-3-maxpts 21.4、-5-default-a/b 17.5/17.2、-5-25000 14.3、-5-1e5-a/b 21.2/17.3 |
| misc-heavy-qmvt-3 / -5-default / -5-maxpts | 53.0 / 48.7 / 67.4 | 15.0、27.0、21.1/18.5、16.2、22.9/17.3 |
| misc-qmvnorm-1351011-1351012 / -1351013-1351014 / -1351015 | 61.9 / 65.9 / 42.8 | 種ごとに a・b: 13.4/17.2、10.3/13.9、7.3/24.0、4.4/15.7、7.7/29.3 |
| misc-qmvt-1351011〜15 | 71.6 / 56.1 / 61.6 / 47.3 / 48.9* | 種ごとに a・a0・b: 9.9/26.0/26.7、18.8/7.7/21.2、21.8/9.6/18.5、18.1/10.3/20.3、19.6/11.5/12.5 |
| mixed-new-glmer / -heavy | 59.8 / 65.8 | -glmer 29.8、-glmer-profile-1351002 26.1、-heavy 12.4、-heavy-agq 25.6 |
| tests-agree | 41.9 | 3.3 (分けていない) |
| tests-htestAmc-exact / -glht | 52.4 / 49.1 | -exact 14.7、-exact-conover 15.9、-glht 16.9、-glht-1351043-1351044 16.1 |
| regression-ordinal / -tobit | 62.1 / 64.7 | 未着手 (回帰は p3p の分野) |

(* qmvt-1351015 と misc 本体 (27.1 → 24.2) は mvt の変更の後に測った値が前の列。) 40 秒未満だったが変わったもの: misc-heavy-p 34.2 → 28.7、mixed-new 29.6 → 27.2。後の最長は 29.8 秒 (回帰の 2 本を除く)。前の全 93 本の一覧と記録は一時ファイルの before.tsv・after-*.tsv。

**縮め方**: (1) 計算の無駄を除いた (src、ビット不変、下)。(2) part を細かく: misc は 16 本 → 41 本 (qmvnorm は種 × 次元 a (one・default)/b (three・five)、qmvt はさらに a を配列の abseps 0 (a0) とそれ以外に、heavy は関数 × 次元 × maxpts × abseps の組)。mixed-new は 3 → 5 (glmer から種 1351002 の profile、heavy から R が止まる nAGQ > 1 の profile)。realdata・emmixed は 1 本の checkFuzz を helper (test/helpers/fuzzRealdata.ts・fuzzEmmixed.ts) と part に (realdata: ar の mle を data set で 2 つ、emmixed: contrast.lm)。htestAmc は exact を 2 つ (dunnettTest・kwManyOneConoverTest)、glht を種で 2 つ。全ケースがちょうど 1 回ずつ照合されることは各本体の checkFuzzParts で、stale の判定は全 part を全既知の違いを厳しくして流し、各既知の違いが owner の part に現れることで確かめた (misc の 3 件だけ owner を指定: NEW-misc-8 の qmvnorm → qmvnorm-1351012-b、qmvt → qmvt-1351011-b、qmvt の負の df → qmvt-1351011-b)。realdata は onceEach (jsNum の再計算を省く)。

**変えた src (すべてビット不変)**: 照合は旧 src と新 src の出力を全ケースで 16 進のビット列で比べて一致。
- `src/distributions/mvt.ts`: 格子の小数部を `v % 1` → `v - Math.floor(v)` (v ≥ 0 でどちらも正確。V8 の % は C の関数を呼び、qmvnorm の 5 次元で時間の 1/4)。heavy-qmvnorm-5-default で一致。
- `src/models/mixedMinimiser.ts`・`mixedConfint.ts`: MinimiserProblem に `pure` (evaluate が x だけの関数) を足し、localMinimum が同じ x (ビット単位) の評価を 1 回に。mixedConfint の profile だけ `pure: true` (coxme の warm start を持つ問題や lmer・glmer の当てはめは対象外)。glmer の profile は丸めで区別できない 2 点を往復して同じ点を評価し直しており (評価 102 万回のうち 58 万回が重複)、mixed-new の heavy・glmer・main の 3 part で一致。
- `src/htest/dunnett.ts`: 公開の `pnorm` (option の検査・object・vectorize) を `pnorm1` に (数を渡す pnorm と同じ関数)。htestAmc の exact・glht で一致、28 → 20 s。
- `src/htest/mcreg.ts`: PaBaLarge の分類を、組の数が nBins/32 未満なら数えずに並べる (同じ順序統計量。NaN の分類も数えた場合と同じ nBins に)。既定 nBins 1e6 で、15 点 105 組のために 8 MB の配列を resample ごとに作り累積していた。agree の全 844 ケースで一致、36 → 2 s。

**既存の試験**: 変えた関数を使う試験を grep で集めた 185 本 (mvt・emmeans・glht・Dunnett・many-to-one・mcreg・lmer・glmer・coxme・confint・guide・docExamples・demo と分けた試験、回帰を除く) を Node 24 で `--maxWorkers=3`: 184 本通過、落ちたのは unknownOptions の 1 本だけ (src/meta/netmeta.ts の生成済みの option の検査が古い: `node scripts/option-keys.mjs --dry-run` が netmeta.ts を書き換えると言う。netmeta.ts は 081b6f82 で変わり作業ツリーでは未変更なので、土台のコミットからの問題で私の変更とは無関係)。分けた・変えた試験 55 本と agree・htestAmc-swt を Node 22 (`npx node@22`): すべて通過。`npx tsc --noEmit` 通過。`node scripts/fuzz-coverage.mjs --no-write --from-experiments` は正常終了 (実験は不変なので網羅も不変)。

**変更したファイル**: src/distributions/mvt.ts、src/models/mixedMinimiser.ts、src/models/mixedConfint.ts、src/htest/dunnett.ts、src/htest/mcreg.ts、test/helpers/fuzzDistributionsMisc.ts、test/helpers/fuzzMixedNew.ts、test/helpers/fuzzRealdata.ts (新)、test/helpers/fuzzEmmixed.ts (新)、test/fuzz1351-tests-htestAmc.shared.ts、test/fuzz1351-distributions-misc.test.ts、test/fuzz1351-mixed-new{,-glmer,-heavy}.test.ts、test/fuzz135-realdata.test.ts、test/fuzz135-emmixed.test.ts、test/fuzz1351-tests-htestAmc{,-exact,-glht}.test.ts。新: test/fuzz1351-distributions-misc-{qmvnorm-<5 種>-{a,b}, qmvt-<5 種>-{a,a0,b}, heavy-{qmvnorm,qmvt}-{3-default,3-maxpts,5-default-a,5-default-b,5-25000,5-1e5-a,5-1e5-b}}.test.ts (39 本)、test/fuzz1351-mixed-new-{glmer-profile-1351002,heavy-agq}.test.ts、test/fuzz135-realdata-ar-mle-{a,b}.test.ts、test/fuzz135-emmixed-contrast-lm.test.ts、test/fuzz1351-tests-htestAmc-{exact-conover,glht-1351043-1351044}.test.ts。削除 (前の part): test/fuzz1351-distributions-misc-{heavy-qmvnorm-3, heavy-qmvnorm-5-default, heavy-qmvnorm-5-maxpts, heavy-qmvt-3, heavy-qmvt-5-default, heavy-qmvt-5-maxpts, qmvnorm-1351011-1351012, qmvnorm-1351013-1351014, qmvnorm-1351015, qmvt-1351011〜15}.test.ts (14 本)。この報告。

**残り**: (a) fuzz1351-regression-ordinal (62 s)・-tobit (65 s) は回帰 (p3p の分野) なので触れていない。(b) vitest は同じ試験を esbuild で 1 つにまとめて流すより 1.3〜2 倍遅い (glht: 31 s 対 17 s。モジュールをまたぐ関数の呼び出しが名前空間の property になるためと思われる)。重い part は負荷で 30 s 前後になりうる。(c) qmvt の 1 次元 (配列の dim default) で abseps 0 は 1 次元の t を maxpts まで準モンテカルロで積分する (pt で厳密にできるがビットが変わるので未着手)。(d) glmer の profile の最小化が 2 点を往復して反復の上限まで回る (memo で時間は半分に。止め方を直すとビットが変わる)。(e) fuzz1351-smoothing-fns は 31〜36 s で残した。(f) 上の unknownOptions (netmeta の option-keys の再生成) は所有者の作業。
