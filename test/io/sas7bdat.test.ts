import { describe, expect, it } from "vitest";

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes.slice().buffer as ArrayBuffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function loadFileBytes(bytes: Uint8Array, name: string): Promise<Uint8Array> {
  const file = new File([bytes.slice().buffer as ArrayBuffer], name);
  return new Uint8Array(await file.arrayBuffer());
}
import { readSas7bdat } from "../../src/io/sas7bdat.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "../../src/io/errors.js";

function putU16(b: Uint8Array, o: number, n: number): void { new DataView(b.buffer,b.byteOffset,b.byteLength).setUint16(o,n,true); }
function putU32(b: Uint8Array, o: number, n: number): void { new DataView(b.buffer,b.byteOffset,b.byteLength).setUint32(o,n,true); }
function putF64(b: Uint8Array, o: number, n: number): void { new DataView(b.buffer,b.byteOffset,b.byteLength).setFloat64(o,n,true); }
function putRef(b: Uint8Array,o:number,index:number,offset:number,length:number):void {
  putU16(b,o,index); putU16(b,o+2,offset); putU16(b,o+4,length);
}
function makeFile(): Uint8Array {
  const headerSize=1024,pageSize=4096;
  const file=new Uint8Array(headerSize+pageSize*2);
  const magic=[0,0,0,0,0,0,0,0,0,0,0,0,0xc2,0xea,0x81,0x60,0xb3,0x14,0x11,0xcf,0xbd,0x92,0x08,0,0x09,0xc7,0x31,0x8c,0x18,0x1f,0x10,0x11];
  file.set(magic,0); file[32]=0x22; file[35]=0x22; file[37]=1; file[47]=20; // byte 47, not the character set byte (70): kept so that the archived fixture stays byte-for-byte
  file.set(new TextEncoder().encode("WORK.TEST"),92);
  putU32(file,196,headerSize); putU32(file,200,pageSize); putU32(file,204,2);

  const page=file.subarray(headerSize,headerSize+pageSize);
  putU16(page,16,0); putU16(page,20,5);
  const subs: Uint8Array[]=[];

  // Text blob: the first two bytes after the signature are the blob remainder.
  const text=new Uint8Array(16);
  putU32(text,0,0xfffffffd); putU16(text,4,4);
  text.set(new TextEncoder().encode("score"),6);
  subs.push(text);

  const rowSize=new Uint8Array(256);
  putU32(rowSize,0,0xf7f7f7f7); putU32(rowSize,20,8); putU32(rowSize,24,2);
  putU32(rowSize,28,0); putU32(rowSize,60,2);
  putRef(rowSize,126,0,2,0); putRef(rowSize,138,0,2,0);
  subs.push(rowSize);

  const columnSize=new Uint8Array(8); putU32(columnSize,0,0xf6f6f6f6); putU32(columnSize,4,1);
  subs.push(columnSize);

  const names=new Uint8Array(28); putU32(names,0,0xffffffff); putRef(names,12,0,2,5);
  subs.push(names);

  const attrs=new Uint8Array(32); putU32(attrs,0,0xfffffffc); putU32(attrs,12,0); putU32(attrs,16,8); attrs[22]=1;
  subs.push(attrs);

  let offset=24+subs.length*12;
  for(let i=0;i<subs.length;i++) {
    const sub=subs[i]!;
    putU32(page,24+i*12,offset); putU32(page,28+i*12,sub.length);
    page[32+i*12]=0; page[33+i*12]=0;
    page.set(sub,offset); offset+=sub.length;
  }

  const dataPage=file.subarray(headerSize+pageSize,headerSize+pageSize*2);
  putU16(dataPage,16,0x0100); putU16(dataPage,18,2);
  putF64(dataPage,24,12.5); putF64(dataPage,32,-3.25);
  return file;
}


function makeCompressed64MovedRowFile(littleEndian: boolean, algorithm: "RLE" | "RDC"): Uint8Array {
  const base = makeCompressed64File(littleEndian, algorithm);
  const file = new Uint8Array(8192 + 3 * 4096);
  file.set(base);
  if (littleEndian) putU64(file, 208, 3n);
  else putU64be(file, 208, 3n);
  const targetPage = file.subarray(8192 + 4096, 8192 + 8192);
  targetPage[56] = 6;
  const referencePage = file.subarray(8192 + 2 * 4096, 8192 + 3 * 4096);
  if (littleEndian) {
    putU16(referencePage, 32, 0x0200);
    putU16(referencePage, 36, 1);
    putU64(referencePage, 40, 2n);
    putU64(referencePage, 48, 1n);
  } else {
    putU16be(referencePage, 32, 0x0200);
    putU16be(referencePage, 36, 1);
    putU64be(referencePage, 40, 2n);
    putU64be(referencePage, 48, 1n);
  }
  referencePage[56] = 3;
  return file;
}

function makeCompressed64File(littleEndian: boolean, algorithm: "RLE" | "RDC"): Uint8Array {
  const file = littleEndian ? make64File() : make64BigEndianFile();
  const metadataPage = file.subarray(8192, 8192 + 4096);
  const view = new DataView(metadataPage.buffer, metadataPage.byteOffset, metadataPage.byteLength);
  const offsets = [0, 1, 2, 3, 4].map((i) => Number(view.getBigUint64(40 + i * 24, littleEndian)));
  const lengths = [0, 1, 2, 3, 4].map((i) => Number(view.getBigUint64(48 + i * 24, littleEndian)));
  const rowSize = metadataPage.slice(offsets[1]!, offsets[1]! + lengths[1]!);
  const columnSize = metadataPage.slice(offsets[2]!, offsets[2]! + lengths[2]!);
  const names = metadataPage.slice(offsets[3]!, offsets[3]! + lengths[3]!);
  const attrs = metadataPage.slice(offsets[4]!, offsets[4]! + lengths[4]!);

  const text = new Uint8Array(28);
  if (littleEndian) putU64(text, 0, 0xfffffffffffffffDn);
  else {
    putU32be(text, 0, 0xffffffff);
    putU32be(text, 4, 0xfffffffd);
  }
  if (littleEndian) putU16(text, 8, 8);
  else putU16be(text, 8, 8);
  text.set(new TextEncoder().encode("score"), 10);
  text.set(new TextEncoder().encode(algorithm === "RLE" ? "SASYZCRL" : "SASYZCR2"), 15);

  const shift = 8;
  const newOffsets = offsets.map((offset, i) => i === 0 ? offset : offset + shift);
  const setU64 = (offset: number, value: bigint) => {
    if (littleEndian) putU64(metadataPage, offset, value);
    else putU64be(metadataPage, offset, value);
  };
  setU64(40, BigInt(newOffsets[0]!));
  setU64(48, BigInt(text.length));
  for (let i = 1; i < 5; i++) {
    setU64(40 + i * 24, BigInt(newOffsets[i]!));
    setU64(48 + i * 24, BigInt(lengths[i]!));
  }
  metadataPage.set(text, offsets[0]!);
  if (littleEndian) {
    putU64(rowSize, 48, 1n);
    putU64(rowSize, 120, 0n);
    putRef(rowSize, 138, 0, 7, 8);
  } else {
    putU64be(rowSize, 48, 1n);
    putU64be(rowSize, 120, 0n);
    putRefBe(rowSize, 138, 0, 7, 8);
  }
  metadataPage.set(rowSize, newOffsets[1]!);
  metadataPage.set(columnSize, newOffsets[2]!);
  metadataPage.set(names, newOffsets[3]!);
  metadataPage.set(attrs, newOffsets[4]!);

  const raw = new Uint8Array(8);
  if (littleEndian) putF64(raw, 0, 12.5);
  else putF64be(raw, 0, 12.5);
  const compressed = algorithm === "RLE"
    ? new Uint8Array([0x87, ...raw])
    : new Uint8Array([0, 0, ...raw]);
  const dataPage = file.subarray(8192 + 4096, 8192 + 8192);
  if (littleEndian) {
    putU16(dataPage, 32, 0x0200);
    putU16(dataPage, 36, 1);
    putU64(dataPage, 40, 64n);
    putU64(dataPage, 48, BigInt(compressed.length));
  } else {
    putU16be(dataPage, 32, 0x0200);
    putU16be(dataPage, 36, 1);
    putU64be(dataPage, 40, 64n);
    putU64be(dataPage, 48, BigInt(compressed.length));
  }
  dataPage[56] = 4;
  dataPage[57] = 1;
  dataPage.set(compressed, 64);
  return file;
}

function makeCompressedMovedRowFile(): Uint8Array {
  const base = makeCompressedFile("RLE");
  const file = new Uint8Array(1024 + 3 * 4096);
  file.set(base);
  putU32(file, 204, 3);
  const targetPage = file.subarray(1024 + 4096, 1024 + 8192);
  targetPage[32] = 6;
  const referencePage = file.subarray(1024 + 2 * 4096, 1024 + 3 * 4096);
  putU16(referencePage, 16, 0x0200);
  putU16(referencePage, 20, 1);
  putU32(referencePage, 24, 2);
  putU32(referencePage, 28, 1);
  referencePage[32] = 3;
  return file;
}

function makeDeletedRowFile(): Uint8Array {
  const file = makeFile();
  const metadataPage = file.subarray(1024, 1024 + 4096);
  const rowSizeOffset = new DataView(metadataPage.buffer, metadataPage.byteOffset, metadataPage.byteLength).getUint32(24 + 12, true);
  putU32(metadataPage, rowSizeOffset + 28, 1);
  const dataPage = file.subarray(1024 + 4096, 1024 + 8192);
  putU16(dataPage, 16, 0x0180);
  dataPage[40] = 0x80;
  return file;
}

function makeMovedRowFile(): Uint8Array {
  const base = makeFile();
  const file = new Uint8Array(1024 + 3 * 4096);
  file.set(base);
  putU32(file, 204, 3);
  const metadataPage = file.subarray(1024, 1024 + 4096);
  const rowSizeOffset = new DataView(metadataPage.buffer, metadataPage.byteOffset, metadataPage.byteLength).getUint32(24 + 12, true);
  putU32(metadataPage, rowSizeOffset + 24, 1);
  putU32(metadataPage, rowSizeOffset + 60, 0);

  const targetPage = file.subarray(1024 + 4096, 1024 + 8192);
  putU16(targetPage, 16, 0x0200);
  putU16(targetPage, 20, 1);
  putU32(targetPage, 24, 36);
  putU32(targetPage, 28, 8);
  targetPage[32] = 2;
  targetPage[33] = 1;
  putF64(targetPage, 36, 42.5);

  const referencePage = file.subarray(1024 + 2 * 4096, 1024 + 3 * 4096);
  putU16(referencePage, 16, 0x0200);
  putU16(referencePage, 20, 1);
  putU32(referencePage, 24, 2);
  putU32(referencePage, 28, 1);
  referencePage[32] = 3;
  return file;
}

function makeCompressedFile(algorithm: "RLE" | "RDC"): Uint8Array {
  const file = makeFile();
  const metadataPage = file.subarray(1024, 1024 + 4096);
  const view = new DataView(metadataPage.buffer, metadataPage.byteOffset, metadataPage.byteLength);
  const textOffset = view.getUint32(24, true);
  const rowSizeOffset = view.getUint32(24 + 12, true);
  const columnSizeOffset = view.getUint32(24 + 24, true);
  const namesOffset = view.getUint32(24 + 36, true);
  const attrsOffset = view.getUint32(24 + 48, true);
  const rowSize = metadataPage.slice(rowSizeOffset, rowSizeOffset + 256);
  const columnSize = metadataPage.slice(columnSizeOffset, columnSizeOffset + 8);
  const names = metadataPage.slice(namesOffset, namesOffset + 28);
  const attrs = metadataPage.slice(attrsOffset, attrsOffset + 32);

  const text = new Uint8Array(24);
  putU32(text, 0, 0xfffffffd);
  putU16(text, 4, 12);
  text.set(new TextEncoder().encode("score"), 6);
  text.set(new TextEncoder().encode(algorithm === "RLE" ? "SASYZCRL" : "SASYZCR2"), 11);

  const shift = 8;
  const newRowSizeOffset = rowSizeOffset + shift;
  const newColumnSizeOffset = columnSizeOffset + shift;
  const newNamesOffset = namesOffset + shift;
  const newAttrsOffset = attrsOffset + shift;
  putU32(metadataPage, 24, textOffset);
  putU32(metadataPage, 28, text.length);
  putU32(metadataPage, 24 + 12, newRowSizeOffset);
  putU32(metadataPage, 28 + 12, rowSize.length);
  putU32(metadataPage, 24 + 24, newColumnSizeOffset);
  putU32(metadataPage, 28 + 24, columnSize.length);
  putU32(metadataPage, 24 + 36, newNamesOffset);
  putU32(metadataPage, 28 + 36, names.length);
  putU32(metadataPage, 24 + 48, newAttrsOffset);
  putU32(metadataPage, 28 + 48, attrs.length);
  metadataPage.set(text, textOffset);
  putU32(rowSize, 24, 1);
  putU32(rowSize, 60, 0);
  putRef(rowSize, 138, 0, 7, 8);
  metadataPage.set(rowSize, newRowSizeOffset);
  metadataPage.set(columnSize, newColumnSizeOffset);
  metadataPage.set(names, newNamesOffset);
  metadataPage.set(attrs, newAttrsOffset);

  const raw = new Uint8Array(8);
  putF64(raw, 0, 12.5);
  const compressed = algorithm === "RLE"
    ? new Uint8Array([0x87, ...raw])
    : new Uint8Array([0, 0, ...raw]);
  const dataPage = file.subarray(1024 + 4096, 1024 + 8192);
  putU16(dataPage, 16, 0x0200);
  putU16(dataPage, 20, 1);
  putU32(dataPage, 24, 36);
  putU32(dataPage, 28, compressed.length);
  dataPage[32] = 4;
  dataPage[33] = 1;
  dataPage.set(compressed, 36);
  return file;
}

function putU64(b: Uint8Array, o: number, n: bigint): void { new DataView(b.buffer,b.byteOffset,b.byteLength).setBigUint64(o,n,true); }
function make64File(): Uint8Array {
  const headerSize=8192,pageSize=4096;
  const file=new Uint8Array(headerSize+pageSize*2);
  const magic=[0,0,0,0,0,0,0,0,0,0,0,0,0xc2,0xea,0x81,0x60,0xb3,0x14,0x11,0xcf,0xbd,0x92,0x08,0,0x09,0xc7,0x31,0x8c,0x18,0x1f,0x10,0x11];
  file.set(magic,0); file[32]=0x33; file[35]=0x33; file[37]=1; file[70]=20;
  file.set(new TextEncoder().encode("WORK.TEST64"),92);
  putU32(file,200,headerSize); putU32(file,204,pageSize); putU64(file,208,2n);

  const page=file.subarray(headerSize,headerSize+pageSize);
  putU16(page,32,0); putU16(page,36,5);
  const text=new Uint8Array(20);
  putU64(text,0,0xfffffffffffffffDn); putU16(text,8,0);
  text.set(new TextEncoder().encode("score"),10);
  const rowSize=new Uint8Array(256);
  putU64(rowSize,0,0x00000000f7f7f7f7n); putU64(rowSize,40,8n); putU64(rowSize,48,1n);
  putU64(rowSize,56,0n); putU64(rowSize,120,1n);
  putRef(rowSize,126,0,2,0); putRef(rowSize,138,0,2,0);
  const columnSize=new Uint8Array(16); putU64(columnSize,0,0x00000000f6f6f6f6n); putU64(columnSize,8,1n);
  const names=new Uint8Array(36); putU64(names,0,0xffffffffffffffffn); putRef(names,16,0,2,5);
  const attrs=new Uint8Array(44); putU64(attrs,0,BigInt("0xfffffffffffffffc")); putU64(attrs,16,0n); putU32(attrs,24,8); attrs[30]=1;
  const subs=[text,rowSize,columnSize,names,attrs];
  let offset=40+subs.length*24;
  for(let i=0;i<subs.length;i++) {
    const sub=subs[i]!;
    putU64(page,40+i*24,BigInt(offset)); putU64(page,48+i*24,BigInt(sub.length));
    page[56+i*24]=0; page[57+i*24]=0;
    page.set(sub,offset); offset+=sub.length;
  }
  const dataPage=file.subarray(headerSize+pageSize,headerSize+pageSize*2);
  putU16(dataPage,32,0x0100); putU16(dataPage,34,1);
  putF64(dataPage,40,42.25);
  return file;
}


function putU16be(b:Uint8Array,o:number,n:number):void { new DataView(b.buffer,b.byteOffset,b.byteLength).setUint16(o,n,false); }
function putU32be(b:Uint8Array,o:number,n:number):void { new DataView(b.buffer,b.byteOffset,b.byteLength).setUint32(o,n,false); }
function putF64be(b:Uint8Array,o:number,n:number):void { new DataView(b.buffer,b.byteOffset,b.byteLength).setFloat64(o,n,false); }
function putRefBe(b:Uint8Array,o:number,index:number,offset:number,length:number):void {
  putU16be(b,o,index); putU16be(b,o+2,offset); putU16be(b,o+4,length);
}

function putU64be(b:Uint8Array,o:number,n:bigint):void { new DataView(b.buffer,b.byteOffset,b.byteLength).setBigUint64(o,n,false); }
function make64BigEndianFile():Uint8Array {
  const headerSize=8192,pageSize=4096;
  const file=new Uint8Array(headerSize+pageSize*2);
  const magic=[0,0,0,0,0,0,0,0,0,0,0,0,0xc2,0xea,0x81,0x60,0xb3,0x14,0x11,0xcf,0xbd,0x92,0x08,0,0x09,0xc7,0x31,0x8c,0x18,0x1f,0x10,0x11];
  file.set(magic,0); file[32]=0x33; file[35]=0x33; file[37]=0; file[70]=20;
  file.set(new TextEncoder().encode("WORK.BIG64"),92);
  putU32be(file,200,headerSize); putU32be(file,204,pageSize); putU64be(file,208,2n);

  const page=file.subarray(headerSize,headerSize+pageSize);
  putU16be(page,32,0); putU16be(page,36,5);
  const text=new Uint8Array(20);
  putU32be(text,0,0xffffffff); putU32be(text,4,0xfffffffd); putU16be(text,8,0);
  text.set(new TextEncoder().encode("score"),10);
  const rowSize=new Uint8Array(256);
  putU32be(rowSize,0,0xf7f7f7f7); putU32be(rowSize,4,0);
  putU64be(rowSize,40,8n); putU64be(rowSize,48,1n);
  putU64be(rowSize,56,0n); putU64be(rowSize,120,1n);
  putRefBe(rowSize,126,0,2,0); putRefBe(rowSize,138,0,2,0);
  const columnSize=new Uint8Array(16);
  putU32be(columnSize,0,0xf6f6f6f6); putU32be(columnSize,4,0); putU64be(columnSize,8,1n);
  const names=new Uint8Array(36);
  putU32be(names,0,0xffffffff); putU32be(names,4,0xffffffff); putRefBe(names,16,0,2,5);
  const attrs=new Uint8Array(44);
  putU32be(attrs,0,0xffffffff); putU32be(attrs,4,0xfffffffc);
  putU64be(attrs,16,0n); putU32be(attrs,24,8); attrs[30]=1;
  const subs=[text,rowSize,columnSize,names,attrs];
  let offset=40+subs.length*24;
  for(let i=0;i<subs.length;i++) {
    const sub=subs[i]!;
    putU64be(page,40+i*24,BigInt(offset)); putU64be(page,48+i*24,BigInt(sub.length));
    page[56+i*24]=0; page[57+i*24]=0;
    page.set(sub,offset); offset+=sub.length;
  }
  const dataPage=file.subarray(headerSize+pageSize,headerSize+pageSize*2);
  putU16be(dataPage,32,0x0100); putU16be(dataPage,34,1);
  putF64be(dataPage,40,-17.625);
  return file;
}

function makeBigEndian32File():Uint8Array {
  const headerSize=1024,pageSize=4096;
  const file=new Uint8Array(headerSize+pageSize*2);
  const magic=[0,0,0,0,0,0,0,0,0,0,0,0,0xc2,0xea,0x81,0x60,0xb3,0x14,0x11,0xcf,0xbd,0x92,0x08,0,0x09,0xc7,0x31,0x8c,0x18,0x1f,0x10,0x11];
  file.set(magic,0); file[32]=0x22; file[35]=0x22; file[37]=0; file[70]=20;
  file.set(new TextEncoder().encode("WORK.BIG"),92);
  putU32be(file,196,headerSize); putU32be(file,200,pageSize); putU32be(file,204,2);
  const page=file.subarray(headerSize,headerSize+pageSize);
  putU16be(page,16,0); putU16be(page,20,5);
  const text=new Uint8Array(16); putU32be(text,0,0xfffffffd); putU16be(text,4,4);
  text.set(new TextEncoder().encode("score"),6);
  const rowSize=new Uint8Array(256); putU32be(rowSize,0,0xf7f7f7f7); putU32be(rowSize,20,8); putU32be(rowSize,24,1);
  putU32be(rowSize,28,0); putU32be(rowSize,60,1); putRefBe(rowSize,126,0,2,0); putRefBe(rowSize,138,0,2,0);
  const columnSize=new Uint8Array(8); putU32be(columnSize,0,0xf6f6f6f6); putU32be(columnSize,4,1);
  const names=new Uint8Array(28); putU32be(names,0,0xffffffff); putRefBe(names,12,0,2,5);
  const attrs=new Uint8Array(32); putU32be(attrs,0,0xfffffffc); putU32be(attrs,12,0); putU32be(attrs,16,8); attrs[22]=1;
  const subs=[text,rowSize,columnSize,names,attrs]; let offset=24+subs.length*12;
  for(let i=0;i<subs.length;i++) {
    const sub=subs[i]!;
    putU32be(page,24+i*12,offset); putU32be(page,28+i*12,sub.length);
    page[32+i*12]=0; page[33+i*12]=0; page.set(sub,offset); offset+=sub.length;
  }
  const dataPage=file.subarray(headerSize+pageSize,headerSize+pageSize*2);
  putU16be(dataPage,16,0x0100); putU16be(dataPage,18,1); putF64be(dataPage,24,9.75);
  return file;
}

describe("SAS7BDAT reader", () => {
  it("recreates and loads the archived manual fixture byte-for-byte", async () => {
    const fixture = makeFile();
    expect(fixture).toHaveLength(9216);
    expect(await sha256Hex(fixture))
      .toBe("0b11166644462e32144fa7f150c6a72de99d76e63ae168cdeaa39efdfeb655bd");
    const loaded = await loadFileBytes(fixture, "synthetic-sas7bdat.sas7bdat");
    const data = readSas7bdat(loaded);
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([12.5, -3.25]);
  });

  it("caps mixed-page capacity at the declared total row count", () => {
    const file = makeFile();
    const page = file.subarray(1024, 1024 + 4096);
    const rowSizeOffset = new DataView(page.buffer, page.byteOffset, page.byteLength).getUint32(24 + 12, true);
    putU32(page, rowSizeOffset + 60, 10);
    const data = readSas7bdat(file);
    expect(data.nrow).toBe(2);
    expect(data.columns.score).toEqual([12.5, -3.25]);
  });

  it("reads metadata subheaders when the pointer data flag is set", () => {
    const file = makeFile();
    const page = file.subarray(1024, 1024 + 4096);
    // The text and column-attribute subheaders in this valid fixture carry
    // the pointer's data flag; that flag does not make their metadata opaque.
    page[33] = 1;
    page[33 + 4 * 12] = 1;
    const data = readSas7bdat(file);
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([12.5, -3.25]);
  });

  it("excludes deleted rows using the page bitmap", () => {
    const data = readSas7bdat(makeDeletedRowFile());
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([-3.25]);
    expect(data.nrow).toBe(1);
    expect(data.metadata.deletedRows).toBe(1);
  });

  it("resolves a moved-row reference to its original compressed pointer", () => {
    const data = readSas7bdat(makeCompressedMovedRowFile());
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([12.5]);
    expect(data.nrow).toBe(1);
    expect(data.metadata.compression).toBe("RLE");
  });

  it("resolves a moved-row reference to its original uncompressed pointer", () => {
    const data = readSas7bdat(makeMovedRowFile());
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([42.5]);
    expect(data.nrow).toBe(1);
  });

  it.each(["RLE", "RDC"] as const)("reads an end-to-end %s compressed SAS7BDAT row page", (algorithm) => {
    const file = makeCompressedFile(algorithm);
    const data = readSas7bdat(file);
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([12.5]);
    expect(data.metadata.compression).toBe(algorithm);
    expect(data.nrow).toBe(1);
  });

  it.each([
    ["64-bit little-endian RLE", true, "RLE"],
    ["64-bit little-endian RDC", true, "RDC"],
    ["64-bit big-endian RLE", false, "RLE"],
    ["64-bit big-endian RDC", false, "RDC"]
  ] as const)("resolves %s compressed moved-row references", (_label, littleEndian, algorithm) => {
    const data = readSas7bdat(makeCompressed64MovedRowFile(littleEndian, algorithm));
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([12.5]);
    expect(data.metadata.compression).toBe(algorithm);
    expect(data.nrow).toBe(1);
    expect(data.metadata.bitness).toBe(64);
    expect(data.metadata.byteOrder).toBe(littleEndian ? "little" : "big");
  });

  it.each([
    ["64-bit little-endian RLE", true, "RLE"],
    ["64-bit little-endian RDC", true, "RDC"],
    ["64-bit big-endian RLE", false, "RLE"],
    ["64-bit big-endian RDC", false, "RDC"]
  ] as const)("reads %s compressed SAS7BDAT pages", (_label, littleEndian, algorithm) => {
    const data = readSas7bdat(makeCompressed64File(littleEndian, algorithm));
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([12.5]);
    expect(data.metadata.compression).toBe(algorithm);
    expect(data.nrow).toBe(1);
    expect(data.metadata.bitness).toBe(64);
    expect(data.metadata.byteOrder).toBe(littleEndian ? "little" : "big");
  });

  it("reads a 32-bit little-endian uncompressed file with metadata and numeric rows", () => {
    const data=readSas7bdat(makeFile());
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([12.5,-3.25]);
    expect(data.metadata.tableName).toBe("WORK.TEST");
    expect(data.metadata.bitness).toBe(32);
    expect(data.metadata.compression).toBe("none");
    expect(data.metadata.variables[0]?.type).toBe("numeric");
  });



  it("reads a 32-bit big-endian file",()=>{
    const data=readSas7bdat(makeBigEndian32File());
    expect(data.columns.score).toEqual([9.75]);
    expect(data.metadata.byteOrder).toBe("big");
  });


  it("reads a 64-bit big-endian file with 64-bit page pointers and subheaders", () => {
    const data=readSas7bdat(make64BigEndianFile());
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([-17.625]);
    expect(data.metadata.tableName).toBe("WORK.BIG64");
    expect(data.metadata.bitness).toBe(64);
    expect(data.metadata.byteOrder).toBe("big");
  });

  it("reads a 64-bit little-endian file with 64-bit page pointers", () => {
    const data=readSas7bdat(make64File());
    expect(data.names).toEqual(["score"]);
    expect(data.columns.score).toEqual([42.25]);
    expect(data.metadata.bitness).toBe(64);
  });

  it("reports structured signature and page-limit context", () => {
    const invalid = makeFile();
    invalid[12] = 0;
    let signatureError: unknown;
    try {
      readSas7bdat(invalid);
    } catch (error) {
      signatureError = error;
    }
    expect(signatureError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(signatureError).toBeInstanceOf(SyntaxError);
    expect(signatureError).toMatchObject({
      format: "SAS7BDAT",
      code: "INVALID_SIGNATURE",
      offset: 0,
      section: "file-header"
    });

    let limitError: unknown;
    try {
      readSas7bdat(makeFile(), { maxPages: 1 });
    } catch (error) {
      limitError = error;
    }
    expect(limitError).toBeInstanceOf(BinaryFormatRangeError);
    expect(limitError).toBeInstanceOf(RangeError);
    expect(limitError).toMatchObject({
      format: "SAS7BDAT",
      code: "PAGE_LIMIT",
      section: "file-header"
    });
  });

  it.each([
    ["64-bit little-endian", make64File, putU64],
    ["64-bit big-endian", make64BigEndianFile, putU64be]
  ] as const)("validates %s uncompressed subheader pointers", (_label, make, put64) => {
    const malformed = make();
    const metadataPage = malformed.subarray(8192, 8192 + 4096);
    put64(metadataPage, 40, 0xfffffffffffffff0n);
    let error: unknown;
    try {
      readSas7bdat(malformed);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(BinaryFormatRangeError);
    expect(error).toMatchObject({
      format: "SAS7BDAT",
      code: "INTEGER_OUT_OF_RANGE",
      offset: 8192 + 40,
      section: "page-subheader-pointer"
    });
  });

  it("rejects invalid signatures and malformed page pointers", () => {
    const invalid=makeFile(); invalid[12]=0;
    expect(()=>readSas7bdat(invalid)).toThrow(/signature/);
    const malformed=makeFile(); putU32(malformed,1024+24+4*12,0xfffffff0);
    expect(()=>readSas7bdat(malformed)).toThrowError(expect.objectContaining({
      name: "BinaryFormatSyntaxError",
      format: "SAS7BDAT",
      code: "INVALID_SUBHEADER_POINTER",
      offset: 1024 + 24 + 4 * 12,
      section: "page-subheader-pointer"
    }));
  });

  it("rejects out-of-range SAS7BDAT resource options as TypeError", () => {
    expect(() => readSas7bdat(makeFile(), { maxColumns: 0 })).toThrow(TypeError);
    expect(() => readSas7bdat(makeFile(), { maxColumns: 100_001 })).toThrow(TypeError);
    expect(() => readSas7bdat(makeFile(), { maxPageSize: 512 })).toThrow(TypeError);
    expect(() => readSas7bdat(makeFile(), { maxPages: 0 })).toThrow(TypeError);
  });

  it("enforces configured row and page limits", () => {
    expect(()=>readSas7bdat(makeFile(),{maxRows:1})).toThrow(/row count/);
    expect(()=>readSas7bdat(makeFile(),{maxPageSize:1024})).toThrow(/page size/);
  });

  it("reports structured SAS7BDAT page and metadata-subheader errors", () => {
    const pointerTable = makeFile();
    const page = pointerTable.subarray(1024, 1024 + 4096);
    putU16(page, 20, 500);
    let pointerError: unknown;
    try {
      readSas7bdat(pointerTable);
    } catch (error) {
      pointerError = error;
    }
    expect(pointerError).toBeInstanceOf(BinaryFormatRangeError);
    expect(pointerError).toMatchObject({
      format: "SAS7BDAT",
      code: "TRUNCATED_POINTER_TABLE",
      offset: 1024 + 20,
      section: "page-header"
    });

    const shortRowSize = makeFile();
    const rowPage = shortRowSize.subarray(1024, 1024 + 4096);
    const rowSubheaderOffset = new DataView(rowPage.buffer, rowPage.byteOffset, rowPage.byteLength).getUint32(24 + 12, true);
    putU32(rowPage, 28 + 12, 100);
    let rowSizeError: unknown;
    try {
      readSas7bdat(shortRowSize);
    } catch (error) {
      rowSizeError = error;
    }
    expect(rowSizeError).toBeInstanceOf(BinaryFormatRangeError);
    expect(rowSizeError).toMatchObject({
      format: "SAS7BDAT",
      code: "TRUNCATED_ROW_SIZE_SUBHEADER",
      offset: 1024 + rowSubheaderOffset,
      section: "row-size-subheader"
    });

    const invalidColumnCount = makeFile();
    const columnPage = invalidColumnCount.subarray(1024, 1024 + 4096);
    const columnSubheaderOffset = new DataView(columnPage.buffer, columnPage.byteOffset, columnPage.byteLength).getUint32(24 + 2 * 12, true);
    putU32(columnPage, columnSubheaderOffset + 4, 0);
    let columnCountError: unknown;
    try {
      readSas7bdat(invalidColumnCount);
    } catch (error) {
      columnCountError = error;
    }
    expect(columnCountError).toBeInstanceOf(BinaryFormatRangeError);
    expect(columnCountError).toMatchObject({
      format: "SAS7BDAT",
      code: "INVALID_COLUMN_COUNT",
      offset: 1024 + columnSubheaderOffset + 4,
      section: "column-size-subheader"
    });
  });

  it("reports exact SAS7BDAT attribute offsets for invalid numeric widths and column layouts", () => {
    const invalidWidth = makeFile();
    const page = invalidWidth.subarray(1024, 1024 + 4096);
    const attrsOffset = new DataView(page.buffer, page.byteOffset, page.byteLength).getUint32(24 + 4 * 12, true);
    putU32(page, attrsOffset + 16, 2);
    expect(() => readSas7bdat(invalidWidth)).toThrowError(expect.objectContaining({
      name: "BinaryFormatSyntaxError",
      format: "SAS7BDAT",
      code: "INVALID_NUMERIC_STORAGE_WIDTH",
      offset: 1024 + attrsOffset + 16,
      section: "column-attributes"
    }));

    const invalidLayout = makeFile();
    const layoutPage = invalidLayout.subarray(1024, 1024 + 4096);
    const layoutAttrsOffset = new DataView(layoutPage.buffer, layoutPage.byteOffset, layoutPage.byteLength).getUint32(24 + 4 * 12, true);
    putU32(layoutPage, layoutAttrsOffset + 12, 1);
    expect(() => readSas7bdat(invalidLayout)).toThrowError(expect.objectContaining({
      name: "BinaryFormatSyntaxError",
      format: "SAS7BDAT",
      code: "INVALID_COLUMN_LAYOUT",
      offset: 1024 + layoutAttrsOffset + 12,
      section: "column-attributes"
    }));
  });

});
