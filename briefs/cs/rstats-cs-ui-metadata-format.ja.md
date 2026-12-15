# rStats-CS UI metadata manifest 仕様メモ

## 目的

`ui-api-metadata.json` は、TypeScript の公開 API 情報と既存 rStats-CS metadata を統合し、統計アプリの設定 UI を生成するための中間 manifest である。統計的意味の完全な契約ではなく、UI Renderer が扱う構造情報を機械的に供給する。

## 生成

```sh
npm run spec:ui-metadata
```

このコマンドは公開 API inventory を再生成し、共通 UI preset と既存 function contracts を適用して manifest を生成し、JSON Schema で検証する。

生成物:

- `spec/rstats-cs/generated/public-api-inventory.json`
- `spec/rstats-cs/generated/ui-api-metadata.json`

不足・adapter 依存箇所の診断は `npm run spec:ui-gaps` で生成する。出力は `spec/rstats-cs/generated/ui-metadata-gaps.json`。この report は手作業 metadata やアプリ adapter が必要な候補を列挙する診断資料であり、意図的な generic control も含むため validation gate ではない。summary は全体だけでなく analysis / support / developer / unclassified の role 別にも集計し、利用者向け分析関数から優先的に精査できるようにする。 overload ごとに意図的に除外した control path も `excludedControls` に出力し、未生成と意図的除外を区別する。 入力引数を持たない関数は `noInputFunctions` に分類し、control 欠落として扱わない。入力引数があるのに control がない関数だけを `functionsMissingControls` として報告する。

どちらも生成物であり、入力の正本は package exports、TypeScript 宣言、`spec/rstats-cs/ui-presets.json`、catalog / function contracts である。

## manifest の構造

manifest の `package` には生成元 package の name / version を保持し、`formatVersion` は manifest schema 自体の互換性を示す。両者は独立して扱う。

### Function

各 function symbol は決定的な ID、公開 export path、subpath、宣言位置を持つ。同じ implementation symbol が複数の export path から公開される場合は一つに集約し、`apiIds` に全経路を保持する。ID は implementation source / symbol と export name に基づくため、実装ファイル移動や symbol の改名で変わり得る。role override を更新する際は generator が古い ID を検出する。

### Overload

overload ごとに引数、戻り値型、TypeScript signature、対応する contract overload を保持する。既存 contract との対応は引数の数・名前・位置が一致した場合だけ行い、overload の配列順だけでは対応付けない。

### Parameter / type shape

引数ごとに名前、位置、required、rest、TypeScript 型表記、説明、静的に評価可能な default、再帰的な型構造を保持する。

型構造は scalar、union、intersection、array、tuple、object、opaque 等に分類する。object はソースで宣言されたデータ property を中心に展開し、標準ライブラリのクラスや typed array のメソッド群を UI property として展開しない。深い再帰型は明示的に truncated とする。

TypeScript の `undefined` union は `allowsUndefined` として保持する。これは必ずしも「引数を省略できる」ことを意味しないため、parameter の required と区別する。

### Controls

`controls` は UI Renderer が直接使える path 付き制御項目である。例:

- `x`
- `options.alternative`
- `options.confLevel`
- `options.naRm`

object options は group として展開し、nested property を個別 control にする。その他の object input は object editor や専用 adapter の候補として保持する。

control には widget、label、labelSource（explicit / generated）、help、required、order、default、acceptedValues、visibleWhen / enabledWhen 等を保持できる。明示 label がない場合は path の末尾から共通辞書・camelCase 分割で読みやすい label を生成するが、これは統計的意味を確定した説明ではない。既存 UI hint があればそれを優先する。条件で非表示になった control は、引数組立て時にも値を除外し、前回入力値が残っていても呼び出しに混入しない。

overload ごとに利用できない option がある場合は、`ui-presets.json` の `controlExclusions` に function ID / overload ID / control path を指定して生成対象から除外する。generator は function ID・overload ID・path の実在を検査し、除外ルールを manifest overload の `controlExclusions` と summary の `controlExclusionRules` に記録する。たとえば `tTest` formula overload では、API が禁止する `options.paired` を表示・引数構築の対象にしない。
アプリ側のデータモデルに依存する widget、または標準 Renderer が実装していない widget は `requiresAdapter: true` を持つ。現行の明示対象は data-frame / matrix / vector-or-matrix picker、record editor、model-result picker。将来追加される未知の widget 名も、built-in widget registry に含まれなければ adapter-required として扱う。型形状そのものが unknown の control も generic JSON editor に推測委譲せず、adapter-required として閉じる。対応 adapter がない標準 DOM Renderer は該当 control を disabled にし、必要な widget 名を表示する。manifest summary の `controlsRequiringAdapter` は、この adapter 実装が必要な control 数を示す。


標準 DOM Renderer は help text を `aria-describedby` で入力要素に結び付け、必須項目には native required 属性を付ける。boolean checkbox は false も有効値なので、HTML のチェック必須にはしない。非表示 control と非表示 group 配下の control は disabled にして、ブラウザー標準の制約検証対象から外す。

## i18n と選択肢の説明

UI metadata は翻訳済み文字列そのものを唯一の識別情報にせず、必要に応じて `labelMessageId` / `helpMessageId` を保持する。locale ごとの翻訳文は独立した localization catalog に置く。関数・overload・control path・choice value の文脈を含む安定 message ID を使用し、表示名の変更で metadata の参照先が変わらないようにする。`createUiControlMessageId` / `createUiChoiceMessageId` は function ID・overload ID・path・field・型付き API value から安定 ID を組み立てる。

control の `choices` は次の情報を保持できる。

- `value`: rStats.js API にそのまま渡す厳密な scalar value
- `label` / `help`: 翻訳がない場合の fallback 表示
- `labelMessageId` / `helpMessageId`: locale resource の参照 ID

`acceptedValues` と `options` は従来どおり API value の候補として保持する。choice descriptor を指定した場合、resolver は重複 value や accepted value との不一致を拒否する。choice descriptor を追加しても argument builder が使う値は `value` であり、label や help は関数引数に混入しない。DOM Renderer は選択中の choice help を inline で表示し、入力要素の `aria-describedby` に結び付ける。

locale resource は `spec/rstats-cs/schema/ui-localization.schema.json` の catalog format 1.0.0 を使用し、catalog の `requiredMessageIds` に利用する message ID の一覧を宣言する。sample catalog は `examples/ui-generated-app/locales/catalog.json` にあり、`npm run spec:ui-locales` で schema と BCP 47 locale / 重複 locale / 必須翻訳の欠落 / 未参照 message / named placeholder 整合性を検査する。実行時 API は `createUiTranslator`、`validateUiLocalizationCatalog`、`getUiLocalizationCoverage`。Renderer は translator を注入可能で、特定の i18n library に依存しない。ICU MessageFormat が必要なアプリは `formatMessage` callback から外部 formatter を接続する。

locale fallback は要求 locale、親 locale、アプリ指定 fallback locale の順。標準 fallback は英語。最終的に翻訳が見つからない場合は control metadata の元の文字列を残す。言語切替は表示文字列だけを変え、API value と form state を変更しない。

## 情報の優先順位

1. **既存 interface control hint**: widget、label、help、group、order、条件などの明示的な UI 情報。
2. **既存 function contract**: default、acceptedValues、required、option 説明などの契約情報。
3. **共通 UI preset**: `ui-presets.json` に登録された共有型 alias と widget の対応。
4. **TSDoc の default 記述**: 明示された単純な literal default を解析し、出所を `typescript-doc` として保持する。
5. **TypeScript 構造情報**: primitive、array、tuple、object、union などから得られる一般的な widget 候補。

default の優先順位は、静的に評価できる TypeScript initializer、既存 contract default、TSDoc から抽出した literal default の順とする。TSDoc の式形式 default は `defaultExpression` として保持し、実行・評価せず初期値には使わない。TSDoc default と採用した default が異なる場合は、両方を保持し `defaultConflict` として診断する。上位情報が下位情報を補完するが、TypeScript 由来の型・引数構造を黙って変更しない。矛盾がある場合は、後続の resolver / validator で診断対象にする。

## Widget 候補と意味上の制限

widget 候補は初期描画のための一般的な規則であり、統計的意味を保証しない。たとえば `number` は数値入力欄を示唆するだけで、その値が平均・分散・自由度のどれかは決めない。

共通型 alias の UI preset は `ui-presets.json` に集約する。個別関数の Renderer 分岐を増やすのではなく、同じ意味を持つ型 alias に同じ widget / adapter を適用する。

callback、複雑な class instance、opaque object、データ列選択、formula 等は一般的な scalar control だけでは十分に表現できない場合がある。専用 widget またはアプリ側 adapter が必要なものは unknown / opaque として可視化し、推測でフォームを完成させない。

## 適用範囲

manifest は現時点では全公開 function symbol を対象に構造を抽出する。しかし、全 export がエンドユーザー向け設定 UI の対象という意味ではない。低水準数値関数、内部補助、変換関数、結果オブジェクト操作などは、後続の UI 対象分類で対象外または開発者向けと判定する。

したがって、`functionSymbols` や `generatedControls` は抽出量であって、実用的な UI 生成カバレッジそのものではない。

## 関数カタログの UI 役割分類

各 function には `uiRole` を付与する。現段階では API subpath の area に基づく機械的な一次分類であり、個別関数の最終的な UI 適性を保証するものではない。

- `analysis`: 検定、分布、時系列、回帰、記述統計、多変量、平滑化、混合モデル、因果推論、周辺平均などの統計解析領域。
- `support`: データ入出力や plot data など、統計アプリを支える領域。
- `developer`: 線形代数、数値計算、特殊関数、format、locale など低水準・補助領域。
- `unclassified`: どの規則にも該当しないもの。

利用者は `listUiFunctions(manifest, area?, role?)` で関数カタログを絞り込める。area に基づく分類が個別関数の用途と合わない場合は、`ui-presets.json` の `functionRoles` に安定 function ID と role の対応を追加できる。generator は存在しない ID や不正 role をエラーにし、override 件数を summary の `functionRoleOverrides` に記録する。全関数の role を手書きせず、共通 area 分類を基本として例外だけを補正する。


## Union 型と解析結果オブジェクトの widget 推定

共通 preset の alias は union の各 variant にも適用する。null / undefined / void 以外の全 variant に同一の widget preset がある場合、その widget を union 全体に採用する。たとえば `MatrixInput | null` は `matrix-picker` を維持する。

`MatrixInput | Sample` のように matrix と numeric vector の preset が混在する場合は `vector-or-matrix-picker` とする。これはアプリ側 adapter が必要であり、vector と matrix のどちらを受け取るかを UI 側で明示できるようにする。

また、`fit` / `object` という引数 path の型が opaque だけでなく、ソース内で定義された構造化 object の場合も `model-result-picker` を候補にする。解析結果オブジェクトの保存・選択・型整合はアプリ側 adapter の責務であり、Renderer がオブジェクトを JSON 編集可能な値とみなしてはならない。
