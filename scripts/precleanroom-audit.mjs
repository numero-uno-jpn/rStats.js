// The ledger of the code written while R's source could be read (2026-10-24 to 2026-11-09, before the clean room of
// CONTRIBUTING.md): for every file of src, the lines that still date from that period (git blame), the lines that
// still come from the cloud session that wrote code directly after reading R's source (its commits carry the trailer
// Claude-Session: .../session_01SEuAxZnCvKsqSE7TDvmstX), the source its header names, and the behaviour specification
// it was implemented from. Writes briefs/precleanroom-audit.json and briefs/precleanroom-audit.ja.md.
//
//   node scripts/precleanroom-audit.mjs            (the whole ledger, about two minutes)
//   node scripts/precleanroom-audit.mjs --check     (exit 1 while lines of that session remain outside the ports)
//
// Written for rStats.js.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const SESSION = "session_01SEuAxZnCvKsqSE7TDvmstX";
const FROM = Date.parse("2026-10-24T00:00:00+09:00") / 1000;
const TO = Date.parse("2026-11-10T00:00:00+09:00") / 1000;
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });

/** The commits of the cloud session that read R's source and wrote code directly */
const sessionCommits = new Set(
  git("log", "--all", "--format=%H %(trailers:key=Claude-Session,valueonly)")
    .split("\n")
    .filter((l) => l.includes(SESSION))
    .map((l) => l.split(" ")[0]),
);

/** Headers that name a port of permissively licensed code */
const PORTED = /Ported from|ported from|is a port of|port of the public-domain/;
/** The files that are ports as a whole: the cloud session's lines in them are checked against the port's source
 * instead of being rewritten (only what the source does not contain is rewritten, function by function; the record is
 * experiments/precleanroom-log.md). Other files whose header mentions a port (interp, integrate) port only a part. */
const PORT_FILES = new Set(["src/integrate/quadpack.ts", "src/special/incbet.ts", "src/special/besselJY.ts", "src/special/besselIK.ts", "src/special/psigamma.ts", "src/special/igam.ts", "src/special/erf.ts", "src/special/beta.ts"]);

function header(text) {
  const lines = text.split("\n");
  const out = [];
  for (const l of lines.slice(0, 40)) {
    if (/^\s*(\/\/|\/\*|\*)/.test(l)) out.push(l.replace(/^\s*(\/\/+|\/\*+|\*+\/?)\s?/, ""));
    else if (out.length > 0) break;
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}

function classify(h) {
  if (PORTED.test(h)) return "port";
  if (/behaviour\.md/.test(h)) return "spec";
  if (/published|textbook|paper|from the method|from the definition|documented|\((19|20)\d\d|Algorithm|et al/i.test(h)) return "published";
  return "none";
}

const files = git("ls-files", "src/*.ts").trim().split("\n");
const rows = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  const blame = git("blame", "-w", "--line-porcelain", file).split("\n");
  let lines = 0, period = 0, before = 0, session = 0, hash = "", time = 0;
  const sessionByCommit = {};
  for (const l of blame) {
    if (/^[0-9a-f]{40} /.test(l)) hash = l.slice(0, 40);
    else if (l.startsWith("author-time ")) time = Number(l.slice(12));
    else if (l.startsWith("\t")) {
      lines++;
      if (time < FROM) before++;
      else if (time < TO) period++;
      if (sessionCommits.has(hash)) {
        session++;
        sessionByCommit[hash.slice(0, 8)] = (sessionByCommit[hash.slice(0, 8)] ?? 0) + 1;
      }
    }
  }
  const created = git("log", "--diff-filter=A", "--follow", "--format=%ad", "--date=short", "--", file).trim().split("\n").pop();
  const h = header(text);
  const specs = [...new Set(h.match(/oracle\/[a-z0-9.-]+-behaviour\.md/g) ?? [])];
  rows.push({ file, created, lines, before, period, session, sessionByCommit, kind: classify(h), specs, header: h.slice(0, 400) });
}

/** The behaviour specifications written in the period: prose, with code only for API signatures and R's output */
const specRows = [];
for (const spec of git("ls-files", "oracle/*-behaviour.md").trim().split("\n")) {
  const added = git("log", "--diff-filter=A", "--format=%at %h", "--", spec).trim().split("\n").pop().split(" ");
  const at = Number(added[0]);
  if (at >= TO) continue;
  const text = readFileSync(spec, "utf8");
  const fences = [...text.matchAll(/^```(\w*)\n([\s\S]*?)^```/gm)];
  const codeLike = fences.filter(([, lang, body]) => lang !== "ts" && /(\bfor\s*\(|\bwhile\s*\(|<-\s*function|\bdo\s+\d|^\s*[A-Za-z_]+\s*\[[^\]]+\]\s*=[^=])/m.test(body));
  const role = (text.split("\n").slice(0, 12).join(" ").match(/[^.]*(read (R's|their|its) source|without reading|must not read)[^.]*\./i) ?? [""])[0].trim();
  // the implementations from it, and whether the specification was committed before their first commit in the period
  const impl = rows.filter((r) => r.specs.includes(spec)).map((r) => {
    const first = git("log", "--reverse", `--since=${FROM}`, "--format=%at", "--", r.file).trim().split("\n")[0];
    return { file: r.file, specFirst: at <= Number(first) };
  });
  specRows.push({ spec, added: new Date(at * 1000).toISOString().slice(0, 10), commit: added[1], lines: text.split("\n").length, fences: fences.length, fenceLanguages: [...new Set(fences.map((f) => f[1] || "plain"))], codeLikeFences: codeLike.length, role, implementations: impl });
}

const sum = (rs, k) => rs.reduce((s, r) => s + r[k], 0);
const inPeriod = rows.filter((r) => r.period > 0);
const sessionRows = rows.filter((r) => r.session > 0);
const remaining = sessionRows.filter((r) => !PORT_FILES.has(r.file));
const summary = {
  srcLines: sum(rows, "lines"),
  periodLines: sum(rows, "period"),
  periodFiles: inPeriod.length,
  sessionLines: sum(sessionRows, "session"),
  sessionFiles: sessionRows.length,
  sessionLinesOutsidePorts: sum(remaining, "session"),
  byKind: Object.fromEntries(["spec", "port", "published", "none"].map((k) => {
    const rs = inPeriod.filter((r) => r.kind === k && r.session === 0);
    return [k, { files: rs.length, periodLines: sum(rs, "period") }];
  })),
};

if (process.argv.includes("--check")) {
  for (const r of remaining) console.log(`${r.session}\t${r.file}`);
  console.log(`${summary.sessionLinesOutsidePorts} lines of ${SESSION} outside the ports`);
  process.exit(summary.sessionLinesOutsidePorts > 0 ? 1 : 0);
}

writeFileSync("briefs/precleanroom-audit.json", JSON.stringify({ generated: new Date().toISOString().slice(0, 10), head: git("rev-parse", "--short", "HEAD").trim(), session: SESSION, period: ["2026-10-24", "2026-11-09"], summary, specs: specRows, files: rows.filter((r) => r.period > 0 || r.session > 0) }, null, 1) + "\n");

const kindJa = { spec: "① 仕様書から", port: "② 移植", published: "③ 論文・定義", none: "④ 記載なし" };
const md = [];
md.push("# クリーンルーム前のコードの台帳", "");
md.push(`\`node scripts/precleanroom-audit.mjs\` の生成物 (HEAD ${git("rev-parse", "--short", "HEAD").trim()})。手で直さない。経緯と結論は \`experiments/precleanroom-log.md\`。`, "");
md.push("期間: 2026-10-24〜11-09 (JST)。R のソースを読んでよいとした期間で、11-09 からは誰もソースを読まない。", "");
md.push("## 要約", "");
md.push(`- src の行: ${summary.srcLines}、期間内の行で今も残るもの: ${summary.periodLines} (${summary.periodFiles} ファイル)`);
md.push(`- ⑤ ソースを読んだクラウドのセッション (${SESSION}) が残す行: ${summary.sessionLines} (${summary.sessionFiles} ファイル)、うち移植のファイル (${[...PORT_FILES].map((f) => f.replace("src/", "")).join("・")}) の外: ${summary.sessionLinesOutsidePorts}`);
for (const [k, v] of Object.entries(summary.byKind)) md.push(`- ${kindJa[k]} (⑤ の行を含まないファイル): ${v.files} ファイル、期間内の行 ${v.periodLines}`);
md.push("", "## 期間の前の行", "");
md.push("期間の前 (10-24 より前) の行は対象外。rStats.js の最初のコミット (0.5.0、d210cafa) の src は、予備作業の repo");
md.push("numero-uno-jpn/rStats.js-dev (2026-10-20〜21、v0.1〜v0.5) のコードそのもの (コメントを除いて esbuild で比べ、76 ファイル中");
md.push("72 が同一、残る 4 つは JSDoc の英訳だけ。2026-12-08 に確認)。予備作業は計画書 §2 で「R のソースコードをコピー・移植しない、");
md.push("R はオラクルとしてだけ使う」と決め、コメントにも「R の実装は読んでいない」「TOMS 708 と R のコードは使わない」とある。");
md.push("10-22〜23 (JST) の手元のコミットも同じ決まりの下にある (決まりを変えたのは 10-24 の e972bbee)。");
md.push("", "## ⑤ のセッションが残す行", "", "| ファイル | 行 | 扱い | コミットごと |", "|---|---|---|---|");
for (const r of [...sessionRows].sort((a, b) => b.session - a.session)) {
  md.push(`| \`${r.file}\` | ${r.session} | ${PORT_FILES.has(r.file) ? "移植 (突き合わせ)" : "書き直し"} | ${Object.entries(r.sessionByCommit).map(([c, n]) => `${c}:${n}`).join(" ")} |`);
}
md.push("", "## 期間内の仕様書", "", "| 仕様書 | 追加 | 行 | コードの囲み (言語) | コードらしい囲み | 実装 (仕様が先) |", "|---|---|---|---|---|---|");
for (const s of specRows) {
  md.push(`| \`${s.spec}\` | ${s.added} ${s.commit} | ${s.lines} | ${s.fences} (${s.fenceLanguages.join(", ")}) | ${s.codeLikeFences} | ${s.implementations.map((i) => `\`${i.file.replace("src/", "")}\`${i.specFirst ? "" : " (実装が先)"}`).join(", ")} |`);
}
md.push("", "## 期間内の行を含むファイル (⑤ を除く)", "", "| ファイル | 作成 | 期間内の行 / 全体 | 種類 | 冒頭の出典 (抜粋) |", "|---|---|---|---|---|");
for (const r of inPeriod.filter((r) => r.session === 0).sort((a, b) => b.period - a.period)) {
  md.push(`| \`${r.file}\` | ${r.created} | ${r.period} / ${r.lines} | ${kindJa[r.kind]} | ${r.header.slice(0, 160).replace(/\|/g, "\\|")} |`);
}
writeFileSync("briefs/precleanroom-audit.ja.md", md.join("\n") + "\n");
console.log(JSON.stringify(summary, null, 1));
if (!existsSync("experiments/precleanroom-log.md")) console.log("(experiments/precleanroom-log.md is not written yet)");
