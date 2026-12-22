# Statistical references

The literature behind the public functions of rStats.js. The function pages of the
[API reference](https://numero-uno-jpn.github.io/rStats.js/api/) show it under "References".

- [references.json](./references.json): the bibliography, one record per work (authors, year, title, journal or
  publisher, volume, issue, pages, DOI, PMID, ISBN, links) with a short annotation in eight languages (`ja`, `en`, `de`,
  `es`, `fr`, `ko`, `pt-BR`, `zh-Hans`). Part of the records came from the bibliography of
  [ReactiveStat](https://github.com/numero-uno-jpn/ReactiveStat).
- [api-map.json](./api-map.json): for every function of the rStats-CS catalogue (spec/rstats-cs/catalog.json), the
  records that apply to it, each with its role and scope (`appliesTo`, English), and the source files that show the link
  (`evidence`); or `{"notStatistical": true}` for a function that is no statistical method.

The roles: `algorithm-or-method-source` (the work the computation follows), `theoretical-background`,
`software-lineage` (the software whose behaviour or code the function follows) and `manual`. A citation does not claim
that every option of a function is covered, nor that a work whose role is not "method source" defines the computation.

Both files are edited by hand. `test/references.test.ts` checks them: a new public function needs its entry in
api-map.json, a work is held once, every record has its eight annotations, and no link leads to GPL source code. The
pages get the section from `scripts/add-references.mjs`, after TypeDoc:

```sh
npm run docs && node scripts/add-references.mjs docs
```

The derivations recorded from papers are in experiments/papers135-chatgpt-answer.md (Passing-Bablok intervals, limits
of agreement with repeated measurements) and experiments/r005-obuchowski-paper.md (ROC variance).
