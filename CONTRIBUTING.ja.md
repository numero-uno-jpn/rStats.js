# 貢献の手引き

[English](CONTRIBUTING.md) | 日本語

> この文書は [英語版](CONTRIBUTING.md) の訳です。内容が食い違うときは英語版が正です。

rStats.js に関心を持っていただきありがとうございます。この文書では、このプロジェクトで結果を R と
どう照合しているか、関数を追加・変更するときに何が必要かを説明します。

## 準備

- Node.js 22 以降
- `npm ci`
- `npm run typecheck`、`npm test`、`npm run build`

テストスイートの実行には R もネットワーク接続も要りません。R から得た期待値は
`test/fixtures/*.json` に保存してあります。

## R との照合の仕組み

すべての関数を R の出力と比べています。関数を 1 つ追加するには、次の 3 つのファイルと台帳の項目を追加します。

1. `oracle/<name>.R`: 入力のグリッド (典型的な値、p = 1e-300 のような裾、境界、NaN/Inf、
   巨大なパラメータ) を作り、R の結果を `test/fixtures/<name>.json` に書き出す。1 ケースにつき
   1 行で、数値は `%.17g` で書式化した文字列にする。
2. `src/` に置く実装。その分野の `src/entries/<area>.ts` (サブパスの export) から export する
   (`src/index.ts` はメインの入口の分野 (distributions・tests・linalg・descriptive・numerics・special) を再 export
   します。mixed・regression・multivariate・timeseries・smoothing・causal・plot・emmeans はサブパスからだけ export します)。
3. `test/<name>.test.ts`: フィクスチャに対して実装を実行し、相対誤差を確かめる。
4. R との照合の台帳 `test/comparisons.json` の項目: 関数の名前に、試験ファイルとそれが読むフィクスチャ
   (`test/fixtures/<name>.json`、`<name>.mpmath.json`、または `test/helpers/experimentFixture.ts` を通して読む
   `<group>.json#<実験名>`。試験のために関数を呼ぶ補助が test/helpers にあるときは `via` にその名前) を対応させる。
   R に相当するもののない関数は理由を添えて `exempt` に、照合をまだ書いていない関数は `pending` に置く。
   `test/comparisons.test.ts` は、項目のない export、export されていない名前の項目、関数を使わない・フィクスチャの名前の
   出てこない試験ファイルを挙げた項目があると失敗し、`pending` が空でない間も失敗する。描画用のデータや部品の関数は、
   その関数自身の出力を R の値と比べる試験があるときだけ照合ありとする (照合済みの関数の上に作られているだけでは足りない)。

この格子に加えて、関数はオプションと入力の軸の網羅の配列でも R と照合し、それを済ませてからその関数を加えた版を公開します
(1.35.1 から。それまでの照合は既定のオプションが中心で、この配列で普通の使い方の誤った結果が見つかりました)。実験
`experiments/fuzz1351-<分野>-<群>.R` (`experiments/fuzz1351-lib.R` の上に書き、配列は `scripts/fuzz-array.mjs`、要因は
`briefs/check-1.35.1/factors/<分野>.json`) は、オプションの水準と入力の軸のすべての 2 個の組と、関係するオプションの群の中の
すべての 3 個の組を含み、x86_64 の R のイメージで標準入力から流します。その試験 `test/fuzz1351-<分野>-<群>.test.ts` は
`test/helpers/fuzz.ts` で比べ、残る違いはすべて、理由が差異のデータベースの項目 (`D0123`) で始まる既知の違いか、行った実験を
書いた `UNRESOLVED-*` にします。`node scripts/fuzz-coverage.mjs --no-write --from-experiments` が、照合していない関数・キー・
値を 1 つも挙げないこと (`test/fuzzCoverage.test.ts` が一覧 `briefs/check-1.35.1/todo.json` を確かめます)。

フィクスチャを生成し直すには、Docker 上の R が必要です。

```sh
npm run oracle -- <oracle name>     # 例: npm run oracle -- gamma
```

`scripts/oracle.sh` は、使い捨てのコンテナ (`docker run --rm --network none`) で `Rscript` を
実行します。イメージは既定で `rstats-oracle:4.6.2` です (`RSTATS_ORACLE_IMAGE` で変更できます)。
このイメージは `oracle/Dockerfile.r46` から作ります。R 4.6.2 と、oracle が読み込むパッケージ
(`jsonlite`、`Rmpfr`、`gmp`、`MASS`、`Matrix`、R にない関数のための `extraDistr`、`lme4`、`car`、
`afex` と、`oracle/Dockerfile.r46` に挙げたほかのパッケージ) が入ります。パッケージは日付で固定した
スナップショットから取るので、作り直しても同じ版になります。作るときだけネットワークが要り、
oracle の実行には要りません。1.0.0 までの fixture を作った R 4.5.2 のイメージ (`oracle/Dockerfile`) は、変えずに残しています。

```sh
docker build -f oracle/Dockerfile.r46 -t rstats-oracle:4.6.2 oracle
docker build --platform linux/amd64 -f oracle/Dockerfile.r46 -t rstats-oracle-amd64:4.6.2 oracle
```

R のメッセージは `LANGUAGE=en` で英語に固定しているので、フィクスチャに記録されるエラー
メッセージはロケールに左右されません。新しい oracle には、既存のフィクスチャと同じ名前を
使わないでください (`write_fixture` は黙って上書きします)。実行したら `git status` で
確かめてください。

仮説検定のフィクスチャは、各ケースの R の警告も記録します (`oracle/_htest.R` の `write_htest_fixture(...,
warnings = TRUE)`)。この警告だけを、Docker を使わず数値も変えずに足したり更新したりするには、oracle のケースを
手元の R で流します。`node scripts/fixture-warnings.mjs <oracle の名前> ...` (`--check` は書かずに報告だけ。
フィクスチャの引数を正確に R に渡し、結果をフィクスチャと照合します) と、警告だけの oracle には
`node scripts/fixture-warnings.mjs --run htestwarnings` を使います。`PATH` に `Rscript` と、oracle が使う
パッケージが要ります。

乱数のフィクスチャは、x86_64 版のイメージ (`--platform linux/amd64` の `rstats-oracle-amd64`。
oracle には `# oracle-platform: amd64` と印を付ける) で生成します。arm64 版では一部の関数で
最後のビットが異なるためです。線形代数のフィクスチャには、R が使った LAPACK と BLAS の
バージョンを `info` ブロックに記録します (現在のフィクスチャは OpenBLAS 0.3.32 と
LAPACK 3.12.0 で作成)。BLAS が違うと最後の数ビットが変わることがあるためです。

mpmath による高精度の値とも照合できます。`scripts/mpmath/<name>.py` が
`test/fixtures/<name>.mpmath.json` を書き出します (`python3 -I scripts/mpmath/<name>.py`。
`pip install mpmath` が必要)。R のない環境での作業はこれから始め、`oracle/<name>.R` を実行すると
テストは自動的に R との照合も行います。フィクスチャの数値は、先に倍精度に直して読みます
(`mp.mpf(float(s))`)。`mp.mpf(s)` は十進の文字列をそのまま取るので、関数が受け取った入力とは
違う値になります。R のフィクスチャに Rmpfr の参照関数が無い特殊関数では、
`scripts/mpmath/mismatch_ref.py` が R と合わないケース (`RSTATS_WRITE_MISMATCH=1` で書き出す) の
mpmath の参照値を計算し、`<name>.ref.json` に統合します。

R がいつも正しいとは限りません。一致しないケースがあると、テストはそのケースを高精度の参照値
(Rmpfr または gmp) と比べ、rStats.js のほうが R より真の値に近ければ合格とします。rStats.js が
意図して R と異なるケースは、理由を書いたうえで除外し (`knownDifference`)、ドキュメントに
記録します。[docs/ja/accuracy.md](docs/ja/accuracy.md) と
[docs/ja/differences-from-r.md](docs/ja/differences-from-r.md) を見てください。
[docs/ja/performance.md](docs/ja/performance.md) では、double-double 演算、`scripts/ddgen.py` で
生成したコード、速度の測り方 (`npm run bench`)、double-double によって精度がどれだけ上がるかの
測り方 (`npm run precision-report`) を説明しています。

分布関数は、参照値の要らない性質でも検査しています (`test/distributionProperties.test.ts`。検査の
中身は `test/helpers/properties.ts`)。確率が [0, 1] に収まること、下側 + 上側 = 1、対数スケールと
線形スケールの一致、単調性、分位点の往復、密度と分布関数の差分の一致、時間、呼び出し順に結果が
依らないことを、1e-300 から 1e300 までのパラメータで確かめます。現時点で分かっている違反は理由を
付けて `test/helpers/distributionKnown.ts` に載せてあり、不要になった項目があるとテストは失敗します。
より長く探すには、ビルドしてから `node scripts/fuzz-distributions.mjs <seed> <iterations>
[family regex] [output.json]` を実行します (オプションは冒頭のコメント)。分布ごとにワーカースレッドで
動かし、5 秒以内に戻らない呼び出しも報告して、違反を JSON で書き出します (`--known` を付けると
既知のものを除きます)。

## 設計の決まり

R と数学が食い違うときや、入力に答えがないときに何を返すかは、次の決まりで決めます。新しいコードでも修正でも
これに従ってください。

1. **結果が定義されない入力はエラー。** NaN や範囲外の引数、有限でない許容誤差や刻み、検定が定義されなくなる
   自由度や標準誤差は、`Error` か `RangeError` を投げます。R が NaN や ±Inf を返す場合も同じです (テストでは
   R の期待値をそのエラーに置き換え、理由を書きます)。例外は分布の関数 (d/p/q/r) で、R と同じく不正な母数に
   NaN を返します。予測の新しいデータに NaN があれば、その行が NaN になります。オプションのオブジェクトに関数の
   知らないキーがあれば、無視せずに RangeError にします (分布の関数も同じ)。綴りを誤ったオプションが、黙って
   誤った結果を返さないようにするためです。
2. **R が正しい範囲は R と同じビット、R が誤る範囲だけ正しい値。** R との一致より正しい値を優先しますが、
   直すのは R (やパッケージ) が誤る範囲に限ります。R と違う値は、理由とともに
   [docs/ja/differences-from-r.md](docs/ja/differences-from-r.md) と英語版の両方に記録します。どちらも
   [differences/](differences/README.ja.md) のデータベースから生成するので、項目は両言語でそこに分類とタグとともに足し、
   `node scripts/differences.mjs render` を流します。
3. **受け皿は通常の範囲を変えない。** 別の経路に入るのは、元の結果が有限でない、範囲外、または桁落ちしている
   ときだけです。通常の範囲の結果はビットまで変わりません。
4. **確保量と時間の上限。** 1 本の配列は 2^24 個まで、1 回の呼び出しは 10 秒ほどまでにします。超えるときは
   確保の前に RangeError を投げ (正確な検定では `exact: false` を案内します)、上限を文書
   ([性能](docs/ja/performance.md#上限)) に書きます。値と乱数の列を変えずに確保をなくせるなら、なくします。
5. **乱数は R の列に従う。** R (や extraDistr) と同じ一様乱数を同じ数だけ引きます。値を変える場合も同じです。
   母数が無限のときは、`r` は `q` が返す極限の値を返します。
6. **無限の尺度は極限。** 無限の尺度で `d` と `p` が極限を返すなら、`q` と `r` も極限を返します。尺度 0 は
   R と同じです。
7. **2^53 を超える整数。** 整数であるべき引数が 2^53 を超え、double で正確な整数でなくなるときは NaN です
   (文書にした例外は differences-from-r にあります)。
8. **長さ 0 は R と同じ。** 長さ 0 のベクトルには R と同じ結果を返します。
9. **整数への変換は R と同じ。** 整数であるべき引数は、R の `as.integer` と同じく切り捨ててから確かめます。
   離散分布の分布関数は q 以下の値を数えます。
10. **そのほかの約束。** 信頼水準が 1 に近く α/2 < 1e-8 のときは、上側の裾から分位点を求めます。検定・モデル・
    当てはめは、R の警告を結果の `warnings` に入れて返します。R の文言のまま、同じ警告は 1 回ずつ、R が出す順で、
    警告がなければ空の配列です。結果が NaN になる理由を説明する警告 (`NaNs produced`) は入れます。R の分布関数が
    自身の精度について出す警告 (`full precision may not have been achieved`) と、R の引数の型についての警告 (群を
    因子に変換したなど) は入れません。既定では何も表示しません。`setWarningHandler` で設定した関数が、呼び出しが
    結果を計算した後に、その呼び出しの警告を 1 つずつ、呼んだ関数の名前とともに受け取ります。別の関数を呼ぶ関数
    (`wilcoxTest` を呼ぶ `pairwiseWilcoxTest`) は自分の名前で 1 回だけ渡し、当てはめの警告は当てはめたときに
    1 回だけ渡します。`anova(fit)` や `etaSquared(fit)` は、それを結果に残しますが、渡すのは自分で足した警告だけ
    です (`src/internal/warnings.ts`)。値が溢れたりアンダーフローしたり
    しうる計算は、先に入力を 2 の冪で正規化します。

## ライセンスの決まり

rStats.js は MIT ライセンスです。それを保つために、次のことを守ってください。

- **クリーンルーム: R や GPL のパッケージのソースは、読まない、思い出して書かない、写さないこと。** R は oracle
  で、rStats.js は R の出力と照合します。R がどう振る舞うか (どの入力を拒むか、どの式や約束事を使うか、どこで
  丸めるか) は、文書 (ヘルプ)、そこで引かれている論文、公開されている関数の出力から、R の実験で式の候補と比べて
  確かめます。R の `src/nmath`、`src/appl`、推奨パッケージ、TOMS 708、照合先のすべてのパッケージが対象で、R で
  関数の本体を表示することも読むことに当たります (2026-11-09 までは、ソースを読む役割と実装する役割を分ける
  クリーンルームでした。R のソースから英語の挙動仕様を書き、ソースを見ていない独立したエージェントがその仕様だけ
  から実装しました。2026-11-09 からは、誰もソースを読みません。2026-12 に、それまでに書いたコードを、各ファイルが
  挙げる出典とともに棚卸ししました (`briefs/precleanroom-audit.ja.md`・`experiments/precleanroom-log.md`)。初期の
  1 つのセッションが役割を分けずに書いたコードのうち、R 独自の約束事に沿う部分 (分布の要約、base R にない分布、
  記述統計、線形代数) はクリーンルームで書き直し、ほかは公開された出典とともに記録しました)。
- **R の実験は記録すること。** 実験のスクリプト (`experiments/<名前>.R`) は `node scripts/r-experiment-check.mjs`
  で検査します (関数のソースを表示しうるスクリプトは拒まれます)。出力と、外れた候補も含めた試行錯誤を
  `experiments/` (`experiments/<版>-log.md`) と、その版の Issue のコメントに残します。
- 移植してよいのは、寛容なライセンスのソースだけです。SciPy と xsf (BSD-3)、Boost.Math
  (BSL-1.0)、statsmodels (BSD-3)、lifelines (MIT)、LAPACK の参照実装 (修正 BSD)、パブリック
  ドメインのコード (LINPACK、EISPACK、xsf とともに配布されている Cephes)、または公表された論文です。
- 移植した各ファイルの先頭に出典を書き、`THIRD_PARTY_NOTICES.md` に追加してください。

## デモ

`demo/` は、jsDelivr から `dist/rstats.js` と分野ごとのバンドルを読み込む静的なページです (`?src=local` を付けると
ローカルのビルドを読み込みます)。例は `demo/examples.json` で定義しています。例を変更したら
`npm run demo:r` を実行して、`demo/examples.R` と `demo/r-results.json` の R の値を生成し直して
ください。`test/demo.test.ts` がすべての例を R と照合し、`test/browser/demo.mjs` がページを
操作して確かめます。

## スタイル

- TypeScript、ESM で、1 ファイルに 1 つの関数ファミリーを置きます。省略可能な引数は、camelCase
  のキーを持つオプションオブジェクトで渡します。名前と数値の結果は R に合わせます。R の使い方で省略可能な引数を
  位置で渡すもの (`glmResiduals(fit, "pearson")`) は、位置とオプションの両方で受け付け (オーバーロード)、両方で
  渡したら RangeError にします。例外は `optimHess(par, fn, gr, control)` で、R と同じく `gr` と `control` を位置
  だけで受け取ります。`control` 自体が素のオブジェクトなので、`gr` の後のオプションオブジェクトと区別できないためです。
- オプションのオブジェクトに関数の知らないキーがあれば RangeError にします (`src/internal/checkOptions.ts` の
  `checkOptions`)。検査とキーの一覧は、オプションの型から生成します。export する関数を足したり、オプションの型を
  変えたりしたら、`node scripts/option-keys.mjs --write` を流し、変わったものをコミットしてください (ソースが
  その出力と違う間は `test/unknownOptions.test.ts` が落ちます)。印の付いた生成された行は手で直しません。
  オプションとデータフレームが同じ位置に来るところと、独自の検査を持つ関数は、スクリプトの中で指定します。
- 公開 API のドキュメント (export するシンボルの TSDoc)、内部のコメント、文書 (`*.md` と `docs/`) は
  英語で書きます。`docs/ja/` と `*.ja.md` のファイルは日本語訳で、英語版が正です。一方を変えたら、
  その訳も同じように変えてください。
- export するすべての関数の TSDoc に `@example` を付けます。その `// 値` のコメントは
  `test/docExamples.test.ts` が確かめます。R の何に当たるかを、決まった形の 1 文で書きます
  (``Equivalent to R's `t.test()`.``、``Equivalent to `car::Anova()` in R.``、`Not an R function.`。
  `test/rNames.test.ts` が確かめます)。export やこれらのコメントを変えたら、`node scripts/r-index.mjs > docs/r-functions.md` と
  `node scripts/r-index.mjs --ja > docs/ja/r-functions.md` で索引のページを作り直してください (日本語の説明は
  `docs/ja/r-functions.json` に関数ごとに 1 つ。どちらのページもテストが確かめます)。`npx typedoc@0.28.20` の
  警告は 0 件にします。
- エラーは、型や形が誤っているとき (関数に合わない形の式を含む) は `TypeError`、値が範囲外のとき (ない列、
  空の選択、知らない選択肢) は `RangeError`、数値計算が失敗したときと、結果が定義されない入力 (観測が足りない
  など) は `Error`、構文として読めない式は `SyntaxError` にします。メッセージは英語です。NaN を返さずにエラーに
  する場合と、確保量と時間の上限は、[設計の決まり](#設計の決まり) にあります。

## リリース

1. `NOT_IN_DEMO_YET` (`test/demo.test.ts`) に挙げた export のデモ例を追加して、このリストを空に
   します (`npm run demo:r` が必要)。`package.json` の `version`、`CHANGELOG.md` の日付、`demo/app.js` の `VERSION` (デモが
   jsDelivr から読み込むタグ)、`README.md` と `README.ja.md` の状態と CDN の URL、`docs/api-reference.md` と
   `docs/ja/api-reference.md` の CDN の URL、`docs/plotting.md` と `docs/ja/plotting.md` の CDN の URL (`rstats@X.Y.Z`)、`ROADMAP.md` と `ROADMAP.ja.md` の状態、`README.md`・`README.ja.md`・
   `docs/performance.md` の大きさの表 (`npm run size`) を更新します。日本語の API の訳を更新し
   (`node scripts/api-ja-extract.mjs` の後、`stale` の項目を訳し直す。`docs/ja/api/TRANSLATING.md` を参照)、フォームの
   文言の 7 言語の訳 (`spec/rstats-cs/locales/`: `npm run spec:ui-metadata` の後、`node scripts/rstats-cs/locales.mjs
   --sync`、`--export`、`--import`、`--check`。[spec/rstats-cs/README.md](spec/rstats-cs/README.md#locales) を参照。訳す前に、多義語の意味を `spec/rstats-cs/locales/terms/concepts.json` で確かめる) を
   更新し、差異の
   データベースを確かめます (`node scripts/differences.mjs check`)。網羅の配列の照合に照合していないものが残っていないこと
   (`node scripts/fuzz-coverage.mjs --no-write --from-experiments`) を確かめ、全体の試験を Node 24 に加えて Node 22 でも流します
   (`npx --yes node@22 node_modules/vitest/vitest.mjs run`)。照合の試験は CI と同じく Linux x86_64 でも流します
   (`sh scripts/linux-test.sh 22 <ファイル>` と `24`、Docker で。最後の桁が macOS arm64 と違います)。大きさの表は
   `npm run build` の後に `node scripts/size-tables.mjs` で書きます。`CHANGELOG.md` では、普通の呼び出しの結果が変わる修正を
   "Changed results" の見出しで先頭に置き、関数と条件を書きます。コミットし、タグを付けて push します:
   `git tag vX.Y.Z && git push origin vX.Y.Z`。
2. `.github/workflows/release.yml` がビルドし (型検査とテストは、タグを付けたコミットで CI が成功していれば省きます。
   ワークフローのコメントを参照)、`dist/` も含むコミットへタグを
   移します (ワークフローが終わったら、`git fetch --tags --force` でローカルのタグを更新してください)。main
   ブランチには `dist/` を一切含めません。jsDelivr は npm からビルドを配信します
   (`cdn.jsdelivr.net/npm/@numero-uno-jpn/rstats@X.Y.Z/`)。GitHub の経路 (`cdn.jsdelivr.net/gh/...`) は、リポジトリが
   大きさの上限を超えるため、0.12.0 以降のタグを配信しません。
3. 続いて、provenance 付きでその版を npm の公開待ちに入れます (`npm stage publish`)。トークンは
   使いません。npmjs.com のパッケージ設定で、このリポジトリと `release.yml` を trusted publisher
   として指定しているためです。この trusted publisher には公開待ちに入れることだけを許し、直接の
   公開は許していません。
4. メンテナーが公開待ちの版を確かめて承認すると、公開されます。npmjs.com のパッケージの
   Staged Packages タブで Approve を押すか、`npm stage approve <id>` を実行します。どちらも npm
   アカウントの二要素認証が必要です。

バージョン 0.5.0 は手作業で公開しました (provenance には CI が必要なので
`npm publish --provenance=false`)。以降のバージョンは、ワークフローと上の承認を経て公開します。
ローカルのマシンから公開するときも、npm アカウントの二要素認証が必要です。GitHub Pages がデモと API
リファレンスを配信するので、リポジトリは公開のままにしておく必要があります。
