// A small formatter of R code for the demo's code blocks (there is no R formatter in JavaScript). It only adds and
// removes white space: statements of a block (and of the top level) go on their own lines, and a call or an index
// that does not fit the width is broken after its commas, with the arguments indented (short arguments such as the
// numbers and strings of a data vector are packed). R ends a statement at a line break only outside brackets, and the
// formatter breaks only inside ( ), [ ] and after { or before }, so the code means the same. `;` between statements
// becomes a line break.

const WIDTH = 80;
const STEP = 2;

/** The tokens of R code: strings, comments, backquoted names, brackets, commas, semicolons, line breaks, white space, other text */
export function tokenize(src) {
  const out = [];
  let i = 0;
  const push = (t, v) => out.push({ t, v });
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === "\\" ? 2 : 1;
      push(c === "`" ? "text" : "str", src.slice(i, j + 1));
      i = j + 1;
    } else if (c === "#") {
      let j = i;
      while (j < src.length && src[j] !== "\n") j++;
      push("cmt", src.slice(i, j));
      i = j;
    } else if (c === "\n") {
      push("nl", c);
      i++;
    } else if (c === " " || c === "\t" || c === "\r") {
      let j = i;
      while (j < src.length && (src[j] === " " || src[j] === "\t" || src[j] === "\r")) j++;
      push("ws", " ");
      i = j;
    } else if ("([{".includes(c)) {
      // [[ is one bracket for the structure; its closing ]] is matched as two ]
      push("open", c);
      i++;
    } else if (")]}".includes(c)) {
      push("close", c);
      i++;
    } else if (c === ",") {
      push("comma", c);
      i++;
    } else if (c === ";") {
      push("semi", c);
      i++;
    } else {
      let j = i;
      while (j < src.length && !"\"'`#\n \t\r([{)]},;".includes(src[j])) j++;
      push("text", src.slice(i, j));
      i = j;
    }
  }
  return out;
}

// The tree: a sequence is a list of items; an item is { k: "atom", v } (text, a string, a comment, one space),
// { k: "group", open, close, args: [sequence] } for ( ) and [ ], or { k: "block", stmts: [sequence] } for { }.

function parse(tokens) {
  let i = 0;
  const closing = { "(": ")", "[": "]", "{": "}" };
  // a sequence up to a separator of its context
  function seq(stop) {
    const items = [];
    while (i < tokens.length) {
      const tk = tokens[i];
      if (stop(tk)) break;
      i++;
      if (tk.t === "open" && tk.v === "{") items.push(block());
      else if (tk.t === "open") items.push(group(tk.v));
      else if (tk.t === "ws") items.push({ k: "atom", v: " " });
      else if (tk.t === "nl") items.push({ k: "atom", v: " " });
      else if (tk.t === "close") items.push({ k: "atom", v: tk.v }); // unbalanced: kept as text
      else items.push({ k: "atom", v: tk.v, cmt: tk.t === "cmt" });
    }
    return items;
  }
  function group(open) {
    const args = [];
    for (;;) {
      args.push(seq((tk) => tk.t === "comma" || tk.t === "close"));
      const tk = tokens[i];
      if (!tk) break;
      i++;
      if (tk.t === "close") break;
    }
    return { k: "group", open, close: closing[open], args };
  }
  // statements end at ; or a line break (a line break inside brackets is consumed by the inner sequence)
  function stmts(end) {
    const out = [];
    for (;;) {
      out.push(seq((tk) => tk.t === "semi" || tk.t === "nl" || end(tk)));
      const tk = tokens[i];
      if (!tk || end(tk)) break;
      i++;
    }
    return out;
  }
  function block() {
    const s = stmts((tk) => tk.t === "close");
    if (tokens[i]?.t === "close") i++;
    return { k: "block", stmts: s };
  }
  return stmts(() => false);
}

const trim = (items) => {
  let a = 0;
  let b = items.length;
  while (a < b && items[a].k === "atom" && items[a].v === " ") a++;
  while (b > a && items[b - 1].k === "atom" && items[b - 1].v === " ") b--;
  return items.slice(a, b);
};
const nonEmpty = (stmts) => stmts.map(trim).filter((s) => s.length);

/** The code of a sequence on one line (null when it cannot be: a comment, a block of several statements) */
function flat(items) {
  let s = "";
  for (const it of trim(items)) {
    if (it.k === "atom") {
      if (it.cmt) return null;
      if (it.v === " " && s.endsWith(" ")) continue;
      s += it.v;
    } else if (it.k === "group") {
      const args = it.args.map((a) => flat(a));
      if (args.some((a) => a === null)) return null;
      s += it.open + args.join(", ") + it.close;
    } else {
      const st = nonEmpty(it.stmts);
      if (st.length > 1) return null;
      const one = st.length ? flat(st[0]) : "";
      if (one === null) return null;
      s += one ? `{ ${one} }` : "{}";
    }
  }
  return s;
}

const simple = (items) => trim(items).every((it) => it.k === "atom" && !it.cmt);

/** Lines of a sequence starting at column `col` with the indentation `ind` of its continuation lines */
function layout(items, ind, col, width) {
  const f = flat(items);
  if (f !== null && col + f.length <= width) return [f];
  const lines = [""];
  let afterComment = false;
  const add = (s) => {
    // the line break after a comment, made only when something follows on the statement
    if (afterComment && s !== " ") {
      lines.push(" ".repeat(ind));
      afterComment = false;
    }
    lines[lines.length - 1] += s;
  };
  const cur = () => (lines.length === 1 ? col : 0) + lines[lines.length - 1].length;
  const its = trim(items);
  // the text that follows an item on its line up to the next bracket (such as "$counts" after "hist(...)")
  const tail = (k) => {
    let s = "";
    for (let j = k + 1; j < its.length && its[j].k === "atom" && !its[j].cmt; j++) s += its[j].v;
    return s.length;
  };
  its.forEach((it, k) => {
    if (it.k === "atom") {
      if (it.v === " " && lines[lines.length - 1].endsWith(" ")) return;
      add(it.v);
      if (it.cmt) afterComment = true;
    } else if (it.k === "group") {
      const g = flat([it]);
      if (g !== null && cur() + g.length + tail(k) <= width) {
        add(g);
        return;
      }
      const inner = ind + STEP;
      const args = it.args.map(trim);
      add(it.open);
      if (args.every(simple)) {
        // pack short arguments up to the width
        let line = " ".repeat(inner);
        args.forEach((a, k) => {
          const piece = flat(a) + (k < args.length - 1 ? "," : "");
          if (line.trim() && line.length + 1 + piece.length > width) {
            lines.push(line);
            line = " ".repeat(inner) + piece;
          } else line += (line.trim() ? " " : "") + piece;
        });
        lines.push(line);
      } else {
        args.forEach((a, k) => {
          // (the comma after an argument counts in its width)
          const sub = layout(a, inner, inner, k < args.length - 1 ? width - 1 : width);
          sub[0] = " ".repeat(inner) + sub[0];
          if (k < args.length - 1) sub[sub.length - 1] += ",";
          lines.push(...sub);
        });
      }
      lines.push(" ".repeat(ind) + it.close);
    } else {
      const st = nonEmpty(it.stmts);
      const one = st.length === 1 ? flat(st[0]) : st.length ? null : "";
      if (one !== null && cur() + one.length + 4 + tail(k) <= width) {
        add(one ? `{ ${one} }` : "{}");
        return;
      }
      const inner = ind + STEP;
      add("{");
      for (const s of st) {
        const sub = layout(s, inner, inner, width);
        sub[0] = " ".repeat(inner) + sub[0];
        lines.push(...sub);
      }
      lines.push(" ".repeat(ind) + "}");
    }
  });
  return lines.map((l) => l.replace(/\s+$/, ""));
}

/** R code formatted for reading */
export function formatR(src, width = WIDTH) {
  const top = nonEmpty(parse(tokenize(src)));
  return top.flatMap((s) => layout(s, 0, 0, width)).join("\n");
}
