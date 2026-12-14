# 1.44.4 の記録: レビューの残り・保留の件・null を落とす組

計画 ~/.claude/plans/quiet-weaving-meadow.md (ユーザーの承認 2026-12-14)。作業ブランチ dev/review-1.44.4 (main 0eb28f34 から、手元だけ)。

## 1. 保留 9 件の決着 (2026-12-14、セッション 80)

1.44.3 の GLM のレビューで「R の出力で判断できない」として残した 9 件 (experiments/review1443-glm-triage.md)。
決着に要る入力を設計し、R 4.6.2 (stats・ca・e1071) と rStats.js で同じ呼び出しを並べた:
experiments/hold1444/probe1.R・probe2.R・probe3.R (出力 .out、検査器 r-experiment-check を通過)、
compare1.mjs・compare2.mjs (出力 .out)。試験 test/review1444.test.ts (修正前のコードで 5 件が落ちるのを確認)。

| 件 | 結果 | 扱い |
|---|---|---|
| optim H1 constrOptim | R は value = f(par)、barrier.value は最後の内側の最小化の slack (始めの slack) で測る。rStats.js は終わりの slack で測り、value も f(par) でなかった (外側 1 回で 0.85102 対 0.85010) | **直した** (sLast) |
| multivariate H3 caSummary | R の summary(ca(tab4)) は全次元の慣性に対する割合 (qlt 832 など)。summary(ca(tab4, nd = 2)) は R がエラー。rStats.js は nd が階数より小さいと保持した軸だけで割り qlt・cor が 1000 | **直した** (能動の点は重心からの距離の 2 乗で割る。補助の点は R どおり座標の和: ca_smoke_supcol の照合で確かめた) |
| optim G2 nlminb | R は par 3、"false convergence (8)"、警告 "NA/NaN function evaluation" 15 回。rStats.js は par 1、"X-convergence (3)"、convergence 0、警告なし | **直した** (途中に有限でない値があれば警告、線探索が異常に終われば false convergence (8)・convergence 1)。par の違いは方法の違い (PORT でない) で残る |
| multivariate G2 naiveBayesPredict | R も x1 だけで予測し値は同じ (1.522998e-08)、ただし型の不一致の警告を出す。rStats.js は警告なし | **直した** (R と同じ文の警告) |
| linalg H2 applyQ | GLM の行列そのもの (1 + 1e-8) で R の qr.X も同じだけずれる (8.047e-9)。qty・qy・Q も 17 桁で一致 | 直さない (R と同じ) |
| multivariate G5 mjca Burt | R の inertia.e は 2 変数で 0.5 0.5、3 変数で 0.643 0.286 0.071、rStats.js も同じ | 直さない (R と同じ) |
| multivariate-deep H1 mjca 補助カテゴリ | R も補助カテゴリでは colpcoord/colcoord が sv でなく sv^2 (0.5) | 直さない (R と同じ。同じ固有値の軸の順は不定) |
| distributions1 G3 pbeta | R は q < 0 で点質量 (pbeta(-1, 0, 2) = 1)。rStats.js は 0 | 直さない (既に D0359 に記録済み) |
| smoothing G4 tukeySmooth | 下の節 | **直した** (ユーザーの決定 2026-12-14: 正しい Tukey の規則。D1219 を書き直し) |

### smoothing G4: kind "3" の n = 3 (R の左端)
R の smooth(x, "3") の n = 3 の 14 例 (probe1・probe2) は、すべて次の規則で説明できる: 右端は Tukey の規則どおり
(更新後の y[0] を使う)、左端は y[0] = med3(x[0], y[1], 3 y[1] - 2·0) (y[2] を 0 として読む)。例: (5,1,1) → 3 1 1、
(105,101,101) → 105 101 101 (100 足すと結果が平行移動しない)、(1,2,3) → 2 2 2。kind "3R" は n = 3 でも Tukey の規則どおり。
1.30.0 の照合 (smooth130-tukey.json の n3: (4,1,3) → 4 3 3) は「n = 3 では規則を使わない」と読んだが、この 1 例はどちらの
規則でも同じ答えになる。今の rStats.js は 14 例中 7 例で R と違う (規則を使わない)。
1.35.1 の D1219 も同じ読み (R は端で 0 を読む) で、そのときは端を残す方を選んでいた。
ユーザーの決定 (2026-12-14): n = 3 でも Tukey の規則を当てる ("3R" と同じ計算、平行移動に従う)。smooth130tukey.test.ts の
n3|3 は決めた違い (3 3 3) に書き換え、D1219 の文を新しい挙動に。差異の DB に caSummary の D1471 (R が止まる) を足した。

## 2. 未レビューの部分 (GLM-5.3 Flash、2026-12-14)

1.44.3 では special1 (18 ファイル) の出力が上限 (131072 token) に達して 3 回失敗し、timeseries2 の深い型も失敗した。
入力の大きさは原因でない (timeseries1-deep は入力 14.7 万 token で通った)。考える過程が長すぎるので、範囲を小さく分けた
(briefs/debug/glm-parts.json の special1a・1b・1c、timeseries2a・2b)。special1b の最初の呼び出しで鍵の週の上限
(403 Key limit exceeded) → ユーザーが上限を上げた。

### special1a (Bessel・choose・erf・extra): 所見 3 件、本物 0
- G1 (besselJ/Y の大きな x の漸近展開の振幅が 2 倍): 偽の警報。nu = 0.5・1.5 の閉じた形と x = 95・200・500.5・1000 で相対誤差
  2.5e-16 以下。
- G2 (rCompatible: false の choose(n, Infinity) が NaN、GLM は「確認」): 偽の警報。TSDoc は「R が数学の値と違う端」として
  R の 0 を挙げ、rCompatible: false では k = Infinity を整数でない数として NaN にする設計。
- H1 (besselI・besselK の exponScaled: null が false 扱い): 偽の警報。1.44.3 の中心の検査でエラーになる
  ("option 'exponScaled' of besselI is null")。

## 3. null を落とす 77 組 (2026-12-14)

- 全 189 ファイルで `CONTRACT_ONLY=option-null node scripts/contract-run.mjs` を流し直した: 77 組 (44 関数、所見 330) と crash 1 件
  (rma.mv の dist = null、試験の namedMatrix が null を読んだ: 試験の側)。
- 仕分け: checkOptions と contract.ts に一時的な仕掛けを入れ (コミットしていない、元に戻した)、null にした呼び出しで
  ライブラリが受け取った値を記録した。ライブラリに null が届いたのは 5 組だけ。ほかの 72 組は undefined (約 50)、0 (KalmanLike
  の nit、test.emmGrid の null)、false (mqcc の predLimits、vcovCL の multi0)、NaN (predict.naiveBayes の eps・threshold)
  として届くか、まったく届かなかった (10 組: 試験が選択肢を別の名前・位置の引数・別の関数に組み替えていた)。
  null を許す一覧 (nullableOptions.ts) にない選択肢の null は checkOptions のエラーになるので、ライブラリの側は正しい。
- 届いた 5 組: wilcox.test・pairwise.wilcox.test の exact (R の NULL が既定値)、power.roc.test の power (解く量)、mad の
  center・constant (null は NaN、どちらの答えも NaN になる例: x に NA)。どれも正しい。
- **ライブラリの側の穴 (新しく見つけた)**: 届かなかった組を直接呼んで確かめるうちに、位置の引数の null は checkOptions を
  通らないと分かった。scripts/positional-null-sweep.mjs (TypeScript 5 の型検査器、入口から公開の関数の省略できる位置の引数で
  型が数・文字列・真偽のもの) で 17 個を洗い出し、null と省略を比べた (tmp の posnull-call.mts):
  - 既定値になった: cohenES の size、glmResiduals の type (どちらも optionalArgs)、seq の from。
  - おかしな答え: predictAr の nAhead (予測 0 個で標準誤差 1 個)、predictArima の nAhead (空)。
  - 中で TypeError: solve の b。
  - 修正: optionalArgs の位置の null をエラーに ("argument 'size' is null (R's NA); leave it out for its default"、
    optionalArgs を使う 28 ファイルすべてに効く)、seq の from・to、predictAr・predictArima の NA の nAhead、solve の null の b。
    ほかの 11 個は既にエラーか NaN (psigamma の deriv、qbirthday の prob は R の NA と同じく NaN)。
- 監査の性質 option-null を絞った (test/helpers/contract.ts): どこかの関数で null を許す選択肢だけを試し (ほかの null は
  checkOptions のエラーなので、同じ答えは試験の写し方が null を落とした印)、1 組ずつ確かめた組は理由つきで NULL_DECIDED に
  (上の 5 組と epi.sssupb・epi.sssupc の sidedTest、ほかの関数で null を許す名前の 15 組)。流し直して所見 0 (66 ファイル)。
- 範囲の外として残す: predict.naiveBayes の eps・threshold が NaN のとき黙って比べない (null でなく NaN の選択肢の扱い)。

### timeseries2 の浅い型 (1.44.3) の 12 件の判定の点検
12 件とも「確認されず」。根拠は出力そのもの: H2 (tsFilter の向き) は R の filter(1:10, c(1,2,3), sides = 2) が NA 10 16 … 52 NA で
rStats.js と同じ、H4 (tsdiag の標準化) は sigma2 で割っている、G8 (cpgram の帯) は帯の線の上、H1 は R も同じ値、G3・G7 は R の
nsdiffs と同じ答え。決め手を欠くのは G1 (選んだ次数が maxlag と同じで差が出ない入力)、G4 (tsdiag の fitdf: R の tsdiag は
図だけで p 値を返さない)、G6 (R の呼び出しが引数の誤りで失敗)。深い型 (timeseries2a) の結果と合わせて扱う。

### 深い型 (2026-12-14)
- special1a・1c: 所見 0。special1c の浅い型も所見 0。special1b (gamma・igam・beta・dd) は effort "low" でも出力の上限に
  達して失敗 → さらに special1b1 (gamma・incomplete gamma) と special1b2 (beta・dd) に分けた。
- timeseries2a: G1 (tsdiag の fitdf が ARIMA の次数でない、GLM は「確認」) は偽の警報。1.32.0 で R の図の数と照合済み
  (ts132-log.md 8: lh の arima(1,0,0) で fitdf 0 の p 値 0.3326 …、fitdf 1 なら lag 1 で 0)。H1 (structTS の既定の type) は
  GLM も取り下げ。
- timeseries2b:
  - G1 (supsmu の重みつきの経路に x の尺度の正規化がない): **本物**。R は重みの有無で同じ (probe4.R: 普通の x で 1.2 2.2 …、
    1e300 ではどちらも 2.5)。rStats.js は重みなしだけ x を移して割っており、単位の重みで答えが変わった (1 2 3 4 対 2.5)。
    supsmuGeneral にも同じ正規化を入れた (周期的な x は [0, 1] なのでそのまま)。
  - H1 (cpgram の点の数の規則): R と同じ規則 (1.32.0 で 21 の長さで照合) だが、R の規則は n ≡ 3 (mod 4) で Fourier 周波数を
    落とし n ≡ 0 (mod 4) で Nyquist を残す。**ユーザーの決定 (2026-12-14): 正しい規則** (n が偶数のとき Nyquist だけを除く)。
    D1472 (r-bug suspected)、ts132spectrum.test.ts と fuzz1351-timeseries-spec の既知の違い、手引き 10 章 (lh: crit 0.269 →
    0.275、距離 0.447 → 0.436、oracle/guide10.R も同じ規則に) と TSDoc・日本語の訳を直した。
- 試験: test/review1444.test.ts に supsmu・cpgram (修正前のコードで落ちる)。
- special1b1 (gamma・不完全ガンマ): 浅い型は所見 1 件 (H1: x < -181.6 で極のすぐ外の gamma が -0、GLM が取り下げ)。深い型は
  effort "medium" で 3 回、"low" で 3 回、どれも出力の上限で失敗。ここで打ち切った (この 5 ファイルは深い型が未実施)。
- special1b2 (beta・dd): 所見 2 件 (lbeta の負の引数・0 の引数、GLM が取り下げ)、深い型は所見 0。
- GLM の費用: 1 部分 約 0.05〜0.08 ドル、失敗した呼び出しも 1 回 約 0.05 ドル。

## 4. 公開の準備 (2026-12-14)
- 差分のレビュー (GLM、`--prompt diff`、main からの src の差分 12 ファイル 1 まとまり、報告 experiments/review1444-glm-diff1-diff.md):
  所見 3 件・GLM の確認 2 件、本物 0。G1 (tukeySmooth の n = 3 が R の 3 1 1 でない) はユーザーの決定で意図した違い。H1 (caSummary
  の距離が補助の点の後でずれる) は偽の警報: rowdist・coldist は補助の点を含む全行・全列の長さで、補助の行を先に置いても能動の行の
  qlt は補助の行のない表と同じ (842 989 997 846、試験に足した)。H2 (欠けた予測変数の警告が最初の 1 つだけ) は GLM も取り下げ
  (R の警告も 1 回だけ: probe1.out)。
  (scripts/glm-review.mjs は報告を review1443-glm-<part>.md に書くので、1.44.3 の diff1 を上書きした → 1.44.4 の名前に移し、
  1.44.3 のものは git から戻した)
- ビルド・大きさの表・差異の DB・デモの例・日本語の訳 (stale 0)・tsc・照合していない関数 0。
- Node 22 の全体の試験: 落ちた 10 件のうち 6 件は今回の変更 (cpgram の TSDoc が R の名前の決まった形でなくなった → 対応表・
  網羅の一覧・R の名前の試験、デモの cpgram の例) で、直した。残りは既知の precleanroomBits の 4 件。
