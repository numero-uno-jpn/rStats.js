# 1.36.0 データファイルの読み込み (Issue #586) の設計

範囲はユーザーの決定 (2026-12-07、HANDOFF 先頭・ROADMAP)。ここは実装の設計と進め方。実験の記録は
`experiments/io136-log.md` (英語)。

## 層の分け方

- **低水準** (`src/io/sas7bdat.ts`・`sas-xpt-v5.ts`・`sas-xpt-v8.ts`・`spss-sav.ts`・`spss-por.ts`・`xlsx.ts`、rDataIO.js から):
  形式を読む。公開しない。haven の層が要るものだけ足す (利用者欠測を残す、値ラベルをファイルの順で、文字列は末尾だけ
  切る など)。
- **haven の層** (`src/io/haven.ts`): `readSas`・`readXpt`・`readSav`・`readPor`・`asFactor`。オプション (colSelect・skip・
  nMax・userNa・encoding・dates) と結果の形。
- **readxl の層** (`src/io/readxl.ts`): `readXlsx`・`excelSheets`。低水準からセルの型・値・日付の書式を受け、readxl の
  範囲・型の推定・名前の修復をする。
- **入口** `src/entries/io.ts` → package.json の `./io`。

## 結果の形 (haven の層)

```ts
interface DataFile {
  data: DataFrame;            // 列: number[] か string[]、欠測は null
  variables: FileVariable[];  // 列の順
  label: string | null;       // ファイルのラベル
  warnings: string[];
}
interface FileVariable {
  name; label: string | null;
  type: "numeric" | "character" | "date" | "datetime" | "time";
  format: string | null;      // haven の format.sas / format.spss
  valueLabels?: { value: number | string; label: string }[];   // ファイルの順
  userMissing?: { values: (number | string)[]; range?: [number, number] };  // SPSS (haven の na_values・na_range)
}
```

- date は 1970-01-01 からの日数 (haven と同じく丸めない)、datetime は秒 (UTC)、time は秒。`dates: "iso"` で文字列。
- `userNa: false` (既定) は利用者欠測を null に、ラベルは残す (haven と同じ)。true は値を残し `userMissing` に。
- `asFactor(file, { columns, levels: "default" | "labels" | "values" | "both" })` → `{ data, levels }`。`levels` は
  lm などの `levels` オプションにそのまま渡せる。haven の as_factor の規則 (実験 3): default は値の昇順でラベルを
  使い、データにないラベルも水準に、重複するラベルは 1 つに。labels はラベルの順 (ファイルの順)、ラベルのない値は
  欠測。values はデータの値だけ。both は "[値] ラベル"。数の文字は `levelText` (R の as.character)。

## haven と違えるところ (差異 DB に載せる案)

- SAS の DATEAMPM: haven は日付 (日数) として読むが、SAS では日時 (秒)。rStats.js は日時。
- SAS の書式名の小文字: haven は日付と認めない (大文字だけ)。SAS では大小を区別しないので rStats.js は認める。
- SPSS の QYR・MOYR・WKYR (日付)、YMDHMS (日時)、MTIME (時間): haven は数のまま。SPSS ではこれらも日付・時刻なので
  rStats.js は変換する。
- XPT の最後の行がすべて空白の文字列: haven は詰め物と見て黙って落とす。rStats.js は (未決: 同じく落として警告か、
  rowCount を求めるか)。

## 照合

- R の台本 (experiments/io136-cases-*.R) が haven で網羅の配列のファイルを書き、haven で読んだ結果を JSON に。
  ファイルを test/fixtures/io/、JSON を test/fixtures/io-haven.json などに置き、試験が rStats.js で読んで比べる。
- POR は haven が書けない → rStats.js の試験側で合成したファイルを R に渡して read_por で読む (要: ファイルを
  コンテナに渡す方法、--network none のまま -v で)。
- XLSX は試験側の小さな生成器 (無圧縮・deflate の ZIP) で作り readxl で読む。readxl の同梱の例と Microsoft の
  Financial Sample も。
- SAS の RLE・RDC: rDataIO.js の記録にある公開のファイル (FIXTURE_PROVENANCE.md)。

## 進め方 (この順)

1. (済) inflate、同期化 (93507f6d)。
2. haven の層と低水準の手直し → 照合の仕組み (SAV・XPT・SAS7BDAT) → POR。
3. readxl の層 → 照合。
4. 入口・TSDoc・docs (API 英日・r-functions・手引き)・デモ・差異 DB・CHANGELOG。
5. 公開前: ReadStat の移植 5 ファイルの突き合わせ、Linux の試験、全体の試験。
