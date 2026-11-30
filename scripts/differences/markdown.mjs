// The block structure of docs/differences-from-r.md and its Japanese version, for the differences database
// (differences/, scripts/differences.mjs). Written for rStats.js.
//
// A document is a sequence of blocks, each a run of whole lines:
//   heading  a line "#".."######" + space
//   blank    an empty line
//   item     a list item "- ..." with its continuation lines (indented by two spaces, nested items included)
//   table    consecutive lines starting with "|": the header and the separator, then one row per line
//   para     any other run of lines up to a blank line, a heading, an item or a table
// Joining the blocks' lines with "\n" gives the document back exactly (the final newline is kept as an empty last
// line), so the database can hold every item and table row as an entry and still regenerate the documents byte for
// byte.

/** Splits a Markdown text into blocks: { type, lines } */
export function parseBlocks(text) {
  const lines = text.split("\n");
  const blocks = [];
  let i = 0;
  const isHeading = (l) => /^#{1,6} /.test(l);
  const isItem = (l) => /^- /.test(l);
  const isTable = (l) => /^\|/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (l === "") {
      blocks.push({ type: "blank", lines: [l] });
      i++;
    } else if (isHeading(l)) {
      blocks.push({ type: "heading", level: l.match(/^#+/)[0].length, lines: [l] });
      i++;
    } else if (isItem(l)) {
      const run = [l];
      i++;
      while (i < lines.length && /^ {2}/.test(lines[i])) run.push(lines[i++]);
      blocks.push({ type: "item", lines: run });
    } else if (isTable(l)) {
      const run = [];
      while (i < lines.length && isTable(lines[i])) run.push(lines[i++]);
      blocks.push({ type: "table", lines: run });
    } else {
      const run = [];
      while (i < lines.length && lines[i] !== "" && !isHeading(lines[i]) && !isItem(lines[i]) && !isTable(lines[i])) run.push(lines[i++]);
      blocks.push({ type: "para", lines: run });
    }
  }
  return blocks;
}

/** The text of a heading line without its "#"s */
export const headingText = (line) => line.replace(/^#+ /, "");
