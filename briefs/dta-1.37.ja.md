# 1.37.0 Stata `.dta` の読み込みの設計

範囲はユーザーの決定 (2026-12-08、HANDOFF 先頭・ROADMAP)。ここは実装の設計と進め方。実験の記録は
`experiments/dta137-log.md` (英語、外れも時系列で)。1.36.0 の設計 (`briefs/io-1.36.ja.md`) の形をそのまま使う。

## 決まったこと (ユーザー、2026-12-08。すべて推奨どおり)

- 関数 `readDta` (haven の `read_dta`。`read_stata` も対応表では readDta に)。オプションは haven の `read_dta` のうち結果を
  変えるもの (encoding・colSelect・skip・nMax、と 1.36.0 と同じ dates)。書き出しなし。低水準の部品は公開しない。
- 形式 **104〜121**。102・103 は「説明も照合の相手もない」と述べるエラーで止める (差異 DB と ROADMAP に理由)。
- 拡張欠測 `.a`〜`.z`: データでは null、種類は列の metadata に。`asFactor` は haven の `as_factor` と同じく、その値ラベルを
  水準にする。
- `%td` は日付 (日数)、`%tc`・`%tC` は日時 (秒、UTC)。`%tw`・`%tm`・`%tq`・`%th`・`%ty` は haven と同じく数のまま (書式は
  metadata)。`%tC` のうるう秒の扱いは実験で haven に合わせる。
- 文字コード: 形式 118 より前 (宣言なし) は 1.36.0 の自動判定 (`chooseEncoding`: UTF-8・Shift_JIS・EUC-JP・windows-1252、
  警告つき)。haven と同じ読み方は `encoding: "windows-1252"` (readSav・readSas と同じ形。新しい `strict` は作らない)。
  118 以降は UTF-8 (宣言どおり。中身が違えば 1.36.0 と同じく読み直して警告)。

## 材料とクリーンルーム

- **113〜121**: Stata の公式の online help (`https://www.stata.com/help.cgi?dta`、`dta_113`・`dta_114`・`dta_115`・`dta_117`・
  `dta_119`・`dta_120`・`dta_121`。118 は `dta` そのもの、116 は未公開の版)。2026-12-08 に取得できることを確認。
  取得した日付と URL を oracle/io/records/SOURCE_REGISTER.md に (rDataIO.js の「仕様がないので止める」の記録を、ここで解く)。
  本文の写しは repo に入れない (StataCorp の著作物)。
- **104〜112**: Stata の説明がない。ReadStat の DTA 読み込み器 (固定のコミット 0fc1b47a、MIT。
  `src/stata/readstat_dta_read.c`・`readstat_dta.c`・`readstat_dta.h`、SOURCE_REGISTER の READSTAT-DTA-*) を読み、
  古い形式の違い (名前の幅、型の符号、拡張欄、値ラベルの形) を移植する。THIRD_PARTY_NOTICES に告知、ファイルの先頭にも。
  1.36.0 の監査 (固定のコミットの blob と突き合わせ) を DTA のファイルにも。
- R・GPL のソースは読まない (foreign は GPL: 黒箱としてだけ使う)。haven の R のコードは MIT だが、読む必要はない。

## 層の分け方

- 低水準 `src/io/stata-dta.ts`: 見出し (113 以前の固定長、117 以降の `<stata_dta>` のタグ)、記述子、変数ラベル、拡張欄・
  characteristics、データ (byte・int・long・float・double・str1〜str2045・strL)、strL の GSO (117+)、値ラベル (113 以前の
  形と 117+ の `<lbl>`)、別名変数 (120・121)、両方のバイト順。公開しない。
- haven の層 (`src/io/haven.ts`): `readDta`。結果は `DataFileResult` (1.36.0 と同じ型)。
- 型の追加: `FileVariable` に拡張欠測の種類 (案: `missingTags?: readonly (string | null)[]`、行ごと、.a〜.z の文字か null、
  拡張欠測が 1 つもない列には付けない) と、値ラベルの値に拡張欠測 (案: `{ value: number | string | { tag: string } }`。
  形は実装のときに決めて、asFactor の水準の並びを haven と照合)。readSas の .A〜.Z は今回は変えない。

## 照合 (1.36.0 と同じ仕組み)

- `oracle/io-dta.R`: haven の `write_dta(version = 8〜15)` で 113・114・115・117・118 (と 119 は変数の数で) を、foreign の
  `write.dta(version = 6, 7)` で 108・110 を書き、haven の `read_dta` で読んだ結果を JSON に (test/fixtures/io-dta.json、
  ファイルは test/fixtures/io/dta/)。
- haven・foreign が書けない版 (104〜107・111・112、と 119 の境、両方のバイト順、strL の各形) は `oracle/io-dta.mjs` で書き、
  haven に読ませる (POR と同じ)。haven が読めない版 (120・121、たぶん) は Stata の説明とだけ照らし、記録と差異 DB に明記。
- 網羅の配列 `fuzz1351-io-dta` (オプション × 入力の軸)。端のケース (記憶 feedback-rstats-comprehensive-edge-checks):
  0 行・0 列、すべて欠測、各型の最小・最大と欠測の境の値、str の長さ 1 と 2045、strL の長い文字列と 2 進のもの、空の値ラベル、
  使われないラベル、重複したラベル、拡張欠測に付いたラベル、日付の 1960 年より前・遠い未来、日本語の名前・ラベル
  (UTF-8・Shift_JIS)、壊れたファイル (途中で切れる、タグの誤り) はエラーで止める (1.36.0 の決定)。
- 公開のファイル: Stata の公式の例のデータ (`auto.dta` など、取得は一時フォルダ、コミットしない) を haven と比べる。

## 配線と公開 (1.36.0 と同じ順)

R の名前の文、照合の台帳、README・llms.txt、R の索引、doc の例、差異 DB、日本語の API (docs/ja/api/data-files.json)、
デモの「データファイル」タブに .dta のサンプル (scripts/demo-samples.R)、CHANGELOG。公開前に Linux でも試験
(記憶 feedback-rstats-linux-before-release)。
