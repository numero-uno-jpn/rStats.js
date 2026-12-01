import fs from "fs"; import path from "path";
for (const f of process.argv.slice(2)) {
  const L = fs.readFileSync(f, "utf8").split("\n");
  let iface = null, exported = false;
  for (let i = 0; i < L.length; i++) {
    const im = L[i].match(/^(export )?interface (\w+)/); if (im) { iface = im[2]; exported = !!im[1]; }
    if (/^}/.test(L[i])) iface = null;
    if (!iface || !exported) continue;
    const m = L[i].match(/^  (?:readonly\s+)?([A-Za-z_$"][\w$"-]*)\??:/); if (!m) continue;
    const prev = L[i - 1] ?? "";
    if (/^  (?:readonly\s+)?[A-Za-z_$"][\w$"-]*\??:/.test(prev) || /^\s*[}\]][;,]?\s*$/.test(prev) && !/^\s*\*\//.test(prev)) {
      // find the doc of the previous documented member
      let k = i - 1; while (k > 0 && !L[k].includes("*/") && !/^export/.test(L[k])) k--;
      let s = k; while (s > 0 && !L[s].includes("/**")) s--;
      const doc = L.slice(s, k + 1).join(" ").replace(/\s*\*\s*/g, " ").replace(/^\s*\/\s*/, "").trim();
      console.log(`${path.relative(process.cwd(), f)}:${i + 1} ${iface}.${m[1]}  <- ${doc.slice(0, 130)}`);
    }
  }
}
