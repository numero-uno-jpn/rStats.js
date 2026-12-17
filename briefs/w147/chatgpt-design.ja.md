# ChatGPT への指示書: 1.47.0 の監査と設計書 (A 警告の多言語化・B 論文の書式の結果文・C Studio の確認結果)

この文書は、1.47.0 の監査と設計書を頼むための入口です。土台のコミットの SHA は、依頼文の側に書いてあります。この後の実装も、あなた (A と C4) ともう 1 つの ChatGPT の会話 (B と C の表示) が担当します。そのつもりで、実装者が迷わない設計書にしてください。

## 0. 書き込んでよい場所 (これ以外には書かない)

- **リポジトリ:** `numero-uno-jpn/rStats.js`
- **ブランチ:** `chatgpt/w147-design` だけです。この文書があるブランチに、コミットを足してください。
- **書き込んでよいファイル:** 次の 4 つの新しいファイルだけです。
  - `briefs/w147/design-a-warnings.ja.md`
  - `briefs/w147/design-b-report.ja.md`
  - `briefs/w147/design-c-studio.ja.md`
  - `briefs/w147/chatgpt-design-report.ja.md` (報告、30 行ほどまで)
- **してはいけないこと:** ほかのブランチへの push、PR の作成、タグ・Issue・Release の操作、上の 4 つ以外の変更。
- **push の後:** チャットには、push した HEAD の SHA だけを書いてください。

## 1. クリーンルームの規則 (必ず守る)

- R・R のパッケージ・GPL のソースは、読まない・思い出して書かない・写さないでください。関数の本体の表示、ミラー、引用も同じです。
- 使ってよいのは、公開のヘルプ・論文・書式の手引き (APA など)・この repo の中身 (Claude が R で流した print の出力を含む) だけです。
- ウェブ検索を関数名だけで行わないでください。ソースの抜粋が目に入ったら使わず、報告に書いてください。
- 報告の最後に、クリーンルームを守ったことの確認を書いてください。

## 2. 背景

rStats.js は R 互換の TypeScript の統計ライブラリです。`format(result, { locale })`・`print`・`toBlocks` (src/format/) は、結果を R の print に近い文字列やブロックにします。言語は 8 つです (en・ja・zh-Hans・ko・es・de・fr・pt-BR。辞書は `src/format/locale.ts` (英語)・`ja.ts` など)。1.46.0 までの設計書の書き方は、`briefs/levels/design-b-datausage.ja.md` などを手本にしてください (節立て・Choices の書き方)。

**ユーザーの決定:** 1.47.0 は次の 3 つです。

- **A 警告の多言語化:** 結果の `warnings` は R と同じ英語の文で、アプリが日本語などで出せません。
- **B 論文の書式の結果文:** 「t(10) = 2.74, p = .041, d = 0.89 [0.12, 1.63]」のような、APA などの書式の 1 文を 8 言語で返す機能がありません。
- **C rStats Studio (このライブラリを使うアプリ) の 1.46.0 の確認結果 5 件:** `briefs/w147/studio-feedback-1.46.0.ja.md` を読んでください。

## 3. 材料

- **警告の一覧** `experiments/w147/warnings-inventory.json`: 警告を足す所 365 か所。種類は文がそのまま 189・テンプレート 88・変数 88 で、文の種類は約 250 です。項目はファイル・行・関数・種類・文です。作り方は `experiments/w147/tools/warning-inventory.py`。変数の所は、その変数がどこで作られるかを src で確かめてください。
- **警告の仕組み:** `src/internal/warnings.ts` (`Warnings`・`reported`・`setWarningHandler`)。
- **format:** `src/format/` (families.ts・generic.ts・shape.ts・render.ts と 8 言語の辞書)。
- **C の手本 (R の print の出力)**
  - `experiments/w147/c-studio/print-reference.txt`: cmprsk の timepoints、forecast を stats の arima の当てはめに使った出力 (17 桁の値つき)
  - `experiments/levels146/10-format-b2/print-reference.txt`: 節 1 が summary(glm) (逸脱度・AIC・反復回数)、節 4 が metacum (k = 1 の行の tau^2・tau・I^2 は "."、つまり R の meta は値を出さない)

## 4. 書いてほしいもの

3 つの設計書を、日本語で書いてください。どれも 1.46.0 の設計書と同じ節立てにします。

- 目的と決定の要約
- 今の状態 (読んで分かった事実と数。数え方も書く)
- 形 (API・型・欄)
- 対象
- 作り方の区切り
- 試験 (R なしで確かめる方法。重い項目には、なぜ要るかと軽い代わり)
- 影響
- Choices (A は WA1, WA2…、B は WB1…、C は WC1…。推奨・他の案・理由)

### A 警告の多言語化 — 推奨の方向 (違うと思えば Choice に)

- **計算のコードは触らない。** 結果の `warnings` は、今までどおり R と同じ英語の文のまま残します (後方互換、R と同一)。
- 英語の文の型 (値を埋め込む所は引数) の一覧 = **警告のカタログ** を作ります。表示の側 (`format`・`print`・`toBlocks` の locale と、アプリ向けの新しい関数、例 `translateWarning(message, locale)`) が、カタログに照らして訳します。カタログに当たらない文は英語のまま出します。
- これで、警告を出す 365 か所を書き換えずに済みます。
- 設計書で決めてほしいこと:
  - カタログの置き場と形 (英語の型・引数の名前・各言語の文、置き場は新しいファイル)
  - 照合のしかた (正規表現か、型の比較か)。同じ文に 2 つの型が当たるときの扱い
  - `setWarningHandler` に渡す文 (英語のまま、が推奨)
  - 訳の作り方 (あなたが書く、が推奨)。R の用語の訳語は、日本語の API の用語集 `docs/ja/api-glossary.md` と format の辞書にそろえる
  - 漏れを防ぐ試験 (全試験と TSDoc の例で実際に出る警告を集め、すべてカタログに当たる、など。集め方も)

### B 論文の書式の結果文 — 決めてほしいこと

- API (例: `report(result, { style: "apa", locale })` が 1 文、または複数の文を返す。置き場は `/format`)
- 対象の結果の種類と、初版の範囲。推奨は、検定 (htest の t・Welch・対応・Wilcoxon・カイ二乗・Fisher・相関・分散分析の F・Kruskal-Wallis など)、回帰の係数、メタ分析の統合推定値、生存時間 (ログランク・Cox の HR)。範囲を絞る案も Choice に
- 書式の規則: APA 7 (p の先頭の 0 を省く、p < .001、統計量と自由度の書き方、効果量と信頼区間の載せ方、小数の桁)。8 言語での数・記号の書き方 (日本語の句読点など)
- 効果量が結果にないときの扱い (出さない、が推奨。計算は足さない)
- 試験 (代表の結果ごとに英日の期待の文)

### C rStats Studio の確認結果 5 件 — 決めてほしいこと

- **C1 glmSummary:** R の print.summary.glm と同じく、Null deviance・Residual deviance (自由度つき)・AIC・Fisher scoring の反復回数を表示する。結果に欄が足りなければ、足す欄 (当てはめから写す) を決める
- **C2 timepoints:** 行が曲線 (`A 1` など)・列が時点の表 (推定値と分散)。観測時間の外の点は、R と同じく NA と表示 (NaN ではなく)
- **C3 metacum の k = 1 の行:** R の meta と同じく、tau²・tau・I² を出さない (R は "."、こちらは空欄か "." を Choice に)
- **C4 (黙って誤る誤り) `forecastFromArima(arima(x, …))`:** stats の arima の当てはめを渡すと、エラーにならずに予測値と区間がすべて NaN です。
  - R の forecast はこの当てはめでも予測できます (手本に値あり)
  - 対応するか、受け付けないならはっきりしたエラーにするか、を決めてください。推奨は対応です
  - 対応するために、当てはめが予測に要る状態を持っているかを src (`src/timeseries/`) で確かめ、足りなければ何を足すかを書いてください
- **C5 (Studio の質問):** `sm` が分からないデータ (対数オッズ比か対数リスク比か分からない) でも、指数変換して表示する方法。
  - 推奨は、format の選択肢で、名前を中立 (例: `exp(TE)`) にしたまま指数変換する形。選択肢の名前と、`backtransf` との関係を決めてください

## 5. 報告 (`briefs/w147/chatgpt-design-report.ja.md`、30 行ほどまで)

- 3 つの設計書の要点 (それぞれ 5 行ほど)
- Choices の一覧 (推奨つき)
- 実装の区切りの案 (A と C4 を 1 つの会話、B と C1・C2・C3・C5 をもう 1 つの会話で、並べて進める前提。触るファイルが重ならないように)
- 確かめられなかったこと
- クリーンルームの確認
