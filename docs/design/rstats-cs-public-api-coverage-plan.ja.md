# rStats-CS 公開 API 全体の仕様カバレッジ完全化計画

対象ブランチ: `docs/rstats-common-spec-plan`
作成日: 2026-12-14
状態: 計画。実装・網羅調査は未着手。

## 1. 目的

rStats.js の公開 API 全体について、公開面の取りこぼしがなく、各 API 要素から対応する仕様・型定義・検証根拠へ追跡できる状態を作る。

ここでいう「完全」は、単に仕様ファイル数を増やすことではない。次の条件を同時に満たすこととする。

1. package が公開する全 entry point と export 条件を漏れなく列挙している。
2. 各 entry point の公開 export を、関数・クラス・定数等の種別を区別して台帳化している。
3. 関数は全 overload を個別に識別し、引数・戻り値・オプションの違いを保持している。
4. 同名 export、再 export、alias、複数 entry point からの公開を区別し、名前だけの照合でカバレッジを誤認しない。
5. 各対象 API が仕様に対応しているか、対象外ならその理由が明示されている。
6. 仕様の各重要な振る舞いが、宣言・実装・テスト・fixture・oracle 等の根拠に追跡できる。根拠がない事項は未確認として残す。
7. 新しい公開 API の追加や export の変更で、仕様カバレッジの欠落が自動検出される。

公開 API を網羅することと、全仕様の統計的正しさを証明することは別の達成条件として管理する。

## 2. 現状と既知の制約

現在の `scripts/rstats-cs/report-coverage.mjs` は、`package.json` の export map にある型宣言エントリを起点に TypeScript Compiler API で callable な value export を集計し、カタログ名と照合する静的レポートである。

現方式には、完全性の判定に使うには不足がある。

- API を関数名の集合として扱うため、同名関数が複数の entry point に存在する場合に区別できない。
- 関数以外の公開 value export、class、enum、namespace、公開型 export を網羅する台帳ではない。
- overload は callable export の存在としてしか扱われず、overload ごとの仕様対応を判定しない。
- package export 条件の解決、再 export の由来、alias、型のみの export と実行時 export の区別が十分に表現されていない。
- catalog に存在する名前がどこか一つの entry point に存在すれば一致扱いになり得る。
- 仕様の有無と、仕様条項が実装・テストで裏付けられているかを区別できない。

現時点の catalog は50関数の draft である。これは公開 API 全体を収録済みという意味ではない。既存レポートの実行結果も未確認であり、現時点で公開 API 総数や不足数を断定しない。

## 3. カバレッジ対象の定義

### 3.1 公開面

第一の根拠は、公開パッケージの利用者が通常の import / package subpath import で到達できる export とする。

- `package.json` の全 export key（`.`、各 subpath、条件付き export を含む）。
- 各 export の `types` / `import` / `default` 等の条件分岐と、その対応関係。
- 型宣言から解決される公開 symbol と、実行時 entry point から公開される value。
- 再 export、barrel export、alias、同一 symbol の複数経路での公開。
- package の型宣言が公開する関数 overload、class、interface、type alias、enum、namespace、定数等。

内部実装ファイルに存在するだけで package export から到達できない symbol は、原則として公開 API に数えない。ただし、公開 declaration が内部型を参照している場合は、その型が利用者に見える契約の一部かを別途記録する。

### 3.2 API 要素の分類

台帳では少なくとも次の種別を分ける。

- callable function: 関数 export。overload signature ごとに子要素を作る。
- class / constructor: constructor、公開 instance method、static method、公開 property を区別する。
- enum / runtime object: 実行時に公開される値と、その型側の宣言を対応付ける。
- constant / variable: 公開 value、型、値の意味を記録する。
- type-only export: interface、type alias、型パラメータ、union / discriminated union 等。
- namespace / module: 公開 namespace とその配下の要素。
- alias / re-export: 元 symbol と公開名・entry point の関係。

単なる型補助情報と、独立した利用者向け API 契約は区別する。対象外にする要素は黙って除外せず、分類と除外理由を台帳に残す。

### 3.3 関数仕様の単位

関数仕様の照合キーを関数名だけにしない。少なくとも次の複合キーを用いる。

- package subpath / entry point
- 公開 export 名
- 解決後 symbol の識別情報（宣言ファイル・宣言位置等）
- overload signature ID（引数名・順序・optional/rest・型・戻り値を含む署名に対応）

同じ実装 symbol が複数の entry point から公開される場合、公開経路を別々に記録しつつ、意味上同一の契約を共有できるようにする。alias は公開名を保持し、同一性を自動推測しない。

## 4. 実施フェーズ

### Phase 0 — 基準点の固定と現状把握

- 対象 branch / commit、package version、package export map、TypeScript 設定を記録する。
- 既存の50仕様と153 common types を基準データとして保存する。
- 現行 coverage script の入力・出力・既知の限界を明記する。
- 実際の公開面を調査するまでは、API 総数・不足数を推測で記載しない。

成果物: baseline snapshot、既知の制約一覧。

### Phase 1 — 公開 export graph の完全な抽出

- package export map を全 entry point・全条件について解析する。
- 型宣言側と実行時側の entry point を対応付ける。対応付け不能・解決不能な export はエラーとして報告する。
- TypeScript Compiler API で公開 symbol を再帰的に解決し、alias 元・公開名・entry point を保持する。
- value export と type export を分け、関数以外の export も列挙する。
- export 条件の分岐ごとに到達可能な declaration / runtime module を確認する。
- `exports` 以外に package の公開性を左右する `types`、`main`、`module`、`typesVersions` 等が現状どう使われているか調査し、必要なら対象範囲に含める。実際に公開されていない legacy field を無条件に追加しない。

成果物: export graph と全公開 API inventory（機械可読 JSON）。

完了条件: package export map の各公開経路が inventory に存在し、未解決経路がゼロ、または理由付き例外として明示される。

### Phase 2 — API 要素・overload の正規化

- 公開 export を前節の種別に分類する。
- 関数の全 overload を Compiler API から抽出し、署名ごとに安定した ID を割り当てる。
- generic parameter、optional / rest parameter、union、tuple、callback、nested options、戻り値の差を保持する。
- class / enum / constant / type-only export の構造を台帳に格納する。
- 同名 export、alias、重複公開、型のみ・実行時のみの差を解消せずに明示する。
- compiler が安全に正規化できない型は文字列へ潰さず、未対応型構造として診断する。

成果物: 正規化 API inventory、分類規則、抽出不能項目一覧。

完了条件: 全公開 export に種別と識別子があり、全 callable function に overload 一覧がある。未分類・抽出不能はゼロ、または個別の例外理由がある。

### Phase 3 — 仕様モデルと coverage key の確立

- 現行 function contract schema を調べ、entry point・公開名・symbol・overload との対応を記録できるか確認する。
- 既存 schema を壊さない additive な方法で、公開 API 識別子と署名対応を表現する。
- 1つの意味的契約を複数 export path が共有する場合の canonical contract と alias mapping を定義する。
- 関数以外の公開要素は、function contract に無理に押し込まず、型仕様・value specification 等の適切な契約形式を設計する。
- API 要素を「covered」「partially covered」「uncovered」「excluded with rationale」「unresolved」に分類する。
- 仕様が存在するだけで covered と判定しない。宣言上の署名一致と意味的挙動の記述状況を別の軸にする。

成果物: coverage key 仕様、契約対応表、必要な schema 拡張案。

完了条件: inventory の全要素が一意に coverage 状態を持ち、名前一致だけによる誤った covered 判定がない。

### Phase 4 — 公開 API 全体のギャップ分析

- 全 API inventory と既存 catalog を複合キーで照合する。
- 未収録関数、未収録 overload、型・定数・class 等の未収録項目を一覧化する。
- 仕様はあるが宣言・overload がずれている項目を別一覧にする。
- 同じ関数名でも entry point ごとに署名や公開条件が異なる場合を検出する。
- 対象外とする API は理由を明記し、除外基準に一貫性があるかレビューする。
- 優先順位を、利用頻度・基礎性・他 API からの依存・統計的リスク・実装規模に基づいて付ける。件数やファイル名だけで優先度を決めない。

成果物: 全公開 API coverage matrix、gap report、優先順位付き backlog。

完了条件: 公開 API 全体の分母と未対応項目が確定し、すべての欠落に担当可能な作業単位が割り当てられている。

### Phase 5 — 仕様の作成・拡張

- 未収録 API を entry point / area 単位で追加する。
- 既存仕様は新しい overload や公開経路を追記し、重複仕様を増やさない。
- 公開宣言、TSDoc、実装、テスト、fixture、oracle、既存ドキュメントの順に根拠を調べ、観測可能な振る舞いを記述する。
- 引数・戻り値だけでなく、既定値、入力制約、欠損値、NaN / Infinity、境界、例外、警告、ベクトル化、精度・数値安定性を API ごとに確認する。
- 統計的意味と現行実装の挙動が食い違う場合、両者を区別して記録する。仕様整備を理由に runtime behavior を無断変更しない。
- cleanroom 方針を維持し、第三者実装のコードや著作権で保護される表現を転記・言い換えしない。
- 根拠が不足する事項は推測で埋めず、未確認として残す。

成果物: 全対象 API の draft contract、type/value contracts、根拠参照。

完了条件: uncovered がゼロ。除外項目は理由付き。未確認事項は仕様中で明示されている。

### Phase 6 — 仕様条項と検証資産の対応付け

- 仕様を条項単位に分解し、宣言・実装・test・fixture・oracle のどれが何を裏付けるか対応付ける。
- テスト参照があるだけで条項を検証済みと扱わない。
- 条項ごとに evidence status（例: documented / statically checked / test-linked / oracle-checked / manually reviewed / unresolved）を管理する。
- 数値例や境界値の不足を列挙し、必要なテストケース・fixture・oracle の追加案を作る。
- 数学的な定義・既定手法・自由度・tail・区間・欠損値規則等は、統計的レビュー対象として明示する。

成果物: clause-to-evidence matrix、検証不足一覧。

完了条件: 全仕様条項が証拠状態を持ち、根拠なしの verified 表示がない。

### Phase 7 — 自動検査・CI ゲート

- coverage inventory の再生成が決定的であることを確認する。
- 公開 export の追加・削除・rename・signature 変更で coverage report が差分を検出する。
- 未対応の公開 API がある場合に CI が失敗するモードを導入する。ただし、移行中は既存 backlog を明示した baseline allowlist を使い、恒久的な無視リストにしない。
- export graph の解決不能、未分類 export、重複 ID、孤立した contract mapping、overload 欠落を fail-closed で検出する。
- schema validation、TypeScript declaration consistency、coverage checks、条項参照チェックを独立した検査として実行する。
- レポートに分母・分子・対象外数・未解決数・未確認数を明示する。

成果物: coverage validator、CI job、coverage summary。

完了条件: 公開 API の変更が仕様台帳に反映されない場合、CI で検出できる。

## 5. 最終的な完了基準

次のすべてを満たした場合に「公開 API 仕様カバレッジ完全」と報告する。

| 指標 | 完了条件 |
|---|---|
| 公開経路 | package の全公開 export path / condition を抽出済み |
| export inventory | 全 export が分類済み。未解決はゼロ |
| function overload | 全 overload が台帳化され、仕様と対応 |
| 非関数 API | class / type / enum / constant 等を契約化、または根拠付きで対象外 |
| 仕様対応 | uncovered = 0、unresolved = 0 |
| 署名対応 | 公開 declaration と contract の引数・戻り値・overload が整合 |
| 条項根拠 | 全条項に evidence status があり、verified の根拠が明示 |
| 自動化 | 公開 API 変更時の coverage regression を CI が検出 |

この基準は「すべての仕様が数値的に正しい」ことを自動的に意味しない。統計的妥当性、oracle 一致、実行時の境界挙動は別途検証し、確認済み範囲を正確に表示する。

## 6. 作業上の制約・非目標

- この文書は計画であり、API inventory の完全性や coverage の達成を宣言するものではない。
- Phase ごとに成果物と未解決事項を記録し、推測で完了扱いにしない。
- 既存 runtime API の変更・削除・rename は行わない。仕様カバレッジ作業は原則として additive とする。
- 既存の50 draft と153 common types は初期資産として再利用するが、内容の正しさを無条件に前提としない。
- main への統合や PR 作成は別途指示がない限り行わない。
- 実行検証を省略する場合は、静的な調査結果と実行済み検証を明確に分けて記録する。

## 7. 推奨する実施順序

最初に Phase 0〜2 を連続して実施し、公開 API の分母を確定する。その後 Phase 3〜4 で coverage model とギャップ一覧を固める。API の分母と仕様対応ルールが確定する前に、大量の関数仕様を追加しない。続いて Phase 5〜6 で仕様と根拠を整備し、最後に Phase 7 で CI に固定する。

この順序により、仕様を先に増やしてから公開 API の未収録が大量に見つかる手戻りと、同名 export の誤照合を避ける。


## 8. 実装進捗（2026-12-14）

### 実装したもの
- Phase 0: package version 1.44.3、18 entry points、export map、root entry の範囲を静的に確認し、`docs/design/rstats-cs-public-api-inventory.ja.md` に基準を記録した。
- Phase 1: `scripts/rstats-cs/build-api-inventory.mjs` を追加。全 export 条件を走査し、Compiler API により公開名、alias 解決、declaration kind、value/type export、call signatures、class constructor / direct public members を JSON 化する。
- Phase 2: inventory に entry point 別 export path、symbol key、overload signature、generic parameter、rest / optional、型文字列を保持。type/interface の union / intersection、array / tuple、properties、index signature 等の形状と、function signature / public type 間の参照依存 graph も抽出する。
- Phase 3: `scripts/rstats-cs/report-public-api-coverage.mjs` を追加。function contract を implementation source + symbol + public export name で厳密照合し、overload 数を比較する。non-function exports と orphan contracts を独立した gap として列挙し、型 export を function signature support / other public type dependency / standalone に分類する。
- `npm run spec:inventory` と `npm run spec:coverage` を package scripts に追加し、README に使い方と status の意味を追記した。
- 専用 GitHub Actions workflow `.github/workflows/public-api-inventory.yml` を追加し、inventory / coverage report を artifact として出力する構成にした。

### 未完了・実行待ち
- 初回 workflow 実行では TypeScript 7.0.2 は JavaScript Compiler API 自体を同梱しないため、`ts.sys` だけでなく `ScriptTarget` / `createProgram` も取得できず停止した。これは TypeScript 7.0 の仕様である。Microsoft が提供する `@typescript/typescript6` 互換パッケージを開発依存に追加し、inventory / export checker は同パッケージの TypeScript 6 API を使うように変更した。明示的 CompilerHost は維持し、`ts.sys` に依存しない。
- workflow run 49206193033 で `npm ci`、inventory 作成、coverage report 作成、artifact upload が成功した。coverage gate は gap が残るため意図どおり失敗した。artifact から 18 entry points / 3,265 export paths / 2,026 distinct symbols を確認した。
- 初回集計: callable function export paths 1,500 / distinct functions 923。既存50 contract はすべて一致し、uncovered distinct functions 873（path entries 1,400）、orphan contracts 0。non-function type exports は1,765 paths / 1,103 distinct symbols。
- type export 1,002件が function signatures から参照され、2件は他の public type のみから参照、99件は standalone。TypeScript の型文字列・抽出 property shape は診断用であり、統計仕様の言語中立な定義ではない。common-types registry / function contract との意味対応は別途必要。
- class の継承メンバー、namespace 配下の再帰的な member tree、runtime export parity は現行 inventory の対象外として明示した。必要性を確認後に拡張する。
- Phase 4 の初回 gap analysis は `docs/design/rstats-cs-public-api-gap-analysis.ja.md` に記録済み。873関数の未収録 backlog を area 別に分類した。型依存の分類も追加したが、type contract mapping と runtime export parity は継続課題。Phase 0〜4 は初回 inventory / gap analysis まで実施済み。Phase 5〜7 は未完了。


### Phase 5 — 仕様の作成・拡張（初回着手）
- 初回優先分野として distribution API のうち33関数（6 family + 5 family の density / CDF / quantile）を追加した。
- Catalog は83 draft（hypothesis 4 / distributions 60 / descriptive 18 / GLM 1）、common types は179。
- `npm run spec:validate` は bootstrap / Ajv まで成功。Compiler API check では readonly array / GLM / tTest の型不一致を修正し、残った correlation options の open-string mismatch を修正した。最新 run 49208935257 で再検証待ち。
- 仕様追加はまだ全体の一部。未収録 function 840件、type contract mapping 1,103件のレビューは継続中。


### Phase 5 — 仕様の作成・拡張（継続）
- 先行の distribution 33関数に加え、`corTest` の2 overload を追加。Catalog は84 draft（hypothesis 5 / distributions 60 / descriptive 18 / GLM 1）、common types は181。
- 現在の推定 gap は839 distinct functions（公開 path 1,332件）。type exports 1,103件は dependency classification 済みだが、共通型・関数契約との完全な対応は未完了。
- run 49209756251 で inventory / schema / Compiler API / expression validation を再実行中。coverage gate は残存 gap がゼロになるまで fail-closed のまま。


### Phase 5 — 仕様の作成・拡張（第2分野）
- `corTest` に続き `fisherTest` / `chisqTest` を追加。Catalog は86 draft（hypothesis 7 / distributions 60 / descriptive 18 / GLM 1）、common types は188。
- 初回inventoryの923 distinct functionsに対して86 contractsが対応し、推定837 distinct functionsが未収録。public type exports 1,103件は利用分類済みだが、独立した言語中立型契約は未完了。
- 直近の完全検証 run 49210694490 は84 contractsで成功。86 contracts追加後の再検証は未実施。


### Phase 5 — 仕様の作成・拡張（検定ファミリー継続）
- `ksTest` と `wilcoxTest` の仕様・overload・result contracts を追加。Catalog は88 draft（hypothesis 9 / distributions 60 / descriptive 18 / GLM 1）、common types は197。
- 現在の推定 gap は835 distinct functions（公開 path 1,324件）。引き続き hypothesis / distributions の優先関数を追加する。
- 直近の完全検証 run 49211851694 は86 contractsで成功。88 contracts追加後の再検証は未実施。
