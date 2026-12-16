GitHub のリポジトリ numero-uno-jpn/rStats.js で、1.46.0 の段階 (c)・(d) の仕様の側の実装をお願いします。前に書いていただいた設計書 (役割と尺度・preflight) の実装です。

- ブランチ: chatgpt/levels-146-spec (土台のコミット 62b46fcabd1004566a8af6d5db1566a63a93d134)
- 入口の指示書: briefs/levels/chatgpt-spec-cd.ja.md (まず全文を読んでください)。入力の一覧は experiments/levels146/11-cd/ にあります。
- 区切り A (仕組み) → B (役割と尺度、全関数) → C (判定式、全 2597 件) の順に進め、区切りごと (B と C は分野ごとでも可) に push してください。私が検査を流して、結果を同じブランチの experiments/levels146/11-cd/check-<番号>.md に書きます。
- 書き込んでよい場所は、指示書の 0 節にある所だけです (契約の JSON の spec/rstats-cs/functions/** は書かず、overlays に書く)。報告はチャットではなく experiments/levels146/11-cd/chatgpt-report.md に書き、チャットには push した HEAD の SHA だけを書いてください。PR は作らず、main やほかのブランチには push しないでください。
- クリーンルーム開発が必須です。R・R のパッケージ・GPL のソースを読まない・思い出して書かない・写さないでください (関数の本体の表示・ミラー・引用も)。使ってよいのは、公開のヘルプ・論文・この repo と numero-uno-jpn/rstats-ui の中身だけです。ウェブ検索を関数名だけで行わず、ソースの抜粋が見えたら使わずに報告してください。報告の各節の最後にクリーンルームの確認を書いてください。
