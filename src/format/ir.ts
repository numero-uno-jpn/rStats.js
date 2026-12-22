// The language-neutral intermediate form of format(): blocks of texts that are either final strings (numbers, names
// from the result) or keys of a locale's dictionaries with parameters. The renderers (text, Markdown) look the keys
// up. Written for rStats.js (no ported code).

/**
 * A final string, or a key of the locale's dictionaries (a label, a message with parameters, a term carried by a
 * result, an explanation), or a join of such texts.
 *
 * @category Output
 */
export type Text =
  | string
  | {
      /** The key of a sentence in the locale's `messages` */
      msg: string;
      /** The texts put in its `{name}` placeholders */
      params?: Record<string, Text>;
    }
  | {
      /** The name of a property, looked up in the locale's `labels` */
      label: string;
      /**
       * The key of `labels` for the sense meant, when results use the name in more than one (`frequency`: counts, or a
       * seasonal period); a locale without it uses its word for `label`
       */
      sense?: string;
    }
  | {
      /** An English string carried by a result (a method, the name of an estimate), looked up in the locale's `terms` */
      term: string;
    }
  | {
      /** Texts shown one after another */
      join: Text[];
      /** What is put between them */
      sep: string;
    }
  | {
      /** The property whose explanation is shown */
      explain: string;
      /** The family whose explanations are used (`"htest"`) */
      family: string;
    };

/**
 * One block of {@link toBlocks}' output: a heading, a line, aligned fields, a table, a list or a note.
 *
 * @category Output
 */
export type Block =
  | {
      /** A heading (a test's method, a model's kind) */
      type: "title";
      /** The heading */
      text: Text;
    }
  | {
      /** A sentence on a line of its own */
      type: "line";
      /** The sentence */
      text: Text;
    }
  | {
      /** Rows of "label: value", aligned */
      type: "fields";
      /** A heading above the rows */
      title?: Text;
      /** The rows */
      rows: {
        /** The label (empty for a value alone) */
        label: Text;
        /** The value */
        value: Text;
      }[];
    }
  | {
      /** A table with column heads and optional row names */
      type: "table";
      /** A heading above the table */
      title?: Text;
      /** The column heads */
      columns: Text[];
      /** The row names */
      rowNames?: Text[];
      /** The cells, row by row */
      cells: Text[][];
    }
  | {
      /** A list under a heading (warnings, messages) */
      type: "list";
      /** The heading */
      title: Text;
      /** The items */
      items: string[];
    }
  | {
      /** A remark after the rest (how many rows of a long table were left out) */
      type: "note";
      /** The remark */
      text: Text;
      /**
       * A hint for the programmer (the properties not shown, how to show them), in English whatever the locale: it is
       * left out of {@link format}'s text, and {@link print} writes it after the text (from 1.40.1)
       */
      developer?: boolean;
    };
