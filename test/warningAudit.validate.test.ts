import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { format, localeJa, print, toBlocks, translateWarning, type FormatLocale } from "../src/entries/format.js";

type RuntimeWarning = { message: string; source: string };
const auditPath = process.env.RSTATS_WARNING_AUDIT_PATH;
const shouldValidate = process.env.RSTATS_WARNING_AUDIT_VALIDATE === "1";
const locales: FormatLocale[] = [
  localeJa(),
  { tag: "zh-Hans", labels: {}, messages: {}, terms: {} },
  { tag: "ko", labels: {}, messages: {}, terms: {} },
  { tag: "es", labels: {}, messages: {}, terms: {} },
  { tag: "de", labels: {}, messages: {}, terms: {} },
  { tag: "fr", labels: {}, messages: {}, terms: {} },
  { tag: "pt-BR", labels: {}, messages: {}, terms: {} },
];

function intentionalEnglish(source: string, message: string): boolean {
  // clm forwards arbitrary optimizer text under "(-1)"; nominal/scale tests wrap arbitrary refit errors as "term: message".
  // Neither wrapper has a translatable natural-language segment; the iteration-limit suffix has its own translation.
  const optimizerText = source === "clm" &&
    message.startsWith("(-1) ") &&
    !message.endsWith("\nIn addition: iteration limit reached");
  const refitError = (source === "clmNominalTest" || source === "clmScaleTest") &&
    /^[^:\r\n]+(?::[^:\s]+)*:\s+\S[\s\S]*$/.test(message);
  // test/warningHandler.test.ts reports the letters "a", "b", "c" under the source "someTest": not a warning of the library
  const synthetic = source === "someTest";
  return optimizerText || refitError || synthetic;
}

describe("runtime warning audit", () => {
  it("exempts only the two intentional CLM passthrough forms", () => {
    expect(intentionalEnglish("clm", "(-1) arbitrary optimizer text")).toBe(true);
    expect(intentionalEnglish("clm", "(-1) optimizer text\nIn addition: iteration limit reached")).toBe(false);
    expect(intentionalEnglish("clmNominalTest", "x: refit failed")).toBe(true);
    expect(intentionalEnglish("clmScaleTest", "scale: refit failed")).toBe(true);
    expect(intentionalEnglish("clmNominalTest", "x:g: refit failed")).toBe(true); // an interaction
    expect(intentionalEnglish("clm", "x: refit failed")).toBe(false);
    expect(intentionalEnglish("clmNominalTest", "unwrapped refit failure")).toBe(false);
    expect(intentionalEnglish("glm", "x: refit failed")).toBe(false);
  });

  it.skipIf(!shouldValidate)("translates and displays every warning emitted by the full Vitest run", () => {
    if (auditPath === undefined) throw new Error("RSTATS_WARNING_AUDIT_PATH is required");
    const records = readFileSync(auditPath, "utf8").split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line) as RuntimeWarning);
    expect(records.length).toBeGreaterThan(0);
    const unique = [...new Map(records.map((r) => [JSON.stringify([r.source, r.message]), r] as const)).values()];
    const untranslated: string[] = [];
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      for (const { source, message } of unique) {
        expect(message.length).toBeGreaterThan(0);
        for (const locale of locales) {
          const translated = translateWarning(message, locale);
          expect(typeof translated).toBe("string");
          expect(translated.length).toBeGreaterThan(0);
          if (translated === message && !intentionalEnglish(source, message)) {
            untranslated.push(`${source}: ${message}`);
          }

          const blocks = toBlocks({ warnings: [message] }, { locale });
          const warningList = blocks.find((block) =>
            block.type === "list" && typeof block.title === "object" &&
            "label" in block.title && block.title.label === "warnings",
          );
          expect(warningList?.type).toBe("list");
          if (warningList?.type === "list") expect(warningList.items).toEqual([translated]);

          const formatted = format({ warnings: [message] }, { locale });
          expect(formatted).toContain(translated);
          log.mockClear();
          print({ warnings: [message] }, { locale });
          expect(log).toHaveBeenCalledTimes(1);
          expect(log).toHaveBeenCalledWith(formatted);
        }
      }
    } finally {
      log.mockRestore();
    }
    expect(untranslated).toEqual([]);
  });
});
