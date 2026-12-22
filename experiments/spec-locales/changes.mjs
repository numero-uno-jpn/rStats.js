// The table of the edited texts per language, against a commit: node experiments/spec-locales/changes.mjs <commit>
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { readLocale, LANGUAGES } from "../../scripts/rstats-cs/lib/locales.mjs";

const base = process.argv[2];
const one = (t) => (typeof t === "string" ? t : t.text).replace(/\t/g, "\\t").replace(/\n/g, "\\n");
for (const language of LANGUAGES) {
  const tag = language.tag ?? language;
  const rows = [];
  let dash = 0;
  for (const [area, messages] of readLocale(tag)) {
    const before = JSON.parse(execFileSync("git", ["show", `${base}:spec/rstats-cs/locales/${tag}/${area}.json`], { encoding: "utf8", maxBuffer: 1 << 26 })).messages;
    for (const [id, now] of Object.entries(messages)) {
      const was = one(before[id]);
      if (was === one(now)) continue;
      // the leading "- " alone is counted, not listed
      if (was.replace(/^-\s+/, "") === one(now)) dash += 1;
      else rows.push([id, was, one(now)].join("\t"));
    }
  }
  writeFileSync(new URL(`./changes-${tag}.tsv`, import.meta.url), ["id\tbefore\tafter", ...rows.sort()].join("\n") + "\n");
  console.log(tag, "edited", rows.length, "leading dash only", dash);
}
