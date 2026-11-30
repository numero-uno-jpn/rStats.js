# R との違いのデータベース

[English](README.md) | 日本語

rStats.js と R の既知の違いは、すべてこのデータベースの項目です: 何が違うか、なぜか、R の誤りか、R やパッケージの作者に
何を報告したか、項目を確認したか。[docs/ja/differences-from-r.md](../docs/ja/differences-from-r.md) と
[英語版](../docs/differences-from-r.md) はここから 1 バイトも違わずに生成します。[STATUS.ja.md](STATUS.ja.md) (全体の状況、
[英語版](STATUS.md)) と [一覧の画面](../docs/differences/index.html) (ブラウザでの検索と絞り込み) も同じです。
**編集するのはデータベースで、文書ではありません**: 文書がデータベースの生成結果と違うと `test/differences.test.ts` が失敗します。

## 構成

| ファイル | 内容 |
|---|---|
| `entries/NN-<節>.json` | 文書の最上位の節ごとに 1 ファイル: `{ section: { en, ja }, entries: [...] }` |
| `document.json` | 文書の骨組み: 見出し・項目・表の順序と、その前の空行・段落 (言語ごと) |
| `reports.json` | R やパッケージの作者への報告と、その候補 |
| `STATUS.md`・`STATUS.ja.md` | 生成: 件数、報告、R の誤り、対応が必要なもの |
| `../docs/differences/index.html` | 生成: 一覧の画面 (データを埋め込み) |

道具は `scripts/differences.mjs` (コマンド) と `scripts/differences/` (モデル・取り込み・生成) です。

## 項目

例と各欄の意味は [英語版](README.md#an-entry) にあります。要点:

- `id`: `D` と 4 桁。使い回しません。`kind`: `item` (箇条書き。本文は `- ` で始まり続きの行も含む) か `row` (表の行)。
- `section`: 項目の上の見出し (`##` と `###`) を両言語で。`version`: 項目の属する rStats.js の版 (節か項目の「(x.y.z)」から)。
- `text`: 両言語の Markdown。文書のとおり。
- `functions`・`rFunctions`・`links`: 本文から取り出した rStats.js の関数・R の関数・リンク。
- `classification` (分類) と `classSource` (取り込み時の `section`・`keyword`・`default`、または `manual`):

| 分類 | 意味 |
|---|---|
| `r-inaccurate` | R の数値が不正確で、rStats.js の方が真の値に近い (高精度の参照値で確認) |
| `r-fails` | 値があるのに R が止まる・NA/NaN/Inf を返す・止まらない。rStats.js は値を返す |
| `r-bug` | R (またはパッケージ) の結果が誤り (疑い・確定)。rStats.js は真似ない |
| `design-choice` | rStats.js の意図的な違い (入出力、既定値、約束事、範囲、近似の代わりの厳密な方法) |
| `matched` | R の癖も含めて、意図して R に合わせたもの |
| `unsupported` | rStats.js にない R の機能 |
| `note` | 背景の説明で、それ自体は違いではない |

- `bug.verdict` (R の誤りの判定) と `bug.basis` (`confirmed`・`not-a-bug` では必須): `n/a` (該当しない)、`suspected`
  (出力からの疑い)、`confirmed` (外部によるソースの確認、作者の回答、R の修正で確定)、`not-a-bug` (意図どおり・妥当)、
  `undecided` (調査中)。`r-bug` は `n/a` になりません。`r-fails` にも判定を付けられます (内部のエラーは多くが不具合)。
- `reports`: 関わる報告の番号 (`reports.json` の側にも項目の番号)。`evidence`: リポジトリのファイル (実験・oracle・テスト)。
  `followUp`: 何かが変わったときにすること (R の修正、新しい版)。
- `review`: `unreviewed` (分類と判定は取り込み時の推定) か、`reviewed` と `by` (`user` か `claude`)・`date`・`note`。

## 報告

例は [英語版](README.md#a-report)。`status`: `candidate` (報告に値する、文案なし)、`draft` (文案あり)、`sent` (送付済み)、
`acknowledged` (受理・議論中)、`fixed` (修正済み。`fixedIn` に版)、`wont-fix` (修正しない)、`no-response` (返事なし)、
`withdrawn` (取り下げ)、`unknown` (記録がない: ユーザーに確かめる)。送付済みには `dates.sent` が要ります。

## 進め方

1. **新しい違い** (各版の作業の中で): 同じ節の既存の項目の後に、両言語で分類とともに足す (`node scripts/differences.mjs add
   --after D0890 --en-file en.md --ja-file ja.md classification=design-choice`)。節ごとのファイルと `document.json` を直接
   直してもよい。新しい節は `document.json` に見出しを、新しいファイルを足す。最後に `render`。
2. **R が誤っていそう**: 分類 `r-bug` (または `r-fails` のまま判定を付ける)、`bug.verdict` を `suspected`、証拠 (実験、導出、
   R 自身の出力どうしの矛盾)。rStats.js は正しい方法で実装し、違いを文書にする (R の誤りは真似ない)。
3. **確かめる**: Claude は R やパッケージのソースを読みません (クリーンルーム)。ユーザーが外部の読み手 (別の LLM) にソースを
   確かめさせ、言葉と数式だけで報告させます。その結論を実験のログに記録し、`bug.verdict` (`confirmed` か `not-a-bug`) と
   `basis` を付けます。
4. **報告する**: `report new --package X --title "..." channel=github`、項目と結ぶ (`link D0890 R005`)、文案と再現を
   `experiments/` に置く (`drafts`・`reproductions`)。送るのはユーザー。送ったら `report set R005 status=sent
   dates.sent=YYYY-MM-DD url=...`。
5. **追いかける**: `node scripts/differences.mjs due` が、確かめるべき報告 (送付済み・受理)、判断待ちの文案と候補、状態の
   不明な報告、報告のない R の誤りの疑いを並べます。確かめたら `report set R005 dates.lastChecked=YYYY-MM-DD response="..."`。
6. **決着**: `fixed` と `fixedIn` (項目を見直す: 修正後の R とまた照合できるか、fixture と本文)、`wont-fix` か `not-a-bug`
   (判定と本文を直す)。
7. **確認**: `set D0123 review.status=reviewed review.by=user review.date=YYYY-MM-DD` (分類や判定の訂正も同時に)。

`check` はすべてを検査します (語彙、番号、項目と報告の相互の参照、ファイル、公開されている関数名、生成物が最新か)。
`test/differences.test.ts` がこれを流します。

## コマンド

[英語版](README.md#commands) を参照してください。

## 経緯

2026-11-30 に 1.28.0 の文書から取り込みました (891 項目: 箇条書き 489、表の行 402)。取り込みの前に、日本語版の 2 項目
(tobit と betareg の「(1.18.0)」) を英語版と同じ位置に移し、1 つの表の行を英語版の順に並べ直しました (本文は変えていません)。
分類は節から、版ごとの節では語から推定しました。R の誤りに関わる項目と報告 (HANDOFF.md と実験から集めたもの) は同じ日に
Claude が確認しました。残りは未確認です。
