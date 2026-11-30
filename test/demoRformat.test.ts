// The demo's R formatter (demo/rformat.js): it changes only the white space (and ; between statements into line
// breaks), breaks only where R does not end a statement, and lays out every example of demo/examples.json.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
// @ts-expect-error: a JavaScript module of the demo
import { formatR, tokenize } from "../demo/rformat.js";

/** The tokens without white space, line breaks and semicolons: what the formatting must keep */
const sig = (s: string) =>
  tokenize(s)
    .filter((t: { t: string }) => !["ws", "nl", "semi"].includes(t.t))
    .map((t: { v: string }) => t.v);

describe("the demo's R formatter", () => {
  it("keeps the tokens of every example and lays them out within the width", () => {
    const { examples } = JSON.parse(readFileSync(new URL("../demo/examples.json", import.meta.url), "utf8"));
    expect(examples.length).toBeGreaterThan(300);
    for (const e of examples) {
      const f = formatR(e.r);
      expect(sig(f), e.id).toEqual(sig(e.r));
      // a line wider than the width only for an atom (a long formula or string) that cannot be broken
      for (const line of f.split("\n")) if (line.length > 80) expect(line.trim().split(/,\s/).length, `${e.id}: ${line}`).toBeLessThanOrEqual(3);
    }
  });
  it("breaks only inside brackets and between statements", () => {
    expect(formatR("{ a <- 1; b <- 2; c(a, b) }")).toBe("{\n  a <- 1\n  b <- 2\n  c(a, b)\n}");
    expect(formatR("x <- 1; y <- 2")).toBe("x <- 1\ny <- 2");
    expect(formatR("f(1, 2)")).toBe("f(1, 2)");
    const long = `c(${Array.from({ length: 30 }, (_, i) => i + 0.5).join(", ")})`;
    const f = formatR(long);
    expect(f.split("\n")[0]).toBe("c(");
    expect(f.split("\n").at(-1)).toBe(")");
    expect(f.split("\n").every((l: string) => l.length <= 80)).toBe(true);
  });
  it("leaves strings, comments and backquoted names alone", () => {
    expect(formatR('paste("a; { b", "c")')).toBe('paste("a; { b", "c")');
    expect(formatR("`odd; name` <- 1")).toBe("`odd; name` <- 1");
    expect(formatR('x <- "it\'s \\"quoted\\"; ok"')).toBe('x <- "it\'s \\"quoted\\"; ok"');
    expect(formatR("{ a <- 1 # one; two\n b <- 2 }")).toBe("{\n  a <- 1 # one; two\n  b <- 2\n}");
  });
  it("keeps else after a closing brace and empty arguments of an index", () => {
    expect(formatR("{ if (a) { b; c } else { d; e } }")).toBe("{\n  if (a) {\n    b\n    c\n  } else {\n    d\n    e\n  }\n}");
    expect(formatR("m[, 2]; m[1, ]")).toBe("m[, 2]\nm[1, ]");
    expect(formatR("x[[1]]")).toBe("x[[1]]");
  });
});
