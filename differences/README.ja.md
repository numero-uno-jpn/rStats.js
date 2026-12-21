# R との違いのデータベース

[English](README.md) | 日本語

rStats.js と R の既知の違いは、すべてこのデータベースの項目です: 何が違うか、なぜか、R の誤りか、R やパッケージの作者に
何を報告したか、項目を確認したか。[docs/ja/differences-from-r.md](../docs/ja/differences-from-r.md) と
[英語版](../docs/differences-from-r.md) はここから表として生成します ([文書](#文書))。[STATUS.ja.md](STATUS.ja.md) (全体の状況、
[英語版](STATUS.md)) と [一覧の画面](../docs/differences/index.html) (ブラウザでの検索と絞り込み) も同じです。
**編集するのはデータベースで、文書ではありません**: 文書がデータベースの生成結果と違うと `test/differences.test.ts` が失敗します。

## 構成

| ファイル | 内容 |
|---|---|
| `entries/NN-<節>.json` | 取り込んだときの文書の最上位の節ごとに 1 ファイル: `{ section: { en, ja }, entries: [...] }` |
| `document.json` | 取り込んだときの文書の骨組み (見出し・項目・表・その間の段落)。文書は冒頭の説明、元の表の列の名前、付録 A の補足をここから取る |
| `reports.json` | R やパッケージの作者への報告と、その候補 |
| `taxonomy.json` | 分類とそれを決める規則、タグ (分野、性質とそのパターン) |
| `reports/<番号>.md`・`reports/README.md` | 生成: 報告ごとのページ (送る文面、根拠、記録) と一覧 |
| `reports/sent/<番号>-<日付>.md` | 送った文面の写し。`report submit` が固定する |
| `review/<日付>-<誰>.txt` | 確認の記録。決定 1 つにつき 1 行 (`review-apply` で適用) |
| `STATUS.md`・`STATUS.ja.md` | 生成: 件数、報告、R の誤り、対応が必要なもの |
| `../docs/differences/index.html` | 生成: 一覧の画面 (データを埋め込み) |

道具は `scripts/differences.mjs` (コマンド) と `scripts/differences/` (モデル・表・生成) です。

## 項目

例と各欄の意味は [英語版](README.md#an-entry) にあります。要点:

- `id`: `D` と 4 桁。使い回しません。`kind`: `item` (箇条書き。本文は `- ` で始まり続きの行も含む) か `row` (表の行)。
- `section`: 項目の上の見出し (`##` と `###`) を両言語で。`version`: 項目の属する rStats.js の版 (節か項目の「(x.y.z)」から)。
- `text`: 両言語の Markdown。箇条書き (`- ...`) か、元の表の行 (`| ... |`。セルは元の表の列の名前に対応)。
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

  分類は、項目のある節ではなく中身で決めます (規則は `taxonomy.json`): R が使える値を返さない (エラー、NA・NaN・Inf、
  [0, 1] の外の確率、止まらない) → `r-fails`。R の式や方法が誤っている、または欠陥のある方法で値が大きく外れる (「object
  not found」のような内部のエラーも含む) → `r-bug`。どちらも値を返し、R の方が桁を失う (丸め、緩い許容誤差、近似) →
  `r-inaccurate`。R の受け付けるものを rStats.js が拒む、約束事が違う → `design-choice`。
- `tags`: 生成物 (直接は編集しない)。規則によるタグに手の修正 `tagEdits` を加えたもの ([タグ](#タグ))。
- `bug.verdict` (R の誤りの判定) と `bug.basis` (`confirmed`・`not-a-bug` では必須): `n/a` (該当しない)、`suspected`
  (出力からの疑い)、`confirmed` (外部によるソースの確認、作者の回答、R の修正で確定)、`not-a-bug` (意図どおり・妥当)、
  `undecided` (調査中)。`r-bug` は `n/a` になりません。`r-fails` にも判定を付けられます (内部のエラーは多くが不具合)。
- `reports`: 関わる報告の番号 (`reports.json` の側にも項目の番号)。`evidence`: リポジトリのファイル (実験・oracle・テスト)。
  `followUp`: 何かが変わったときにすること (R の修正、新しい版)。
- `review`: `unreviewed` (分類と判定は取り込み時の推定) か、`reviewed` と `by` (`user` か `claude`)・`date`・`note`。

## タグ

項目を中身から探せるように、3 つの名前空間のタグを付けます。規則が各項目から計算し (`scripts/differences/tags.mjs`)、規則の
漏れや誤りは手で直します (`tag D0123 +topic:ties -area:general`。`tagEdits` に残り、規則を流し直すたびに適用されます)。

- `area:` (各項目に 1 つ以上): 項目に名前の出る rStats.js の関数の API のカテゴリ (TypeDoc の `@category`)、または名前の
  出る R の関数に対応する rStats.js の関数のカテゴリ (`docs/r-functions.md`)。どちらもなければ節の分野。ライブラリ全体の
  規則は `general`。

| 分野 | |
|---|---|
| `distributions` | 確率分布 |
| `random-numbers` | 乱数 |
| `special-functions` | 特殊関数 |
| `descriptive-statistics` | 記述統計 |
| `data-frames` | データフレーム |
| `hypothesis-tests` | 検定 |
| `multiple-comparisons` | 多重比較 |
| `effect-sizes-and-power` | 効果量・検出力・標本サイズ |
| `agreement-reliability-and-factor-analysis` | 一致度・信頼性・因子分析 |
| `linear-models-and-anova` | 線形モデルと分散分析 |
| `generalized-linear-models` | 一般化線形モデル |
| `model-selection` | モデル選択 |
| `regression` | 回帰 |
| `mixed-models` | 混合モデル |
| `survival-analysis` | 生存時間解析 |
| `meta-analysis` | メタ分析 |
| `estimated-marginal-means` | 推定周辺平均 |
| `causal-inference` | 因果推論 |
| `multivariate-analysis` | 多変量解析 |
| `time-series` | 時系列 |
| `plot-data` | 描画用のデータ |
| `linear-algebra` | 線形代数 |
| `numerical-methods` | 数値計算 |
| `formulas` | 式 |
| `general` | 全般 (ライブラリ全体) |

- `pkg:` (0 個以上): 比べている R のパッケージ。`pkg::fn()`、`docs/r-functions.md` の R の関数のパッケージ、本文のパッケージ名
  から。R 本体の base と stats は `base-r`。
- `topic:` (0 個以上): 分野を横断する性質。英語の本文へのパターンで付けます (`taxonomy.json`)。

| 性質 | |
|---|---|
| `tail` | 遠い裾と非常に小さい確率 |
| `cancellation` | 引き算や近い値による桁落ち |
| `overflow` | 倍精度の範囲を超える桁あふれ・アンダーフロー |
| `scale` | 単位への不変性: 10 や 2 の冪倍したデータ、大きな共通の値 |
| `ties` | 同順位 |
| `degenerate` | 退化した入力: 分散 0、定数、完全な当てはめ、特異行列、1 群・1 観測、空 |
| `missing` | 欠測値 (データの NA・NaN) |
| `infinite-input` | データの無限大 |
| `validation` | 入力の検査: 一方でエラー、他方で通るもの |
| `convergence` | 反復と最適化: 止まる所、最大点、初期値 |
| `random` | 乱数: R の乱数列、乱数を使う算法、シミュレーション、ブートストラップ、並べ替え |
| `exact` | 一方が近似する所での厳密な計算 (厳密な分布、有理数、double-double) |
| `large` | 大きな規模: 速さ、メモリ、大きさの上限 |
| `interface` | 入出力: 名前、引数、オプション、結果の形 |
| `output` | メッセージ、警告、表示、ラベル |
| `intervals` | 信頼区間と予測区間 |
| `p-values` | p 値と検定統計量 |
| `r-version` | R やパッケージの版による |
| `platform` | 環境による (FMA、libm、x86_64 と arm64、BLAS) |
| `lookup-table` | 定数や臨界値の表 |
| `weights` | 重み (ケース・度数・抽出) |
| `dates-calendar` | 日付と暦 |

性質や分野を足すときは `taxonomy.json` に足し (性質はパターンも)、`render` してから、付いた項目を読み (`list --tag topic:x`)、
漏れを手で直します。

## 報告

例は [英語版](README.md#a-report)。`status`: `candidate` (報告に値する、文案なし)、`draft` (文案あり)、`sent` (送付済み)、
`acknowledged` (受理・議論中)、`fixed` (修正済み。`fixedIn` に版)、`wont-fix` (修正しない)、`no-response` (返事なし)、
`withdrawn` (取り下げ)、`unknown` (記録がない: ユーザーに確かめる)。送付済みには `dates.sent` が要ります。

### 送る文面、提出、返事

送る報告には、さらに 3 つの欄があります (各欄の詳細は [英語版](README.md#the-text-to-send-the-submission-and-the-answers))。

- `bugReport`: 送る文面。件名、宛先、本文、再現 (R のコードは 1 行に 1 文。実際に流した出力は `report repro` が書く)、
  正しい値、なぜ誤りか (言葉と数式だけ。R やパッケージのソースは引用しない)、直し方の提案、深刻さ、環境、証拠。
- `submission`: `report submit` が書く提出の記録。日付、誰が、どの経路で、相手側の番号、URL、送った文面の写し
  (`reports/sent/<番号>-<日付>.md` に固定。render は書き換えず、check は存在を確かめる)。
- `correspondence`: 提出の後の返事などの記録。`report reply` が足す。

`render` は報告ごとのページ `reports/<番号>.md` (貼り付ける文面、根拠となる項目と判定と証拠、日付と返事の記録、
この後すること) と、一覧 `reports/README.md` を書きます。

報告の手順:

1. `report draft R016` で台帳から最初の `bugReport` を作る (状態は `draft`)。`reports.json` で文面を書く。
2. `report repro R016 ...` で、再現のコードを x86_64 の R 4.6.2 で流す。R 本体の報告は R-devel (`oracle/Dockerfile.rdevel`)
   でも流す。実験ファイル `experiments/reports-repro.R` は自動で作られ、クリーンルームの検査を通る。出力を読み、
   文面を実際の出力に合わせて直してから `render`。
3. ユーザーが `reports/<番号>.md` の文面を送る。送ったら `report submit R016 --on YYYY-MM-DD --channel r-bugzilla
   --ref PR#19xxx --url ...`。
4. 返事が来るたびに `report reply R016 --on YYYY-MM-DD --from maintainer --summary "..." [--url ...]`。決着したら
   その代入も一緒に (`status=fixed fixedIn=... dates.resolved=YYYY-MM-DD`)。

## 文書

`render` は docs/differences-from-r.md とその日本語版を表として書きます (`scripts/differences/tables.mjs`)。

- 冒頭の説明と読み方の後に、分類ごとの節 (`##`)。順は `r-bug`・`r-fails`・`r-inaccurate`・`design-choice`・`matched`・
  `unsupported`・`note`。
- その中に分野ごとの表 (`###`)。順は `taxonomy.json` のとおり。分野が複数ある項目は主分野 (元の節の分野をタグに持てば
  それ、なければその順で最初の分野) に置き、ほかの分野は「関連」に書きます。
- 列は番号・版・対象 (表の行なら最初のセル、箇条書きなら先頭の太字、なければ最初に出る関数)・違い (残り: 表の行は
  元の列の名前を付けたセル、箇条書きは 1 行にした本文)・関連 (ほかの分野、R のパッケージ、R の誤りの判定と報告)。行は版、
  番号の順。
- 付録 A: 元の文書で項目の間にあった補足を元の節とともに。付録 B: コードの例 (表のセルにはコードのブロックが入らない)。

アンカーは固定です: `#<分類>` と `#<分類>-<分野>` (例: `#design-choice-mixed-models`)、`#appendix-a`、`#example-b1`。
セルの中で縦線を含むコードは HTML (`<code>` と `&#124;`) で書きます。Pages を組む kramdown は、コードの中の `\|` の
バックスラッシュを残すためです。`check` は、どの項目も両方の文書にちょうど 1 行、5 つのセルで出ることを確かめます。
ほかの項目は「上の」「次の節」ではなく番号 (D0123) で参照します。

## 進め方

1. **新しい違い** (各版の作業の中で): 元の節が同じ既存の項目の後に、両言語で分類とともに足す (`node scripts/differences.mjs add
   --after D0890 --en-file en.md --ja-file ja.md classification=design-choice`)。タグを確かめる (`show` で見て、分野や性質の
   誤りは `tag` で直す)。文書では分類と分野で置き場所が決まる。最後に `render`。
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
7. **確認**: `set D0123 review.status=reviewed review.by=user review.date=YYYY-MM-DD` (分類や判定の訂正も同時に)。多くの
   項目の確認は `review/` にファイルとして書き (決定 1 つにつき 1 行: `D0123 =r-bug !suspected <根拠> +area:x -topic:y`)、
   `review-apply review/<file>.txt --by user --date YYYY-MM-DD` で適用します。すべての項目が「読んだ」になります (前に
   確認した項目はその記録のまま)。

`check` はすべてを検査します (語彙、番号、項目と報告の相互の参照、ファイル、公開されている関数名、生成物が最新か)。
`test/differences.test.ts` がこれを流します。

## コマンド

[英語版](README.md#commands) を参照してください。

## 経緯

2026-11-30 に 1.28.0 の文書から取り込みました (891 項目: 箇条書き 489、表の行 402)。取り込みの前に、日本語版の 2 項目
(tobit と betareg の「(1.18.0)」) を英語版と同じ位置に移し、1 つの表の行を英語版の順に並べ直しました (本文は変えていません)。
分類は節から、版ごとの節では語から推定しました。R の誤りに関わる項目と報告 (HANDOFF.md と実験から集めたもの) は同じ日に
Claude が確認しました。残りは未確認です。

同じ 2026-11-30 の後半に、ユーザーの依頼 (分類に一貫性がなく探しにくい) で Claude がすべての項目を読み、分類を節ではなく
上の規則で決め直し (決定 190 件、`review/2026-11-30-claude.txt`: 34 件が判定つきの `r-bug` に、ほかは `r-fails`・
`r-inaccurate`・`design-choice` の間で移動、生存時間解析の「対応していない」のうち rStats.js の選択を書いた項目は
`design-choice` に)、タグを付けました。

続いてユーザーの依頼 (文書の前半が表で後半が箇条書き) で、文書を分類と分野ごとの表に組み直しました。位置で参照していた
9 項目 (「次の節」「上の表」など) は番号での参照に、縦線を逃がしていなかった表の行 (D0129) は逃がし、D0398 から例
(付録 B1) を参照するようにしました。元の文書からの取り込みはやめました (`scripts/differences/import.mjs` は履歴の
コミット 27bc61e9 にあります)。ほかの文書から元の節へのリンクは新しいアンカーに付け替えました。
