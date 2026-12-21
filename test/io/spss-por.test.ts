import { describe, expect, it } from "vitest";

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes.slice().buffer as ArrayBuffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function loadFileBytes(bytes: Uint8Array, name: string): Promise<Uint8Array> {
  const file = new File([bytes.slice().buffer as ArrayBuffer], name);
  return new Uint8Array(await file.arrayBuffer());
}
import { readSpssPor } from "../../src/io/spss-por.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "../../src/io/errors.js";

const encoder = new TextEncoder();

const codepoints = new Uint16Array(256);
const portable = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .<(+|&[]!$*);^-/|,%_>`:#@'=\"";
for (let i=0;i<portable.length;i++) codepoints[64+i]=portable.charCodeAt(i);
const extended=[0x2264,0x25a1,0x00b1,0x25a0,0x00b0,0x2020,0x007e,0x2013,0x2514,0x250c,0x2265,0x2070,0x00b9,0x00b2,0x00b3,0x2074,0x2075,0x2076,0x2077,0x2078,0x2079,0x2518,0x2510,0x2260,0x2014,0x207d,0x207e,0x2e38,0x007b,0x007d,0x005c,0x00a2,0x2022];
extended.forEach((cp,i)=>codepoints[156+i]=cp);
codepoints[131]=124; codepoints[143]=124; codepoints[149]=96;
const reverse=new Uint8Array(256);
for(let i=0;i<256;i++) reverse[i]=i;
// POR records use CR/LF as physical line delimiters, so the translation table
// cannot contain those bytes at positions that would otherwise be line breaks.
reverse[10]=1; reverse[13]=2;
function enc(value:string):Uint8Array {
  return Uint8Array.from(Array.from(value,ch=>{
    const cp=ch.codePointAt(0)!;
    const index=Array.from(codepoints).findIndex(v=>v===cp);
    if(index<0) throw new Error("fixture character not in portable table: "+ch);
    return reverse[index]!;
  }));
}
function findSequence(haystack: Uint8Array, needle: Uint8Array): number {
  for (let offset = 0; offset <= haystack.length - needle.length; offset++) {
    if (needle.every((byte, index) => haystack[offset + index] === byte)) return offset;
  }
  return -1;
}
function cat(...parts:Uint8Array[]):Uint8Array {
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0)); let o=0;
  for(const p of parts){out.set(p,o);o+=p.length;} return out;
}
function token(value:string):Uint8Array { return cat(enc(value),enc("/")); }
function str(value:string):Uint8Array { return cat(token(value.length.toString()),enc(value)); }
function makePor(firstCaseValue="C.F", firstValueLabelKey="C.F", vanityFill=0x20, encodeVanityLabel=false):Uint8Array {
  const vanity=new Uint8Array(200).fill(vanityFill);
  vanity.set(encodeVanityLabel ? enc("SPSS portable data") : encoder.encode("SPSS portable data"),60);
  const version=enc("A");
  const date=str("20261205"), time=str("120000");
  const records=cat(
    enc("4"),token("1"),
    enc("5"),token("K"),
    enc("7"),token("0"),str("score"),
    token("5"),token("8"),token("2"),token("5"),token("8"),token("2"),
    enc("C"),str("Outcome"),
    enc("D"),token("1"),str("score"),token("2"),
    token(firstValueLabelKey),str("one"),token("2"),str("two"),
    enc("F"),token(firstCaseValue),token("-3.7F"),enc("Z")
  );
  return cat(vanity,reverse,enc("SPSSPORT"),version,date,time,records);
}


function makeStringPor():Uint8Array {
  const vanity=new Uint8Array(200).fill(reverse[126]!);
  vanity.set(encoder.encode("SPSS portable string"),60);
  const records=cat(
    enc("4"),token("1"),
    enc("7"),token("7"),str("status"),
    token("1"),token("8"),token("0"),token("1"),token("8"),token("0"),
    enc("8"),str("missing"),
    enc("D"),token("1"),str("status"),token("1"),str("A"),str("Active"),
    enc("F"),str("A"),str("missing"),enc("Z")
  );
  return cat(vanity,reverse,enc("SPSSPORT"),enc("A"),str("20261205"),str("120000"),records);
}

describe("SPSS POR reader",()=>{
  it("reconstructs and loads the POR manual-equivalent file through the File API",async()=>{
    const fixture=makePor("C.F","1",reverse[126]!,true);
    expect(fixture).toHaveLength(559);
    expect(await sha256Hex(fixture))
      .toBe("fed4cb843c0a9ea54b6af7c2c98eac3a1390688e4bc704d09084edd8ddc77b4a");
    const loaded=await loadFileBytes(fixture,"synthetic-spss-por.por");
    const data=readSpssPor(loaded);
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toHaveLength(2);
    expect(data.columns.score![0]).toBeCloseTo(12.5,12);
    expect(data.columns.score![1]).toBeCloseTo(-3.25,12);
    expect(data.metadata.variables[0]?.label).toBe("Outcome");
    expect(data.metadata.variables[0]?.valueLabels).toEqual({"1":"one","2":"two"});
  });

  it("parses the independent portable header, dictionary, base-30 values, and value labels",()=>{
    const data=readSpssPor(makePor());
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toHaveLength(2);
    expect(data.columns.score![0]).toBeCloseTo(12.5,12);
    expect(data.columns.score![1]).toBeCloseTo(-3.25,12);
    expect(data.metadata.format).toBe("SPSS POR");
    expect(data.metadata.fileLabel).toBe("SPSS portable data");
    expect(data.metadata.variables[0]?.label).toBe("Outcome");
    expect(data.metadata.variables[0]?.valueLabels).toEqual({"12.5":"one","2":"two"});
  });


  it("reads string cases, discrete missing values, and string value labels",()=>{
    const data=readSpssPor(makeStringPor());
    expect(data.columns.status).toEqual(["A",null]);
    expect(data.metadata.variables[0]?.userMissing).toEqual({kind:"discrete",values:["missing"]});
    expect(data.metadata.variables[0]?.valueLabels).toEqual({A:"Active"});
  });

  it("preserves positive and negative overflow as IEEE infinities",()=>{
    expect(readSpssPor(makePor("1+TTT")).columns.score![0]).toBe(Number.POSITIVE_INFINITY);
    expect(readSpssPor(makePor("-1+TTT")).columns.score![0]).toBe(Number.NEGATIVE_INFINITY);
  });

  it("reports structured signature and row-limit context", () => {
    const bad = makePor();
    bad[456] = 0;
    let signatureError: unknown;
    try {
      readSpssPor(bad);
    } catch (error) {
      signatureError = error;
    }
    expect(signatureError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(signatureError).toBeInstanceOf(SyntaxError);
    expect(signatureError).toMatchObject({
      format: "SPSS POR",
      code: "INVALID_SIGNATURE",
      offset: 456,
      section: "portable-signature"
    });

    let limitError: unknown;
    try {
      readSpssPor(makePor(), { maxRows: 1 });
    } catch (error) {
      limitError = error;
    }
    expect(limitError).toBeInstanceOf(BinaryFormatRangeError);
    expect(limitError).toBeInstanceOf(RangeError);
    expect(limitError).toMatchObject({
      format: "SPSS POR",
      code: "ROW_LIMIT",
      section: "case-data"
    });
  });

  it("reports structured context for malformed base-30 case values", () => {
    let caught: unknown;
    try {
      readSpssPor(makePor("not-a-number"));
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(caught).toBeInstanceOf(SyntaxError);
    expect(caught).toMatchObject({
      format: "SPSS POR",
      code: "INVALID_BASE30_NUMBER",
      offset: findSequence(makePor("not-a-number"), token("not-a-number")),
      section: "numeric-token"
    });
  });

  it("honors the row limit and rejects invalid portable signatures",()=>{
    expect(()=>readSpssPor(makePor(),{maxRows:1})).toThrow(/row count/);
    const bad=makePor(); bad[456]=0;
    expect(()=>readSpssPor(bad)).toThrow(/signature/);
  });

  it("reports source offsets for malformed POR dictionary tags and header dates", () => {
    const invalidTag = makePor();
    const dictionaryStart = 200 + 256 + 8 + 1 + 10 + 8;
    invalidTag[dictionaryStart] = enc("X")[0]!;
    expect(() => readSpssPor(invalidTag)).toThrowError(expect.objectContaining({
      name: "BinaryFormatSyntaxError",
      format: "SPSS POR",
      code: "INVALID_RECORD_TAG",
      offset: dictionaryStart,
      section: "dictionary"
    }));

    const invalidDate = makePor();
    const dateStart = findSequence(invalidDate, str("20261205"));
    expect(dateStart).toBeGreaterThanOrEqual(0);
    invalidDate[dateStart + token("8").length] = enc("X")[0]!;
    expect(() => readSpssPor(invalidDate)).toThrowError(expect.objectContaining({
      name: "BinaryFormatSyntaxError",
      format: "SPSS POR",
      code: "INVALID_CREATION_DATE",
      offset: dateStart,
      section: "file-header"
    }));
  });


  it("enforces POR byte, string, column, and cell limits with stable diagnostics", () => {
    const fixture = makePor();

    expect(() => readSpssPor(fixture, { maxDataBytes: fixture.length - 1 }))
      .toThrowError(expect.objectContaining({
        name: "BinaryFormatRangeError",
        format: "SPSS POR",
        code: "INPUT_BYTE_LIMIT",
        offset: 0,
        section: "input"
      }));

    expect(() => readSpssPor(fixture, { maxStringLength: 4 }))
      .toThrowError(expect.objectContaining({
        name: "BinaryFormatRangeError",
        format: "SPSS POR",
        code: "STRING_LENGTH_LIMIT",
        section: "string-length"
      }));

    expect(() => readSpssPor(fixture, { maxCells: 1 }))
      .toThrowError(expect.objectContaining({
        name: "BinaryFormatRangeError",
        format: "SPSS POR",
        code: "CELL_LIMIT",
        section: "case-data"
      }));

    expect(() => readSpssPor(fixture, { maxColumns: 0 })).toThrow(TypeError);
  });

  it("reads a POR file from a nonzero-offset typed-array view", () => {
    const fixture = makePor();
    const backing = new Uint8Array(fixture.length + 7).fill(0xa5);
    backing.set(fixture, 3);
    const view = backing.subarray(3, 3 + fixture.length);
    const data = readSpssPor(view);
    expect(data.names).toEqual(["score"]);
    expect(data.nrow).toBe(2);
    expect(data.columns.score!).toEqual([12.5, -3.25]);
  });

  it("reports structured truncation when the portable signature token is incomplete", () => {
    const truncated = makePor().subarray(0, 460);
    expect(() => readSpssPor(truncated)).toThrowError(expect.objectContaining({
      name: "BinaryFormatRangeError",
      format: "SPSS POR",
      code: "TRUNCATED_INPUT",
      offset: 460,
      section: "portable-token-stream"
    }));
  });


  it("reads the portable stream when physical records are folded at 80 columns", () => {
    const fixture = makePor();
    const parts: Uint8Array[] = [];
    for (let offset = 0; offset < fixture.length; offset += 80) {
      parts.push(fixture.subarray(offset, Math.min(offset + 80, fixture.length)));
      parts.push(new Uint8Array([0x0d, 0x0a]));
    }
    const folded = cat(...parts);
    const data = readSpssPor(folded);
    expect(data.names).toEqual(["score"]);
    expect(data.nrow).toBe(2);
    expect(data.columns.score!).toEqual([12.5, -3.25]);
  });

});
