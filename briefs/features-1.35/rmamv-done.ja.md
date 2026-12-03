# 1.35.0 metafor の残り (rma.mv の R・空間・CAR・GEN・sparse): 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/metafor` (ブランチ dev/metafor-1.35、土台 `3453deba`)。
push・tag・Issue はしていない。差異 DB・CHANGELOG・README・ROADMAP は変えていない (下に案)。

範囲の 5 項目 (R → 空間 → CAR → GEN → sparse) をすべて実装・照合・点検・訳まで済ませた。残りは `dist = "gcd"`
(大圏距離。sp がイメージにない) と、下の「残ったもの」。

## 足したオプション・型

新しい関数はない (export の関数は増えていないので `NOT_IN_DEMO_YET` は変えていない)。新しい型 2 つを
`src/entries/tests.ts` から export した。

| どこ | 足したもの | R |
|---|---|---|
| `RmaMvOptions` | `R` (`~ 1 \| id` の項の名前 → `{ names, values }`) | `R` |
| `RmaMvOptions` | `Rscale` ("cor" 既定、"none"、"cor0"、"cov0"、0〜3、true/false) | `Rscale` |
| `RmaMvStruct` | `"CAR"`、`"SPEXP"`、`"SPGAU"`、`"SPLIN"`、`"SPRAT"`、`"SPSPH"`、`"GEN"` | `struct` |
| `RmaMvOptions` | `dist` ("euclidean" 既定、"maximum"、"manhattan"、名前付きの距離行列。空間の項すべてに共通) | `dist` (文書にない引数) |
| `RmaMvOptions` | `sparse` (受け付けて結果は同じ) | `sparse` |
| 型 | `RmaMvNamedMatrix` (`{ names, values }`)、`RmaMvDist` | 行列の dimnames |
| `RmaMvResult` | `g.names`・`h.names` は内側の変数 (座標、GEN の列) と外側、`g.levels` は CAR・空間・GEN で空 (R の NULL)、`g.nlevels` は時点・場所・GEN の異なる行の数 | 同じ |

挙動の変更 (既存): `~ 1 | id` の項・因子の内側/外側の変数の NA は R のエラー
("No NAs allowed in variables specified in/via the 'random' argument.")。1.35.0 より前は NA を 1 つの水準にしていた
(Choice 32)。`profileRmaMv` の当てはめ直しの初期値は成分の範囲の内側 (CS の下限 −1/(J − 1) も)。

実装の要点 (`src/meta/rmaMv.ts`):
- CAR・空間・GEN も「内側の水準」の J × J の共分散にした (CAR: 時点、空間: 場所 (座標か距離行列の名前)、GEN: 内側の式の
  モデル行列の異なる行)。1.27.0 の「外側の水準が同じ組」とブロック分解はそのまま使える。`R` の項は全部の組に
  sigma² R を足し、相関が 0 でない水準どうしのブロックをつなぐ。
- 内部の尺度: 距離は 2 の冪で割る (range も同じ尺度)、GEN の列も 2 の冪で割る (分散は 2 乗で)。CAR の時点は割らない
  (rho^d の意味が変わる)。成分ごとに `unit` (内部の値 × unit = データの尺度) を持たせた。
- 空間の range は複数の初期値 (正の距離の 0.1〜0.9 分位、最小の半分、最大の 2 倍) から当てはめて最良を残す
  (`control.rhoInit` を与えればそれだけ)。尤度が range について平らな所で Fisher scoring の歩みが NaN になる
  (情報 0 の逆 × 0) のを、次の ridge に回すようにした。
- GEN の内側の式は moderators と同じ式の処理 (`buildDesign`) で作る (因子のダミー、`0 +`、`- 1`)。

`src/meta/rmaMvProfile.ts`: profile の既定の範囲 (CAR の rho: max(0, est − 0.5)〜min(0.99999, est + 0.5)、空間の
range: est/2〜2 est)、confint の範囲を成分の境界から (CAR [0, 1]、range [0, Inf))。内部用に `rmaMvBounds` を足した。
`src/meta/rmaRobust.ts`: predictRmaMv の文書 (GEN の予測区間は NaN。R も返さない。コードはもともと NaN になる)。

## Choices と決め方

すべて **推奨どおりに決めた (ユーザーの確認待ち)**。本文は oracle/meta127-behaviour.md の「Choices of 1.35.0
(rma.mv)」(25〜34)。Choice 24 の「未提供」の文は書き直した。

- 25 空間の range は複数の初期値から当てはめる (R は 1 回で、dat.maire2019 では低い局所最大 −202.63 で止まる。
  rho.init = 10 なら R も −198.17。R のヘルプ自身が初期値の調整を書いている)。300 点で 7.6 s。
- 26 `R`・`dist` の行列の名前は 1 組 (`{ names, values }`)。R は行名だけ・列名だけでも受け、行名と列名の並びが違うと
  別の値を返す (文書にない)。
- 27 `sparse` は受け付けて何も変えない (R の sparse の当てはめは nlminb の許容内で違い、空間では Matrix パッケージの
  警告 "Setting class(x) to multiple strings ..." が出る。真似ない)。
- 28 空間の range を 0 に固定すると極限 (相関すべて 0)。R は d/0 ですべて NaN。負は R のエラー文。
- 29 `R` つきの 1 水準の `~ 1 | id`: R の 1 水準の警告で sigma² を 0 に固定して当てはめる (R は警告の後
  "'V' is not a square numeric matrix" で止まる)。
- 30 空間の range の confint は根か境界 (0、Inf)。R の区間は探索の端 est/10 と 10 est で終わる (例で R (0.109, 10.9)、
  rStats.js (0, 1712)。R の端では profile がまだ切断値の上)。
- 31 GEN の 1 列で AIC・BIC・AICc は推定した数を数える。R は 1 つ多く数える (p = 2・tau² 固定で 3)。
- 32 乱効果の変数の NA は R のエラー (それまでの rStats.js は NA を水準にしていた: 修正)。
- 33 Rscale "cor0" ですべての相関が 1 の行列はエラー (0/0。R は NaN の当てはめ)。
- 34 `dist = "gcd"` は未提供 (sp がイメージになく式を照合できない)。距離行列を渡すよう案内するエラー。

## R との照合の結果

R 4.6.2 x86_64、metafor 5.2.1、metadat 1.6.0。実験 `experiments/feat135-rmamv-{help,help2,R1,S1,P1,E1}.R`
(→ `.json`。help・help2 の出力は保存していない)、記録 `experiments/feat135-rmamv-log.md` (外れた試み・自分の誤り
を含む時系列)、oracle `oracle/rmamv135.R` (写し `oracle/_rmamv135-{R1,S1,P1,E1}.R`) → `test/fixtures/rmamv135.json`、
試験 `test/rmamv135.test.ts` (20 件)。

- **固定した成分での目的関数** (閉じた形): R の 4 つの Rscale、CAR、空間 5 種 (外側 1 水準と 3 水準、距離 3 種、
  1 座標、同じ場所 2 つ)、距離行列 (maire2019)、GEN (1 列、2 列、切片なし、因子)、内側 | 外側の項 2 つ
  (CS + SPGAU、SPEXP + SPRAT): REML・ML の対数尤度と fit.stats、係数、se、QE、QM が 1e-12。
- **推定した当てはめ**: 対数尤度が R 以上かつ 1e-8 以内、係数 1e-4、成分 1e-3 (R の nlminb は最適点の手前で止まる)。
  SPGAU・SPLIN・SPSPH は最大が最小距離より小さい range (相関すべて 0、尤度が平ら) で、range は比べない。
- **profile**: 既定の範囲 (CAR・空間・GEN の相関) が R と同じ、R の x での ll が 1e-8。**confint**: CAR の rho が
  1e-4 (R の根の探索)、`R` の項の sigma² が 1e-4。**predict**: CAR・空間は tau² を足した予測区間が R と 1e-12
  (固定) / 1e-6 (推定)、GEN は R と同じく予測区間なし。**robust**: `R` の当てはめで 1e-7。
- **R のエラー文と警告**: Rscale の不正 2 種、R の水準の欠け、名前のない list、対称でない、余分な水準の警告、
  random にない名前の警告、CAR の負の rho・文字の内側、空間の負の rho、1 場所・定数列の GEN、距離行列の水準の欠け・
  非対称、NA 4 種が R と同じ文。

## 端のケースの点検

点検済み:

| 軸 | 内容 | 結果 |
|---|---|---|
| 尺度 1e±150・1e±300 | R・CAR・SPEXP・GEN の効果 × 1e±150、分散 × 1e±300 | rStats.js は同変 (1e-7)。R は 1e150 で R・CAR・SPEXP を当てはめ (照合済み)、GEN は初期値のまま。1e−150 では R の値が誤り・tau² 0・GEN はエラー |
| 座標・列の尺度 | 座標 × 1e±100、GEN の列 × 1e±100 | range・傾きの分散が追従 (1e-7)。R は座標で照合済み、GEN はエラー (正定値でない、full rank でない) |
| 大きな共通の値 | yi・x・y + 1e8 (SPEXP)、時点 + 1e8 (CAR) | 前者はずれなしと 1e-7 (R は桁を失う、QM 8e17)、後者は R と 1e-12 |
| 欠測 | yi の NA (行を落とす、R の警告の順)、R の水準のすべての行が NA、乱効果の変数の NA 4 種 | R と一致 (NA の数を含む R の文 "3 rows with NAs omitted" と rStats.js の既存の "Rows with NAs omitted" は違う: 既存) |
| 同点 | CAR の同じ時点 2 つ、同じ場所 2 つ (29 場所) | R と一致 |
| 退化 | 1 場所 (エラー)、1 時点 (警告と rho 0)、定数列の GEN (エラー)、R がすべて 1 (cor0 はエラー)、単位行列の R (R なしと同じ)、yi がすべて同じ (sigma² 0)、特異な R、正定値でない R (エラー) | R と一致、または Choice 28・29・33 |
| 大きな n・多数の水準 | `R` の 400 水準 (密な R)、SPEXP 300 点 | rStats.js 5.8 s・7.6 s、R 12 s・41 s (エミュレーション)。対数尤度が R と 1e-12 |
| sparse | CAR・SPEXP・GEN・R | 同じ係数、R の sparse の当てはめと許容内 |

未点検:

- 乱数の入力の照合 (checkFuzz) はしていない。
- GEN の 2 列以上・内側 | 外側の項 2 つ・`R` と内側 | 外側の項の組み合わせの**推定した**当てはめ (固定した成分でのみ照合)。
- `R` の入れ子の項 ("a/b" の名前) はエラーにした (R の挙動は未確認)。
- GEN の rho の固定値の範囲外のエラー文 (R "Specified value(s) of rho must be in [-1,1]."、rStats.js は既存の
  "Fixed correlations must be between -1 and 1.")。因子の構造で 1 水準のときの R の警告 (CAR では R の警告を足したが、
  CS などの既存の構造で R が同じ警告を出すかは見ていない)。
- 空間の range の初期値が 7 つでも局所最大を逃す例はありうる (SPLIN・SPSPH は尤度が range で折れ曲がる)。
- k が 500 を超える速さ (ブロックが 1 つの密な M は O(k³) を反復ごと)。

## 残ったもの

1. `dist = "gcd"` (大圏距離): イメージに sp を足せば照合できる (Choice 34)。
2. 空間の項が 2 つで違う距離行列を使う場合: `dist` は 1 つ (全部の空間の項に共通) にした。R の `dist = list(d1, d2)` に
   あたる配列は、生成されたオプションの検査 (`checkOptions(nestedOptions(options, "dist"))`) が配列を未知のキーとして
   はじくため見送った (checkOptions で配列を飛ばす変更は glmer の試験 "start.0" とぶつかったので戻した)。
3. `cvvc` (分散成分の共分散行列) は範囲外のまま。
4. 前の報告の残り (BUG-metafor-1: rmaGlmm の RD・PR の ML、CR2 の clubSandwich との照合、NEW-metafor-1/-3) はそのまま。
5. デモの例 (空間の例を rmaMv の TSDoc の @example に足した)。

## 差異 DB の本文の案

D0884 (unsupported) の本文から `R`、`Rscale`、空間・CAR・GEN の構造、`sparse` を消し、`dist = "gcd"` を足す:
en `- Not offered: rma.mv's `cvvc` and great-circle distances (`dist = "gcd"`: give the distance matrix); ...` /
ja `- 提供しないもの: rma.mv の `cvvc` と大圏距離 (`dist = "gcd"`: 距離行列を渡す)。...` (残りの項目は前の報告の
とおり)。

新しい節「メタ分析 (1.35.0)」の項目:

1. (R の失敗、Choice 25) en: `- **rma.mv's spatial range from several starts.** rmaMv fits the range of SPEXP, SPGAU, SPLIN, SPRAT and SPSPH from seven starts (quantiles of the distances, half the smallest and twice the largest) and keeps the best likelihood unless `control.rhoInit` is given; metafor starts once and can stop at a lower local maximum (dat.maire2019: −202.63 against −198.17, which metafor reaches with rho.init = 10, as its help says).`
   ja: `- **rma.mv の空間の range は複数の初期値から。** rmaMv は SPEXP・SPGAU・SPLIN・SPRAT・SPSPH の range を 7 つの初期値 (距離の分位、最小の半分、最大の 2 倍) から当てはめ、`control.rhoInit` を与えない限り尤度の最もよいものを残します。metafor は 1 回で、低い局所最大で止まることがあります (dat.maire2019: −202.63。rho.init = 10 なら metafor も −198.17。ヘルプにもあるとおり)。`
2. (R の不正確、Choice 30) en: `- **confintRmaMv of a spatial range** returns the roots of the profile at the cut or the bounds 0 and Inf; metafor's interval ends at est/10 and 10 est, the ends of its search, where the profile is still above the cut (SPEXP example: (0.109, 10.9) against (0, 1712)).`
   ja: `- **空間の range の confintRmaMv** は profile の切断値での根か境界 0・Inf を返します。metafor の区間は探索の端 est/10 と 10 est で終わり、そこではまだ profile が切断値の上です (SPEXP の例: (0.109, 10.9) に対して (0, 1712))。`
3. (R の失敗、Choice 28・29・33) en: `- **rma.mv's degenerate inputs.** A spatial range fixed at 0 gives the limit (every correlation 0; metafor: NaN); a single level of a `~ 1 | id` term with `R` is fixed to 0 with the single-level warning (metafor stops with "'V' is not a square numeric matrix"); Rscale "cor0" of a matrix of ones is an error (0/0; metafor's fit is NaN).`
   ja: `- **rma.mv の退化した入力。** 空間の range を 0 に固定すると極限 (相関はすべて 0。metafor は NaN)、`R` つきの `~ 1 | id` の項が 1 水準なら 1 水準の警告で 0 に固定 (metafor は "'V' is not a square numeric matrix" で止まる)、すべて 1 の行列の Rscale "cor0" はエラーです (0/0。metafor は NaN の当てはめ)。`
4. (R の誤り、Choice 31) en: `- **AIC of rma.mv with one GEN column.** rmaMv counts the estimated parameters; metafor counts one more for a GEN term with one column (`~ 0 + x | outer`, 3 with p = 2 and tau2 fixed).`
   ja: `- **GEN の 1 列の rma.mv の AIC。** rmaMv は推定したパラメータを数えます。metafor は 1 列の GEN の項 (`~ 0 + x | outer`) で 1 つ多く数えます (p = 2・tau2 固定で 3)。`
5. (R の失敗、尺度) en: `- **Scales of rma.mv's new structures.** With the estimates × 1e−150 and the variances × 1e−300, metafor's fits with R, CAR and SPEXP are wrong (a variance 0 or 1e-8 relative off) and GEN stops with an error; GEN's column × 1e±100 is an error in metafor; rmaMv gives the same fit scaled (the range and the slope's variance follow the coordinates and the column).`
   ja: `- **rma.mv の新しい構造の尺度。** 効果 × 1e−150・分散 × 1e−300 で metafor の R・CAR・SPEXP の当てはめは誤り (分散 0 か相対 1e-8 のずれ)、GEN はエラーです。GEN の列 × 1e±100 も metafor ではエラーです。rmaMv は同じ当てはめを尺度を変えて返します (range と傾きの分散は座標と列に追従)。`
6. (意図的な違い、Choice 26・27・32) en: `- **rma.mv's R, dist and sparse.** The matrices of `R` and `dist` have one set of names (`{ names, values }`; metafor also takes row or column names alone, and row and column names in different orders give another fit). `sparse` is accepted and changes nothing (metafor's sparse fits differ within its optimiser's tolerance and warn from the Matrix package for spatial structures). A missing value in a random term's variable is metafor's error (before 1.35.0 rStats.js took it as a level).`
   ja: `- **rma.mv の R・dist・sparse。** `R` と `dist` の行列の名前は 1 組です (`{ names, values }`。metafor は行名だけ・列名だけも受け、行名と列名の並びが違うと別の当てはめになります)。`sparse` は受け付けて何も変えません (metafor の sparse の当てはめは最適化の許容内で違い、空間の構造では Matrix パッケージの警告が出ます)。乱効果の変数の欠測は metafor と同じくエラーです (1.35.0 より前の rStats.js は水準にしていました)。`

## CHANGELOG の案 (英語)

- `rmaMv`: known correlation matrices of `~ 1 | id` terms (`R`, with `Rscale` "cor", "none", "cor0", "cov0": phylogenetic and genetic correlations), the structures `"CAR"` (continuous-time autoregressive), `"SPEXP"`, `"SPGAU"`, `"SPLIN"`, `"SPRAT"`, `"SPSPH"` (spatial, with `dist` "euclidean", "maximum", "manhattan" or a distance matrix; the range fitted from several starts) and `"GEN"` (random slopes of an inner formula), and `sparse` (accepted; the same results). `profileRmaMv` and `confintRmaMv` follow the bounds of these components; `predictRmaMv` has no prediction interval for GEN fits (as metafor).
- Fixed: `rmaMv` took a missing value in a random term's variable as a level; it is metafor's error now.

## README・ROADMAP の更新の案

- ROADMAP.md / ROADMAP.ja.md「決めて含めていないもの」のメタ分析の行 (前の報告の案) から「rma.mv の既知の相関行列 `R`、
  空間・CAR・GEN の構造と `sparse`」を消し、「rma.mv の `cvvc` と大圏距離 (`dist = "gcd"`)」を足す。括弧の中の
  「1.35.0 で足した」に「rma.mv の `R`・CAR・空間・GEN の構造・`sparse`」を足す。英語版も同様。
- README の表: 新しい関数はないので行は増えない。meta の行の説明に「系統・空間の rma.mv」を足すかは任意。

## 確認

- `npx tsc --noEmit -p tsconfig.json`: エラーなし。
- 全体の `npx vitest run`: 802 ファイル、8145 件成功・34 件 skip・失敗 0 (コミット afee8bc9 の状態で)。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0 (meta-analysis.json の 25 項目を訳した。新しく使った訳語:
  range (空間構造) → 範囲 (range)、random slope → 変量傾き、great-circle distance → 大圏距離、unstructured
  covariance → 構造のない共分散。用語集には足していない)。
- `node scripts/option-keys.mjs --dry-run`: 変更 0 (`--write` で rmaMv のキーと `dist` の行列のキーを生成済み)。
- `node scripts/r-index.mjs` の再生成: docs/r-functions.md と docs/ja/r-functions.md は変わらなかった (confint の文書の
  R の対応の文を決まった形に直した後)。
- test/comparisons.json の台帳に rmamv135 を 5 関数分 (rmaMv、profileRmaMv、confintRmaMv、predictRmaMv、robustRma)
  追記。

途中で試して戻したもの: `checkOptions` で配列を飛ばす変更 (`dist` を配列でも受けるため) は、glmer の試験
(`start: [1]` を "unknown option 'start.0'" ではじく) と衝突したので戻し、`dist` を 1 つにした。

## コミットの一覧

- 8135c1cd rma.mv の R (Rscale)、CAR、SPEXP・SPGAU・SPLIN・SPRAT・SPSPH (dist)、GEN、sparse。profile と confint の範囲 (実験 R1・S1・P1・E1、oracle rmamv135、試験 20 件、台帳)
- afee8bc9 実験の記録 (feat135-rmamv-log.md)、挙動の文書の節と Choices 25〜34、日本語 API (25 項目)
- (この報告のコミット)
