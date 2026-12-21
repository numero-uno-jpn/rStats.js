// b9 item 3: rStats.js's netleague (sm "OR", exponentiate "auto") against R's backtransf on the 70 Cnet cases
// (experiments/w148/b9/04-netleague-backtransf.txt), before the oracle's fixture: the kinds of differences
import { readFileSync } from "node:fs";
import { netleague, netmeta } from "../../../src/meta/netmeta.js";
const fx = JSON.parse(readFileSync("test/fixtures/fuzz1351/tests.json", "utf8"));
const cases = fx.experiments["fuzz1351-tests-Cnet"].cases.filter((c: { fn: string }) => c.fn === "netleague");
const r = readFileSync("experiments/w148/b9/04-netleague-backtransf.txt", "utf8").split("\n").filter((l) => l.startsWith('{"id"')).map((l) => JSON.parse(l));
const nums = (v: unknown): number[] => ([v].flat(Infinity) as string[]).map((x) => (x === "NA" ? NaN : Number(x)));
const strs = (v: unknown): string[] => [v].flat(Infinity) as string[];
const counts: Record<string, number> = {};
cases.forEach((c: any, k: number) => {
  const o = Array.isArray(c.opts) ? {} : c.opts;
  const opts: any = { digits: 4, bracket: "[", separator: "; ", exponentiate: "auto" };
  if (o.random !== undefined) opts.random = [o.random].flat()[0] === true || [o.random].flat()[0] === "TRUE";
  if (o.digits !== undefined) opts.digits = nums(o.digits)[0];
  if (o.bracket !== undefined) opts.bracket = [o.bracket].flat()[0];
  if (o.separator !== undefined) opts.separator = "; ";
  let mine: string[] | string;
  try { mine = netleague(netmeta(nums(c.input.TE), nums(c.input.seTE), strs(c.input.treat1), strs(c.input.treat2), strs(c.input.studlab), { sm: "OR" }), opts).flat(); } catch (e) { mine = "ERR " + (e as Error).message; }
  const rr = r[k];
  let kind: string;
  if (rr.error) kind = typeof mine === "string" ? "both errors" : "R error only: " + rr.error.slice(0, 30);
  else if (typeof mine === "string") kind = "rStats.js error: " + mine.slice(0, 50);
  else kind = JSON.stringify(mine) === JSON.stringify(rr.table) ? "equal" : "differ";
  counts[kind] = (counts[kind] ?? 0) + 1;
  if (kind === "differ") console.log(k, JSON.stringify(mine).slice(0, 300), "\n  R", JSON.stringify(rr.table).slice(0, 300), "\n  TE", JSON.stringify(c.input.TE).slice(0, 120));
});
console.log(counts);
