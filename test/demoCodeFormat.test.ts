// The demo's JavaScript layout (demo/codeFormat.js): Prettier's output with the runs of literals packed. The packing
// only moves line breaks: formatting the packed code again gives Prettier's output back, for every example.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import * as prettier from "prettier";
// @ts-expect-error: a JavaScript module of the demo
import { packLiterals } from "../demo/codeFormat.js";

const format = async (code: string) => (await prettier.format(code, { parser: "babel", printWidth: 80 })).replace(/\n+$/, "");

describe("the demo's JavaScript layout", () => {
  it("packs runs of literals without changing the code, for every example", async () => {
    const { examples } = JSON.parse(readFileSync(new URL("../demo/examples.json", import.meta.url), "utf8"));
    for (const e of examples) {
      const f = await format(e.js);
      const p: string = packLiterals(f);
      expect(await format(p), e.id).toBe(f);
      expect(p.split("\n").every((l) => l.length <= 80), e.id).toBe(true);
    }
  });
  it("packs only lines that are a single literal at the same indentation", () => {
    expect(packLiterals('[\n  "a",\n  "b",\n  1,\n]')).toBe('[\n  "a", "b", 1,\n]');
    expect(packLiterals('f(\n  "a",\n  g(x),\n  "b",\n)')).toBe('f(\n  "a",\n  g(x),\n  "b",\n)');
    expect(packLiterals('x = [\n  "a;b",\n  "c\\"d",\n];')).toBe('x = [\n  "a;b", "c\\"d",\n];');
    const many = `[\n${Array.from({ length: 40 }, (_, i) => `  "v${i}",`).join("\n")}\n]`;
    expect(packLiterals(many).split("\n").every((l: string) => l.length <= 80)).toBe(true);
  });
});
