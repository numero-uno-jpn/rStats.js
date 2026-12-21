# ChatGPT への指示書: 1.46.0 の段階 (c)・(d) の仕様の側 (rStats-CS) の実装

この文書は、ChatGPT に仕様の側の実装を頼むための入口です。土台のコミットの SHA は、依頼文の側に書いてあります。作業は大きいので、いくつかの区切りに分けて進めてください。区切りごとに push すれば、私が検査を流して結果をブランチに書き、それを読んで次に進む、という往復になります。

## 0. 書き込んでよい場所 (これ以外には書かない)

- **リポジトリ:** `numero-uno-jpn/rStats.js`
- **ブランチ:** `chatgpt/levels-146-spec` だけです。この文書があるブランチに、コミットを足してください。
- **書き込んでよいファイル**
  - `spec/rstats-cs/common-types.json`、`spec/rstats-cs/schema/*.json`、`spec/rstats-cs/README.md`
  - `spec/rstats-cs/overlays/` の下 (新しく作る。役割と尺度・判定式の記入の置き場。2 節)
  - `scripts/rstats-cs/` の下 (既存の改修と新しいスクリプト)
  - `experiments/levels146/11-cd/chatgpt-report.md` (報告。区切りごとに節を足す)
- **書き込まないもの**
  - `spec/rstats-cs/functions/**` の契約の JSON。直接は書かず、overlays と、それを契約に写すスクリプトで変えます (書き込むのは私がスクリプトを流したときだけ)。
  - `src/`・`test/`・`docs/`、`package.json`、ほかのブランチ (main・dev/** など)
  - PR (作ると CI が動きます)、タグ・Issue・Release、`numero-uno-jpn/rstats-ui`
- **push の後:** ブランチの HEAD の SHA を確かめ、チャットにはその SHA だけを書いてください。報告はファイルに書きます。

## 1. クリーンルームの規則 (必ず守る)

- R・R のパッケージ・GPL のソースは、読まない・思い出して書かない・写さないでください。関数の本体の表示、ミラー、引用も同じです。
- 使ってよいのは、公開の関数のヘルプ・論文・この repo と rstats-ui の repo の中身だけです。
- ウェブ検索を関数名だけで行わないでください。ソースの抜粋が目に入ったら使わず、報告に書いてください。
- 報告の各節の最後に、クリーンルームを守ったことの確認を書いてください。

## 2. 決まっていること

- **設計書:** `briefs/levels/design-c-roles.ja.md` (役割と尺度) と `briefs/levels/design-d-preflight.ja.md` (preflight)。あなたが前の依頼で書いた下書きです。
- **ユーザーの決定:** `experiments/levels146-log.md` の末尾の「(c)・(d) の設計書の決定」の節にあります。要点は次のとおりです。
  - R1〜R8 と P1〜P9 は、設計書の推奨どおりです。
  - R9: 列の尺度は、rstats-ui に推定の補助を置き、アプリが上書きできる形にします。rstats-ui の側の作業なので、この依頼には入りません。
  - **P10: 1.46.0 で、すべてのエラーの条件 (2597 件) を扱います。** 条件ごとに、判定用の式を書くか、「判定できない」理由をはっきり書くかのどちらかにします。黙って抜かす条件を残しません。
- **契約を直接書かず、overlays に書く理由:** 契約は 923 ファイルあり、一つずつ書き換えるのは重いからです。分野ごとの overlays の JSON に書き、写すスクリプトで契約に反映します。あわせて、出所 (`provenance`) を `llm` として残します。

## 3. 用意した入力 (読むもの)

`experiments/levels146/11-cd/` に、私がスクリプトで作った一覧を置きました。分野ごとに 100KB ほどに分けてあります。

- `inputs/<分野>-<n>.json`: 全 923 関数の、overload ごとの引数と選択肢 (型・TypeScript の型・説明・levels の鍵)。合わせて 5992 欄です。
- `conditions/<分野>-<n>.json`: 全 2597 件のエラーの条件 (when・message・kind、確かめ済みの呼び出し例 `trigger`、そのとき出た文 `observedMessage`)。`index` は契約の `errors.conditions` の中の位置です。
- `base-calls.json`: エラーにならない正しい呼び出しの例 (`scripts/rstats-cs/export-base-calls.mjs` の出力)。判定式が「正しい呼び出しでは偽」になることを確かめるのに使います。
- 作り方: `experiments/levels146/11-cd/README.md`

## 4. 区切り (区切りごとに push し、報告に節を足す)

### 区切り A: 仕組み

1. **語彙と schema:** 設計書の 3 節どおりに足します。
   - 共通の型 `data-role`・`data-scale`
   - 引数と選択肢の `dataRole`・`acceptedScales`、overload の `columnRoles`、mapKey の `role`
   - `errors.conditions[]` の `preflight` の塊、または判定できない理由 (`preflightUnsupported`: 理由の code と短い説明)
   - 判定できない理由の code は、有限の一覧にしてください。例: 当てはめの結果が要る、計算してみないと分からない、選択肢の検査で済む (フォームの検査が拾う)、自然文で式にできない。
2. **検査:** `scripts/rstats-cs/validate.mjs` と bootstrap の検査に、設計書 7 節の schema の検査を足します。
3. **写すスクリプト:** 新しく `scripts/rstats-cs/apply-overlays.mjs` を作ります。
   - overlays を契約に写します。何度流しても同じ結果になるようにします。
   - 写した件数と、写せなかったもの (関数・overload・欄・条件の index が見つからないなど) を要約に出します。
   - 条件は `index` と `when` の両方で照合し、`when` が違えば写さずに報告します (契約の書き換えで位置がずれた場合の保護)。
4. **scaffold と ui-metadata:**
   - `scaffold.mjs` が、写した欄 (provenance が human・llm・verified) を上書きしないようにします。
   - `build-ui-metadata.mjs` が、役割・尺度・columnRoles・preflight の塊を UI のメタデータに引き継ぐようにします。UI のメタデータの schema も合わせます。
5. **判定式の評価器と確かめのスクリプト**
   - 評価器: `scripts/rstats-cs/lib/preflight-expr.mjs`。設計書 (d) 3.3 の文法だけを受けます。`eval`・`Function`・任意の関数呼び出し・プロパティの参照は使いません。rstats-ui はこれを後で移植するので、依存のない小さな ES モジュールにしてください。
   - 確かめのスクリプト: `scripts/rstats-cs/verify-preflight.mjs`。式のある条件ごとに、次を確かめます。
     - `trigger` の引数で評価すると真になる
     - 同じ overload の `base-calls.json` の呼び出しで評価すると偽になる
     - どちらも満たす条件だけ、`--write` で `status: "verified"` にする
   - 結果は、件数の要約 (Markdown) と、外れた条件の一覧 (JSON) に出します。
6. 区切り A では、overlays は代表の 2〜3 関数 (tTest・coxph・glm など) だけにして、仕組みが通ることを示してください。

### 区切り B: 役割と尺度 (全関数)

- `inputs/*.json` を読み、データを受ける欄すべてに、役割と尺度を overlays に書きます。置き場は `spec/rstats-cs/overlays/roles/<分野>-<n>.json` (入力のファイルと同じ分け方) です。
  - 引数と選択肢には `dataRole`・`acceptedScales` を書きます。
  - 式の overload には `columnRoles` を書き、levels の鍵 (`keysFrom: "data"`) には `role` を書きます。
- 欄ごとに、根拠 (`evidence`: 契約の説明・TSDoc の文のどこか) を書いてください。根拠のない推測では書きません。
- データを受けない欄 (数の選択肢・方法の名前など) は書きません。迷った欄は書かずに、報告の「未判定」に数と例を挙げてください。
- 分野ごとに push して構いません。

### 区切り C: 判定式 (全 2597 件)

- `conditions/*.json` を読み、すべての条件について、次のどちらかを overlays に書きます。置き場は `spec/rstats-cs/overlays/preflight/<分野>-<n>.json` です。
  - `preflight` の塊: overloads・expression・requires・status (`pending`)・certainty
  - `preflightUnsupported`: 理由の code と短い説明
- **黙って抜かす条件を残さないでください。** 写すスクリプトの要約で、件数が 2597 になることを確かめます。
- 式は `trigger` の引数で真、正しい呼び出しで偽になるように書きます。私が `verify-preflight.mjs` を流し、外れた条件の一覧をブランチに置きます。
- 分野ごとに push して構いません。

## 5. 私の側の検査 (往復のしかた)

あなたが push したら、私が次を流します。

- `apply-overlays.mjs`
- `npm run spec:validate`
- `node scripts/rstats-cs/scaffold.mjs --check`
- `npm run spec:ui-metadata`
- `verify-preflight.mjs`

結果は、同じブランチの `experiments/levels146/11-cd/check-<番号>.md` (要約) と、外れた項目の JSON に書いて push します。あなたは最新の check を読んで直し、報告に「どの check に答えたか」を書いてください。

**注意**
- 契約の JSON (`spec/rstats-cs/functions/**`) の変更は、私が写すスクリプトを流した結果として、私がコミットします。あなたは書かないでください。
- 新しい npm のパッケージは足さないでください (Node の標準と、すでにある ajv だけ)。
- コードのコメントは英語、報告は日本語で書いてください。

## 6. 報告 (`experiments/levels146/11-cd/chatgpt-report.md`)

区切りごとに、次の節を足してください (1 節 30 行ほどまで)。

- 区切りの名前と、答えた check の番号
- 変えたファイルと要点
- 件数: 役割と尺度を書いた欄の数と未判定の数、判定式を書いた条件と判定できない条件の数 (理由の code ごと)
- 決めきれなかったこと (Choice。番号は Q1, Q2…。推奨・他の案・理由)
- クリーンルームの確認
