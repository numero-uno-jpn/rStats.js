# 1.46.0 段階 (c): 入力の役割と尺度 — 設計書 (下書き、2026-12-16)

## 1. 目的と決定の要約

rStats-CS の入力契約に、データ入力の意味を機械可読に記述する。目的は、アプリが列を選ぶときに候補を絞り、levels の候補を正しく集め、入力の意味と尺度の不一致を実行前に説明できるようにすること。

- 役割 (role) は「この入力が分析で何を表すか」。
- 尺度 (scale) は「この入力の値がどのような種類か」。1 入力に複数の許容尺度を認める。
- 役割と尺度は統計的な正しさを保証するものではなく、選択候補と事前確認のための契約である。
- 1.46.0 の levels と組み合わせる。formula の data 列も、列の役割を通じて値候補を解決する。
- 意味を確認できない入力は推測で埋めず、未指定のままにする。

## 2. 今の状態 (確認できた事実)

- rStats-CS README の記載では、公開関数は 923、overload はカタログ全体で管理される。88 件は手書きの草案、残り 835 件は TypeScript 宣言と TSDoc から scaffold された契約で、意味項目は pending。
- 現行の共通型には level-value / level-list / level-list-map がある。level-list は count・meaning・valuesFrom を要求し、map の各キーは key または keysFrom で指定する。
- mapKey の appliesTo は現在 prose の文字列で、formula 列の役割を機械的に照合できない。level-list の valuesFrom は同一 overload の入力 ID または option/record のパスを表す。
- 例の契約では tTest / wilcoxTest の formula 形、survfit / coxph / lm / glm の formula 形と配列形で、同じ levels option でもキーと意味が異なる。
- rstats-ui 0.1.1 の metadata/index.json を集計すると 923 関数・1036 overload。メタデータの生成元は rStats.js 1.45.0 (tag v1.45.0、commit 100fc15e351f935fae96d81ffdeb3596dab9da3d、srcEqualsTag=true) で、入口指示書の現行公開版 1.45.1 とは一致しない。段階 (c) を実装するときは対象 rStats.js 版に合わせてメタデータを再生成し、版の異なる既存メタデータをそのまま使わない。UI control に semanticType が存在する。列を選ぶ data-frame-picker はアプリの adapter を必要とする。
- 約 5,700 欄という対象規模は入口指示書に示された見積もりであり、この下書きでは全契約を走査した実測値としては扱わない。役割付与の実数は実装時に catalog と全 overload の argument / option を走査して記録する。
- scaffold は TypeScript/TSDoc から構造情報を生成し、意味判断を必要とする欄を pending に残す。build-ui-metadata は契約を UI 用メタデータに変換する。いずれも統計的意味を自動確定する仕組みではない。

## 3. 欄・API の形

### 3.1 語彙

| ID | 日本語 | 用途 |
|---|---|---|
| response | 応答 | 目的変数・評価対象 |
| predictor | 説明変数 | 予測子。共変量より広い総称 |
| covariate | 共変量 | 調整に使う説明変数 |
| group | 群 | 群分け・処置群・比較群 |
| time | 時間 | 観察時点・追跡時間・開始/終了時刻 |
| event | イベント | 発生・打ち切り・イベント状態 |
| strata | 層 | 層別化・層ごとの基準過程 |
| subject | 対象者 | 個体・患者・被験者の識別子 |
| cluster | クラスター | 相関をまとめる集団の識別子 |
| weight | 重み | 観測・標本・研究の重み |
| offset | オフセット | 線形予測子に既知量として加える値 |
| exposure | 曝露量 | 観察時間・分母・曝露量 |
| frequency | 度数 | 集計済み度数・反復数 |
| success-count | 成功数 | 二項データの成功数 |
| failure-count | 失敗数 | 二項データの失敗数 |

| ID | 日本語 | 判定の目安 |
|---|---|---|
| continuous | 連続 | 実数値として扱う量 |
| ordinal | 順序 | 順序に意味があり、間隔は仮定しない値 |
| binary | 2 値 | 2 種類の状態・カテゴリ |
| count | カウント | 0 以上の整数の度数・回数 |
| nominal | 名義 | 順序を持たないカテゴリ |
| survival-time | 生存時間 | 非負の時間・期間。単なる連続尺度と区別する |

### 3.2 契約の追加項目

argument と option に、必要なものだけ次の項目を追加する。role は単一の主たる役割、scales は許容する尺度の集合とする。条件によって変わる場合は overload を分けるか、条件付きの複数候補を宣言する。

    {
      "id": "status",
      "type": "typescript-type",
      "dataRole": "event",
      "acceptedScales": ["binary", "nominal"],
      "provenance": { "dataRole": "human", "acceptedScales": "human" }
    }

複数の役割が同時に成立する入力は、無理に一つに押し込まず、必要性が確認された場合に限り dataRoles 配列への拡張を検討する。初版は主役割を一つに限定し、例えば subject ID と cluster ID が同一列であることはアプリ側で同一列を複数欄に割り当てることで表す。

common-types.json の types に semantic type data-role と data-scale を追加し、acceptedValues に上表の ID を登録する。function.schema.json の $defs.argument / $defs.option に dataRole と acceptedScales を追加する。JSON Schema は別ファイルの common-types.json の acceptedValues を動的参照できないため、spec:validate の bootstrap 検査で ID が各共通型の acceptedValues に存在することを照合する。acceptedScales は 1 件以上の一意な配列とする。さらに $defs.mapKey に任意の role (data-role) を追加し、$defs.overload に columnRoles を追加する。role は keysFrom が data 引数を指す formula 用 mapKey でのみ許可し、columnRoles は formula を受ける overload にだけ置く。columnRoles.selector は formula-side (left / right)、formula-term-column (right)、formula-call-argument (許可した call 名と 1-based position) の有限な union とし、schema と bootstrap 検査で構造・参照先を検証する。未知の ID、空配列、重複、許可されない位置での使用は spec:validate で拒否する。

### 3.3 formula 列と levels の接続

formula 文字列自体には role / scale を付けない。formula overload の data 引数に対し、formula の位置・関数固有の構文から役割が定まる列のルールを追加する。

    "columnRoles": [
      { "selector": { "kind": "formula-call-argument", "call": "Surv", "position": 1 },
        "role": "time", "acceptedScales": ["survival-time", "continuous"] },
      { "selector": { "kind": "formula-call-argument", "call": "Surv", "position": 2 },
        "role": "event", "acceptedScales": ["binary", "nominal"] },
      { "selector": { "kind": "formula-call-argument", "call": "strata", "position": 1 },
        "role": "strata", "acceptedScales": ["nominal", "ordinal"] }
    ]

tTest の y ~ g のような単純な応答・群の式は、別の overload で次のように表す。

    "columnRoles": [
      { "selector": { "kind": "formula-side", "side": "left" },
        "role": "response", "acceptedScales": ["continuous"] },
      { "selector": { "kind": "formula-term-column", "side": "right" },
        "role": "group", "acceptedScales": ["binary", "nominal", "ordinal"] }
    ]

上記の尺度は例示した関数・overload 固有の許容値であり、role 共通の既定値ではない。

selector は次の有限な discriminated union として schema に定義する。formula-side は左辺 / 右辺の単純な列参照だけ、formula-term-column は右辺の単純な列項だけ、formula-call-argument は許可リストに載せた関数呼び出しの位置引数だけを対象とする。例えば tTest の y ~ g は左辺 y=response、右辺の単純列 g=group とし、coxph の Surv(time, status) は Surv の第 1 / 第 2 引数を time / event とする。Surv(...) 全体を 1 列として response に割り当てない。各 selector の call 名・position・side は schema で検査し、任意の式評価や汎用 parser の全機能を約束しない。変換式、交互作用、関数呼び出しの内部、複合応答など列対応を一意に確定できない項は未判定として残す。

mapKey に role を追加し、formula の keysFrom: "data" と併用する。重要: common-types.json の level-list の定義では、key が data-frame column を指す場合 valuesFrom は省略する仕様である。したがって data 引数を valuesFrom に指定しない。role と columnRoles の selector が、その key に対応する列を決め、UI はその列の異なる非欠測値を候補にする。

    {
      "keysFrom": "data",
      "role": "group",
      "type": "level-list",
      "typeParameters": {
        "count": 2,
        "meaning": "reference-first"
      }
    }

mapKey の role は keysFrom が data-frame を指す場合に限り許可し、columnRoles の role と一致させる。複数列が同じ role を持つ場合は、その role の全列に同じ levels 規則を適用する。対応する columnRoles が 0 件または曖昧な場合は key 候補を推定しない。従来の appliesTo は移行期間中に残せるが、role があるキーでは説明文としてのみ扱い、機械判定に使わない。配列引数や record のキーでは従来どおり key / keysFrom と valuesFrom の入力 ID を使う。

## 4. どの関数・どの入力に付けるか

- 全 923 関数を対象に候補を抽出するが、全欄を一律に埋めない。データそのもの、またはデータ列名を受ける argument / option のみが対象。
- 配列形では、引数の意味が契約・TSDoc・公開ヘルプから明らかなときに付与する。tTest の x / y は各 overload で応答データとして扱う場合に response とする。coxph の time / status / strata / cluster は、それぞれ time / event / strata / cluster。データ列ではない数値配列や行列の欄は、列選択フィルターの対象とせず、必要な場合だけ欄自体に role / scale を付ける。
- formula 形では data 引数そのものを covariate とみなさず、columnRoles によって式の列を分類する。tTest の y ~ g では y=response (continuous)、g=group (binary / nominal / ordinal)。survfit / coxph の Surv(time, status) では time=time、status=event、strata(...) は strata。
- lm / glm の formula 形では左辺を response、右辺の数値・因子項を predictor とし、交互作用・変換項の列への展開が確実でない場合は未判定にする。
- glm の binomial 応答は family と overload により尺度が異なる。行列形の y が binomial / quasibinomial の二列 successes/failures 形式なら、列ごとに success-count / failure-count の役割、count 尺度を候補にする。levels.y を使うラベルベクトルなら response / binary または nominal とする。family・入力形が確定できない段階では付与しない。
- chisqTest の factors overload は x / y を nominal または ordinal とし、counts overload の x は度数表として frequency と count の扱いを検討する。表の意味が不明なときは付与しない。
- 役割・尺度の根拠は、契約の overload、引数説明、TSDoc、公開ヘルプのいずれかに結び付ける。関数名だけから推測しない。
- 同じ関数名でも overload ごとに入力の意味が違う場合は、overload ごとに別の宣言を持つ。

## 5. 埋め方と確認

1. 機械: TypeScript の型から配列 / 数値 / 文字列 / DataFrame / 列名参照の候補を抽出し、TSDoc と既存契約の明示語を索引化する。これは候補抽出に限り、role / scale を自動確定しない。
2. 既存契約: 88 草案と levels の keys / typeParameters / descriptions を最優先の候補とし、overload ごとに整合を確認する。
3. LLM: repo 内の宣言・TSDoc・契約だけを入力に、role / scales / 根拠箇所の候補を作る。候補には確信度ではなく根拠の引用位置を必須にする。ソースコードの意味推測や関数名だけの分類は禁止。
4. 手書き: 意味の曖昧な候補、複数 role、family による条件差、formula 構文の例外だけをレビューして確定する。
5. dataRole / acceptedScales / columnRoles は意味判断を含むため、初回の出所は human または llm とする。TypeScript の型から分かるのは候補の形 (数値配列・DataFrame 等) までであり、意味の role / scale を provenance: typescript として確定しない。型由来の候補は内部レポートに分離する。既存 scaffold の規則どおり verified は対応する rStats.js API を実行して確認した場合に限る。公開ヘルプ・契約の根拠位置と確認した overload は別途記録する。
6. 集計レポートに、関数数・overload 数・対象入力数・role / scale の付与数・未分類数・根拠なし候補数を出す。5,700 欄すべてを人手で確認する計画にはしない。
7. 既存の scaffold が人手・LLM 値を保護する規則を壊さない。scaffold --check で差分が出る場合は、追加項目の再生成ルールと provenance を先に整える。

## 6. rstats-ui での使い方

- build-ui-metadata は dataRole / acceptedScales / columnRoles を overload の control metadata に引き継ぐ。rstats-ui の src/types.ts と metadata schema に semanticRole / acceptedScales / columnRoles を追加する。control には既存 semanticType と別に semanticRole と acceptedScales を持たせる。既存 semanticType は TypeScript shape から選んだ widget / 型分類であり、測定尺度に転用しない。acceptedScales が未指定の場合は「すべての尺度を受け入れる」ではなく「尺度情報なし」と扱い、列を尺度で絞らない。metadata/index.json が示す rStats.js の版情報を維持し、rStats.js 1.45.1 対応メタデータを別途生成する。
- data-frame-picker adapter は列名候補に対し role / scale のフィルターを適用する。列の尺度が不明なら候補から除外せず「未確認」として表示し、利用者が選べるようにする。
- formula editor は formula を解析できた列だけに役割ラベルを付ける。解析できない項は自由入力のままにし、誤った役割を断定しない。
- level-pair-picker / level-order-picker は、配列入力では valuesFrom の argument / option を参照し、formula では keysFrom の data と role が一致する列から異なる非欠測値を取得する。
- 2 値の候補は自動で control / case 等を決めない。既存 levels 設計どおり 0/1・TRUE/FALSE の既定規則以外は利用者に選択させる。
- 選択候補の値は元の型を保持し、画面表示文字列と API に渡す値を混同しない。

## 7. 試験 (R なし)

- schema: role / scale の既知 ID、未知 ID、重複、空配列、誤った overload 位置、formula 以外での columnRoles、data-frame 以外の keysFrom + role を検査する。
- scaffold: 同じ入力から同じ候補・provenance が再生成されること、human / llm / verified の値を上書きしないこと、--check が clean であること。
- role/scale: response に nominal を許す例、time に survival-time を許す例、weight に nominal を拒否する例など、契約の宣言どおりの候補フィルターを確認する。
- formula: y ~ g、Surv(time, status) ~ x、strata(group) など公開契約にある式と、変換式・交互作用・不明項を含む式を用意する。解析不能なものは未判定となることを確認する。
- levels: 配列・option では valuesFrom、formula column では keysFrom + role + columnRoles がそれぞれ正しい候補を返すこと。欠測、空文字、同じ表示名の異なる型、重複水準を確認する。
- UI: 8 言語でラベルと説明が欠落しないこと、候補なし・尺度未確認・役割未確定を区別すること、キーボード操作とスクリーンリーダー向け説明を確認する。

## 8. 影響と大きさ

- 変更候補: common-types.json、schema/common-types.schema.json、schema/function.schema.json、schema/ui-api-metadata.schema.json、function contract JSON、scripts/rstats-cs/scaffold.mjs、scripts/rstats-cs/build-ui-metadata.mjs、ui-presets.json、rstats-ui の types / metadata builder / adapter / locale。
- rStats.js の計算実装・公開関数の引数・戻り値は変更しない。契約と UI メタデータだけの追加である。
- 既存の spec:validate、scaffold --check、check-exports、metadata gaps、rstats-ui の typecheck / unit / browser tests に加え、役割フィルターの回帰試験を行う。
- まず全件の候補レポートを作り、次に手書き草案と代表的な式の関数で schema / UI の縦切りを完成させ、最後に対象範囲を広げる。

## 9. 段階の分け方

1. 語彙と schema / common-types を追加し、既存ファイルに影響しない検査を作る。
2. argument / option の直接入力の role / scales を代表関数に付与する。
3. formula の columnRoles と mapKey.role / valuesFrom の関係を実装し、L4 を解決する。
4. 全契約から候補を生成し、LLM 候補を根拠付きで作り、人手レビューを必要箇所に限定する。
5. rstats-ui のメタデータ伝播と列フィルターを追加する。
6. level-pair-picker / level-order-picker を接続し、8 言語・アクセシビリティを確認する。
7. 全契約を validate し、coverage report と未確定一覧を公開する。

## 10. Choices

| ID | 推奨 | 他の案 | 理由 |
|---|---|---|---|
| R1 role の形 | 単一 dataRole | dataRoles 配列 | 初版の曖昧さを抑え、同じ列の複数用途は欄への再割当てで表す |
| R2 scale の形 | acceptedScales 配列 | scale 単一値 | 関数の入力が複数の尺度を受ける場合を表現できる |
| R3 formula の表現 | overload の columnRoles + selector を有限な AST selector で定義 | formula 全文を解析して推定 | 関数が明示した構文だけを安全に分類できる |
| R4 L4 valuesFrom | formula の列キーでは valuesFrom を省略し、mapKey.role + columnRoles で列を特定 | valuesFrom に data 引数や role ID を指定 | common-types の現行定義と既存の valuesFrom の入力 ID という意味を保つ |
| R5 appliesTo | role 導入後は説明文に限定 | prose を機械解析 | 自然言語の解釈に依存しない |
| R6 未確定値 | unknown のまま選択可能 | 推測した尺度で除外 | 不確かな分類で必要な列を隠さない |
| R7 自動付与 | 機械候補 + LLM + 根拠レビュー | 全欄手書き | 約 5,700 欄の規模に対応しつつ誤分類を抑える |
| R8 バージョン | additive な 1.46.0 契約拡張 | 既存 UI の暗黙推定 | 既存利用者への影響を限定する |

