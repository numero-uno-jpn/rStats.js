// Compares every record of docs/references/references.json that has a DOI with Crossref (title, year, first author,
// journal volume and first page). Uses the network, so it is run by hand and is no part of the tests:
//   node experiments/references/crossref.mjs [result.txt]
import { readFileSync, writeFileSync } from "node:fs";

const { references } = JSON.parse(readFileSync("docs/references/references.json", "utf8"));
const norm = (s) => String(s ?? "").replace(/<[^>]*>/g, "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
const family = (a) => norm(String(a ?? "").replace(/ [A-Z]{1,4}$/, ""));
const lines = [];
let checked = 0;
let agree = 0;
let missing = 0;
for (const [id, r] of Object.entries(references)) {
  if (!r.doi) continue;
  let res;
  for (let wait = 5000; ; wait *= 2) {
    res = await fetch("https://api.crossref.org/works/" + encodeURIComponent(r.doi), { headers: { "User-Agent": "bibliography-check/1.0" } });
    if (res.status !== 429 && res.status < 500) break;
    await new Promise((s) => setTimeout(s, wait));
  }
  await new Promise((s) => setTimeout(s, 400));
  checked++;
  if (!res.ok) {
    missing++;
    lines.push(`${id}\tHTTP ${res.status}\t${r.doi}`);
    continue;
  }
  const m = (await res.json()).message;
  const diff = [];
  const title = norm([m.title?.[0], m.subtitle?.[0]].filter(Boolean).join(" "));
  const main = norm(m.title?.[0]);
  const own = norm(r.title);
  if (!main || !(own.includes(main) || title.includes(own))) diff.push(`title ${JSON.stringify(m.title?.[0])}`);
  const years = ["published-print", "published-online", "issued"].map((k) => m[k]?.["date-parts"]?.[0]?.[0]).filter(Boolean);
  if (r.year && !years.includes(r.year)) diff.push(`year ${[...new Set(years)].join("/")}`);
  const first = (m.author ?? m.editor)?.[0];
  if (first && !family(r.authors[0]).includes(norm(first.family ?? first.name))) diff.push(`first author ${first.family ?? first.name}`);
  if (r.type === "article") {
    if (m.volume && r.volume !== undefined && String(r.volume) !== m.volume) diff.push(`volume ${m.volume}`);
    const page = String(m.page ?? "").split("-")[0];
    if (page && r.pages && String(r.pages).split("-")[0] !== page) diff.push(`pages ${m.page}`);
  }
  if (diff.length) lines.push(`${id}\t${diff.join("; ")}`);
  else agree++;
}
const summary = `checked ${checked}, agree ${agree}, differ ${checked - agree - missing}, not in Crossref ${missing}`;
writeFileSync(process.argv[2] ?? "experiments/references/crossref-result.txt", [summary, ...lines].join("\n") + "\n");
console.log(summary);
