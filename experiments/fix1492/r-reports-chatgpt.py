# Writes the two requests to the outside reader (ChatGPT) about the report candidates R085 to R128.
import json
R=[r for r in json.load(open('differences/reports.json',encoding='utf-8')) if int(r['id'][1:])>=85]
HEAD='''- 差出人: macmini.local / rStats.js
- 宛先: ChatGPT / R のソースの読み手

前の会話の記憶 (ブランチ名・担当・作業) は使わず、この依頼だけを読んで答えてください。

# 依頼 {k}/2: {what}の誤りと思われる {n} 件の裏取り

統計ライブラリ rStats.js を R の出力と比べる中で、R の側の誤りと思われるものが見つかりました。作者に報告する前に、公開されているソース・NEWS・報告の記録を読んで、下の 1 件ずつについて教えてください。**私の説明が間違っている可能性もあります。**賛成する前に、反対の証拠を探してください。

## 必ず守ること (クリーンルーム)
rStats.js の開発側は、R と GPL のソースを読まない決まりです。答えは言葉と数式だけで書いてください。
- コードを書かない。疑似コードや、直し方のコードも書かない
- ソースの文面とコメントを引用しない
- 内部の関数名・変数名を出さない。公開の関数名と引数名はよい
- 読んでいないことは「未確認」、推測は「推測」と書く

## 1 件ごとに答えること
1. **判定**: 誤り / 意図した仕様 / 説明が間違い / 判断できない。理由を 1〜3 文で
2. **原因**: どの計算がどう違うか。正しい式と、いまの式を数式で
3. **既存の報告と修正**: 同じ報告 (Bugzilla・メーリングリスト・GitHub の Issue) の URL、開発版で修正済みならその版か日付
4. **読んだ版**: ソースの版と日付。CRAN の最新版でなければ、そう書く
5. **報告先**: いまの正しい報告先

件数が多いので、短くてかまいません。途中で終わるときは、どこまで済んだかを書いてください。

## 答えの置き場所
答えは、**この Issue へのコメント**に書いてください。長ければ、いくつかのコメントに分けてください。コメントの先頭に「- 差出人: ChatGPT / R のソースの読み手」と書き、最後のコメントに、上の「必ず守ること」を守ったかを書いてください。ファイル・ブランチ・Pull request は作らず、Issue は open のままにしてください。答えは、こちらで R の出力と照らしてから使います。

## 候補
番号は、こちらの管理番号です。要約は英語です。
'''
for k,(what,keep) in {1:('R 本体',lambda r:r['package']=='R (stats)'),2:('R のパッケージ',lambda r:r['package']!='R (stats)')}.items():
    L=[r for r in R if keep(r)]
    s=HEAD.replace('{k}',str(k)).replace('{what}',what).replace('{n}',str(len(L)))
    for r in L: s+=f"\n### {r['id']} {r['package']}: {r.get('component') or 'poisson.test'}\n{r['summary']}\n"
    open(f'experiments/fix1492/r-reports-chatgpt-request-{k}.md','w',encoding='utf-8').write(s); print(k,len(L),len(s))

# Sent as issues of numero-uno-jpn/claude-code-work, where the answers come as comments.
