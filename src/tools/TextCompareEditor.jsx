import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import {
  Compartment,
  EditorSelection,
  EditorState,
  Prec,
  StateEffect,
  StateField,
  Transaction,
} from "@codemirror/state";
import {
  Decoration,
  EditorView,
  GutterMarker,
  WidgetType,
  drawSelection,
  gutter,
  highlightWhitespace,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import {
  defaultKeymap,
  deleteGroupBackward,
  deleteGroupForward,
  deleteLine,
  deleteLineBoundaryBackward,
  deleteToLineEnd,
  history,
  historyKeymap,
  indentLess,
  indentMore,
  indentWithTab,
  isolateHistory,
  redo,
  undo,
} from "@codemirror/commands";
import {
  StreamLanguage,
  defaultHighlightStyle,
  indentUnit,
  syntaxHighlighting,
} from "@codemirror/language";
import {
  closeSearchPanel,
  findNext,
  findPrevious,
  gotoLine,
  openSearchPanel,
  replaceAll,
  replaceNext,
  search,
  searchKeymap,
  selectMatches,
} from "@codemirror/search";
import { CHINESE_PHRASES } from "./code-editor-config";

// All line numbers in the public API and comparison model are zero based.
// Alignment only affects decorations: the document is always the original text.
const setAlignment = StateEffect.define();
const externalEdit = Transaction.userEvent.of("input.compare-command");
const languageCache = new Map();
const alignmentGroups = new WeakMap();

class BookmarkMarker extends GutterMarker {
  constructor(number, language) {
    super();
    this.number = number;
    this.language = language;
  }
  eq(other) {
    return this.number === other.number && this.language === other.language;
  }
  toDOM() {
    const marker = document.createElement("span");
    marker.className = "tc-bookmark-marker";
    marker.textContent = String(this.number);
    marker.title =
      this.language === "en"
        ? `Bookmark ${this.number}`
        : `书签 ${this.number}`;
    marker.setAttribute("aria-label", marker.title);
    return marker;
  }
}

class AlignmentSpace extends WidgetType {
  constructor(rows, offsets, height, selected) {
    super();
    this.rows = rows;
    this.offsets = offsets;
    this.row = rows[0];
    this.lastRow = rows[rows.length - 1];
    this.height = height;
    this.selected = selected;
  }
  rowAtOffset(offset) {
    let low = 0,
      high = this.rows.length;
    while (low + 1 < high) {
      const middle = (low + high) >>> 1;
      if (this.offsets[middle] <= offset) low = middle;
      else high = middle;
    }
    return this.rows[low];
  }
  eq(other) {
    return (
      this.row === other.row &&
      this.lastRow === other.lastRow &&
      this.height === other.height &&
      this.selected === other.selected &&
      this.rows.length === other.rows.length &&
      this.rows.every(
        (row, i) =>
          row === other.rows[i] && this.offsets[i] === other.offsets[i],
      )
    );
  }
  toDOM() {
    const dom = document.createElement("div");
    dom.className = `tc-spacer${this.selected ? " tc-spacer--selected" : ""}`;
    dom.dataset.row = String(this.row);
    dom.dataset.lastRow = String(this.lastRow);
    dom.tcAlignment = this;
    dom.style.height = `${this.height}px`;
    dom.setAttribute("aria-hidden", "true");
    return dom;
  }
  get estimatedHeight() {
    return this.height;
  }
  ignoreEvent() {
    return false;
  }
}

class CollapsedLines extends WidgetType {
  constructor(count, fromRow, toRow, language, expand) {
    super();
    Object.assign(this, { count, fromRow, toRow, language, expand });
  }
  eq(other) {
    return (
      this.count === other.count &&
      this.fromRow === other.fromRow &&
      this.toRow === other.toRow &&
      this.language === other.language
    );
  }
  toDOM() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tc-filtered-lines";
    button.textContent =
      this.language === "en"
        ? `+ ${this.count} filtered lines`
        : `+ ${this.count} 个过滤行`;
    button.addEventListener("click", () =>
      this.expand?.(this.fromRow, this.toRow),
    );
    return button;
  }
  get estimatedHeight() {
    return 19;
  }
  ignoreEvent() {
    return true;
  }
}

function lineHeight(settings) {
  return Math.max(9, Math.min(32, Number(settings?.fontSize) || 13)) * 1.6;
}
function clampLine(doc, line) {
  return doc.line(Math.max(1, Math.min(doc.lines, Number(line) + 1 || 1)));
}
function rowForLine(config, line) {
  return config.lineRows.get(line) ?? -1;
}

function buildAlignment(state, config) {
  if (!config?.result?.rows?.length) return Decoration.none;
  const { result, side, visible, selectedRow, heights, settings } = config;
  const ranges = [];
  const visibleLines = new Set();
  const minimum = lineHeight(settings);
  const positions = new Int32Array(state.doc.lines);
  let pos = 0;
  for (let i = 0; i < state.doc.lines; i++) {
    positions[i] = pos;
    pos += state.doc.line(i + 1).length + 1;
  }
  const previousPositions = new Int32Array(result.rows.length);
  let previousPosition = 0;
  for (let i = 0; i < result.rows.length; i++) {
    previousPositions[i] = previousPosition;
    const number = result.rows[i][side];
    if (
      visible.has(i) &&
      number != null &&
      number >= 0 &&
      number < positions.length
    )
      previousPosition = state.doc.line(number + 1).to;
  }
  // Walk backwards so insertion-only rows can attach before the next real line.
  let nextPosition = state.doc.length;
  let followingVisibleLine = false;
  const spacers = [];
  for (let i = result.rows.length - 1; i >= 0; i--) {
    const row = result.rows[i];
    const number = row[side];
    if (!visible.has(i)) continue;
    if (number != null && number >= 0 && number < positions.length) {
      nextPosition = positions[number];
      followingVisibleLine = true;
    }
    if (number == null) {
      spacers.push({
        from: followingVisibleLine ? nextPosition : previousPositions[i],
        row: i,
        after: !followingVisibleLine,
      });
      continue;
    }
    if (number < 0 || number >= positions.length) continue;
    visibleLines.add(number);
    const line = state.doc.line(number + 1);
    const status = row.status || "same";
    const classes = [`tc-line--${status}`];
    if (line.length === 0) classes.push("tc-line--empty");
    const height = Math.max(minimum, heights?.get(i) || 0);
    ranges.push(
      Decoration.line({
        attributes: {
          class: classes.join(" "),
          "data-row": String(i),
          style: `min-height:${height}px`,
        },
      }).range(line.from),
    );
    const marks = row[`${side}Marks`] || [];
    for (const mark of marks) {
      const from = line.from + Math.max(0, Math.min(line.length, mark.from));
      const to = line.from + Math.max(0, Math.min(line.length, mark.to));
      if (to > from)
        ranges.push(
          Decoration.mark({ class: `tc-mark--${status}` }).range(from, to),
        );
    }
  }
  if (state.doc.length === 0 && visibleLines.size === 0) {
    // CM requires one empty document line; it is not a comparison row.
    ranges.push(
      Decoration.line({
        attributes: {
          class: "tc-line--virtual-empty",
          style: "height:0;min-height:0;line-height:0;padding:0;font-size:0",
        },
      }).range(0),
    );
  }
  // Consecutive missing rows use one widget, avoiding quadratic DOM growth.
  spacers.reverse();
  for (let i = 0; i < spacers.length;) {
    const first = spacers[i];
    let height = 0;
    let selected = false;
    const rowIndices = [];
    const offsets = [];
    let j = i;
    while (
      j < spacers.length &&
      spacers[j].from === first.from &&
      spacers[j].after === first.after
    ) {
      rowIndices.push(spacers[j].row);
      offsets.push(height);
      height += Math.max(minimum, heights?.get(spacers[j].row) || 0);
      selected ||= spacers[j].row === selectedRow;
      j++;
    }
    ranges.push(
      Decoration.widget({
        widget: new AlignmentSpace(rowIndices, offsets, height, selected),
        block: true,
        side: first.after ? 1 : -1,
      }).range(first.from),
    );
    i = j;
  }
  // Hide the original lines, including their line breaks, without deleting them.
  for (let i = 0; i < positions.length;) {
    if (visibleLines.has(i)) {
      i++;
      continue;
    }
    const start = i;
    while (i < positions.length && !visibleLines.has(i)) i++;
    const from = positions[start];
    const count =
      i -
      start -
      (i === positions.length &&
      state.doc.length > 0 &&
      state.doc.line(i).length === 0
        ? 1
        : 0);
    const to = i < positions.length ? positions[i] : state.doc.length;
    if (to === from && i === positions.length)
      ranges.push(
        Decoration.line({
          attributes: {
            class: "tc-line--virtual-empty",
            style: "height:0;min-height:0;line-height:0;padding:0;font-size:0",
          },
        }).range(from),
      );
    if (to > from)
      ranges.push(
        Decoration.replace({
          block: true,
          inclusiveStart: true,
          inclusiveEnd: i === positions.length,
          widget:
            config.onExpandRows && count > 0
              ? new CollapsedLines(
                  count,
                  config.lineRows.get(start) ?? 0,
                  config.lineRows.get(i - 1) ?? result.rows.length - 1,
                  config.language,
                  config.onExpandRows,
                )
              : undefined,
        }).range(from, to),
      );
  }
  return Decoration.set(ranges, true);
}

function selectedDecorations(state, config, sectionOnly = false) {
  const row = config.result?.rows?.[config.selectedRow];
  if (!row) return Decoration.none;
  const indices = sectionOnly
    ? config.sections.get(row.section) || []
    : [config.selectedRow];
  const ranges = [];
  for (const index of indices) {
    if (!config.visible.has(index)) continue;
    const item = config.result.rows[index];
    const number = item[config.side];
    if (number == null || number < 0 || number >= state.doc.lines) continue;
    ranges.push(
      Decoration.line({
        class: sectionOnly ? "tc-line--section" : "tc-line--selected",
      }).range(state.doc.line(number + 1).from),
    );
  }
  return Decoration.set(ranges, true);
}

const alignmentField = StateField.define({
  create() {
    return {
      config: null,
      decorations: Decoration.none,
      selected: Decoration.none,
      section: Decoration.none,
    };
  },
  update(value, transaction) {
    const effect = transaction.effects.find((item) => item.is(setAlignment));
    if (effect) {
      const config = effect.value;
      const old = value.config;
      const sameLayout =
        old &&
        old.result === config.result &&
        old.side === config.side &&
        old.visibleKey === config.visibleKey &&
        old.heightRevision === config.heightRevision &&
        old.settings.wrap === config.settings.wrap &&
        old.settings.fontSize === config.settings.fontSize;
      const sameSection =
        sameLayout &&
        old.result?.rows?.[old.selectedRow]?.section ===
          config.result?.rows?.[config.selectedRow]?.section;
      return {
        config,
        decorations: sameLayout
          ? value.decorations
          : buildAlignment(transaction.state, config),
        selected: selectedDecorations(transaction.state, config),
        section: sameSection
          ? value.section
          : selectedDecorations(transaction.state, config, true),
      };
    }
    // Comparison runs asynchronously. Keep edits usable until fresh row indices arrive.
    if (transaction.docChanged)
      return {
        config: value.config,
        decorations: value.decorations.map(transaction.changes),
        selected: value.selected.map(transaction.changes),
        section: value.section.map(transaction.changes),
      };
    return value;
  },
  provide: (field) => [
    EditorView.decorations.from(field, (value) => value.decorations),
    EditorView.decorations.from(field, (value) => value.section),
    EditorView.decorations.from(field, (value) => value.selected),
  ],
});

const theme = EditorView.theme({
  "&": { height: "100%", backgroundColor: "transparent" },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "var(--font-mono, monospace)",
    lineHeight: "1.6",
  },
  ".cm-content": { padding: "4px 0", minHeight: "100%" },
  ".cm-line": { padding: "0 8px" },
  ".cm-gutters": {
    backgroundColor: "var(--bg-secondary, #f8fafc)",
    color: "var(--text-faint, #94a3b8)",
    borderRight: "1px solid var(--border, #e2e8f0)",
  },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 8px", minWidth: "36px" },
  ".tc-bookmark-gutter .cm-gutterElement": { padding: "0 3px" },
  ".tc-bookmark-marker": {
    display: "inline-block",
    minWidth: "13px",
    textAlign: "center",
    borderRadius: "3px",
    fontWeight: "700",
    color: "var(--accent, #2563eb)",
    backgroundColor: "var(--accent-light, #dbeafe)",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-panels": { fontFamily: "var(--font-sans, inherit)", fontSize: "12px" },
  ".tc-spacer": {
    background:
      "repeating-linear-gradient(135deg, transparent, transparent 3px, rgba(128,128,128,.08) 3px, rgba(128,128,128,.08) 4px)",
  },
});

async function loadSyntax(format) {
  const kind = String(format || "")
    .toLowerCase()
    .replace(/^.*\./, "");
  if (!languageCache.has(kind))
    languageCache.set(
      kind,
      (async () => {
        if (
          ["js", "jsx", "javascript", "ts", "tsx", "typescript"].includes(kind)
        ) {
          const { javascript, typescript } =
            await import("@codemirror/legacy-modes/mode/javascript");
          return StreamLanguage.define(
            ["ts", "tsx", "typescript"].includes(kind)
              ? typescript
              : javascript,
          );
        }
        if (
          [
            "c",
            "h",
            "cpp",
            "c++",
            "cc",
            "cxx",
            "hpp",
            "java",
            "cs",
            "csharp",
            "kotlin",
            "kt",
          ].includes(kind)
        ) {
          const modes = await import("@codemirror/legacy-modes/mode/clike");
          const mode = ["java"].includes(kind)
            ? modes.java
            : ["cs", "csharp"].includes(kind)
              ? modes.csharp
              : ["kotlin", "kt"].includes(kind)
                ? modes.kotlin
                : ["c", "h"].includes(kind)
                  ? modes.c
                  : modes.cpp;
          return StreamLanguage.define(mode);
        }
        if (["go", "golang"].includes(kind))
          return StreamLanguage.define(
            (await import("@codemirror/legacy-modes/mode/go")).go,
          );
        if (["rs", "rust"].includes(kind))
          return StreamLanguage.define(
            (await import("@codemirror/legacy-modes/mode/rust")).rust,
          );
        if (["sh", "bash", "zsh", "shell"].includes(kind))
          return StreamLanguage.define(
            (await import("@codemirror/legacy-modes/mode/shell")).shell,
          );
        if (["py", "python"].includes(kind))
          return StreamLanguage.define(
            (await import("@codemirror/legacy-modes/mode/python")).python,
          );
        if (["yml", "yaml"].includes(kind))
          return StreamLanguage.define(
            (await import("@codemirror/legacy-modes/mode/yaml")).yaml,
          );
        if (["json", "jsonc"].includes(kind))
          return (await import("@codemirror/lang-json")).json();
        if (["css", "scss", "less"].includes(kind))
          return (await import("@codemirror/lang-css")).css();
        if (["html", "htm", "vue", "svelte"].includes(kind))
          return (await import("@codemirror/lang-html")).html({
            autoCloseTags: false,
          });
        if (["xml", "svg"].includes(kind))
          return (await import("@codemirror/lang-xml")).xml();
        if (["sql", "mysql", "postgresql"].includes(kind))
          return (await import("@codemirror/lang-sql")).sql();
        if (["php", "phtml"].includes(kind))
          return (await import("@codemirror/lang-php")).php();
        if (["md", "markdown"].includes(kind))
          return (await import("@codemirror/lang-markdown")).markdown();
        return [];
      })(),
    );
  return languageCache.get(kind);
}

export const TextCompareEditor = forwardRef(
  function TextCompareEditor(props, ref) {
    const host = useRef(null);
    const viewRef = useRef(null);
    const latest = useRef(props);
    latest.current = props;
    const configRef = useRef(null);
    const suppression = useRef(0);
    const groupRef = useRef(null);
    const refreshRef = useRef(null);
    const resetRef = useRef(null);
    const syntaxRef = useRef([]);
    const settingsExtensions = useRef([]);
    const languageExtensions = useRef([]);
    const bookmarkExtensions = useRef([]);
    const refreshFrame = useRef(0);
    const sizeMeasureKey = useRef({});
    const reportedSize = useRef({ content: -1, chrome: -1 });
    const compartments = useRef(null);
    if (!compartments.current)
      compartments.current = {
        settings: new Compartment(),
        syntax: new Compartment(),
        language: new Compartment(),
        bookmarks: new Compartment(),
      };

    const refresh = () => {
      const view = viewRef.current;
      const current = latest.current;
      if (!view) return;
      const rows = current.result?.rows || [];
      const previous = configRef.current;
      const sameRows =
        previous?.result === current.result && previous?.side === current.side;
      const lineRows = sameRows ? previous.lineRows : new Map();
      const sections = sameRows ? previous.sections : new Map();
      if (!sameRows)
        rows.forEach((row, i) => {
          if (row[current.side] != null) lineRows.set(row[current.side], i);
          if (row.section != null && row.status !== "same") {
            if (!sections.has(row.section)) sections.set(row.section, []);
            sections.get(row.section).push(i);
          }
        });
      const visible =
        sameRows && previous.visibleKey === current.visibleRows
          ? previous.visible
          : new Set(current.visibleRows ?? rows.map((_, i) => i));
      const config = {
        result: current.result,
        side: current.side,
        visible,
        visibleKey: current.visibleRows,
        selectedRow: current.selectedRow ?? -1,
        lineRows,
        sections,
        settings: current.settings || {},
        language: current.language,
        onExpandRows: current.onExpandRows,
        heights: current.settings?.wrap ? groupRef.current?.heights : undefined,
        heightRevision: current.settings?.wrap
          ? groupRef.current?.revision || 0
          : 0,
      };
      configRef.current = config;
      view.dispatch({ effects: setAlignment.of(config) });
      for (const spacer of view.contentDOM.querySelectorAll(
        ".tc-spacer[data-row]",
      )) {
        spacer.classList.toggle(
          "tc-spacer--selected",
          config.selectedRow >= Number(spacer.dataset.row) &&
            config.selectedRow <= Number(spacer.dataset.lastRow),
        );
      }
    };
    refreshRef.current = refresh;

    const cursor = () => {
      const view = viewRef.current;
      if (!view) return { line: 0, column: 0, row: -1 };
      const pos = view.state.selection.main.head;
      const line = view.state.doc.lineAt(pos);
      return {
        line: line.number - 1,
        column: pos - line.from,
        row: rowForLine(
          configRef.current || { lineRows: new Map() },
          line.number - 1,
        ),
      };
    };
    const reveal = (line, column = 0, select = false) => {
      const view = viewRef.current;
      if (!view) return;
      const target = clampLine(view.state.doc, line);
      const pos =
        target.from + Math.max(0, Math.min(target.length, Number(column) || 0));
      view.dispatch({
        selection: select
          ? { anchor: target.from, head: target.to }
          : { anchor: pos },
        effects: EditorView.scrollIntoView(pos, { y: "center" }),
      });
      view.focus();
    };
    const changeDocument = (text) => {
      const view = viewRef.current;
      if (!view || latest.current.readOnly) return false;
      const current = view.state.doc.toString();
      const next = String(text);
      if (next === current) return true;
      let from = 0;
      while (
        from < current.length &&
        from < next.length &&
        current[from] === next[from]
      )
        from++;
      let oldEnd = current.length;
      let newEnd = next.length;
      while (
        oldEnd > from &&
        newEnd > from &&
        current[oldEnd - 1] === next[newEnd - 1]
      ) {
        oldEnd--;
        newEnd--;
      }
      view.dispatch({
        changes: { from, to: oldEnd, insert: next.slice(from, newEnd) },
        annotations: [externalEdit, isolateHistory.of("full")],
      });
      return true;
    };
    const historyCommand = (command) => {
      const view = viewRef.current;
      if (!view || latest.current.readOnly) return false;
      if (latest.current.settings?.fullEdit !== false) return command(view);
      // Line mode blocks character editing, but copied/deleted sections remain undoable.
      view.dispatch({
        effects: compartments.current.settings.reconfigure([
          Prec.highest(EditorState.readOnly.of(false)),
          ...settingsExtensions.current,
        ]),
      });
      try {
        return command(view);
      } finally {
        view.dispatch({
          effects: compartments.current.settings.reconfigure(
            settingsExtensions.current,
          ),
        });
      }
    };
    const selectVisible = () => {
      const view = viewRef.current;
      const config = configRef.current;
      if (!view || !config) return false;
      const numbers = [];
      for (const index of config.visible) {
        const number = config.result?.rows[index]?.[config.side];
        if (number != null && number >= 0 && number < view.state.doc.lines)
          numbers.push(number);
      }
      numbers.sort((a, b) => a - b);
      const ranges = [];
      for (let i = 0; i < numbers.length;) {
        const first = clampLine(view.state.doc, numbers[i]);
        let last = first;
        while (++i < numbers.length && numbers[i] === last.number)
          last = clampLine(view.state.doc, numbers[i]);
        ranges.push(EditorSelection.range(first.from, last.to));
      }
      if (!ranges.length) return false;
      view.dispatch({
        selection: EditorSelection.create(ranges),
        scrollIntoView: true,
      });
      view.focus();
      return true;
    };
    const insertLine = (after) => {
      const view = viewRef.current;
      if (!view || latest.current.readOnly) return false;
      const line = view.state.doc.lineAt(view.state.selection.main.head);
      const pos = after ? line.to : line.from;
      view.dispatch({
        changes: { from: pos, insert: "\n" },
        selection: { anchor: after ? pos + 1 : pos },
        annotations: [externalEdit, isolateHistory.of("full")],
        scrollIntoView: true,
      });
      view.focus();
      return true;
    };
    const scrollToRow = (row) => {
      const view = viewRef.current;
      const config = configRef.current;
      if (!view || !config) return;
      const target = config.result?.rows[row];
      if (!target) return;
      suppression.current++;
      const side = latest.current.side;
      const line = target[side];
      if (line != null) {
        const block = view.lineBlockAt(clampLine(view.state.doc, line).from);
        const textBlock = Array.isArray(block.type)
          ? block.type.find((item) => item.type === 0)
          : block;
        view.scrollDOM.scrollTop = Math.max(0, textBlock?.top ?? block.top);
      } else {
        let next = null,
          previous = null;
        for (let i = row + 1; i < config.result.rows.length; i++)
          if (config.visible.has(i) && config.result.rows[i][side] != null) {
            next = config.result.rows[i][side];
            break;
          }
        if (next == null)
          for (let i = row - 1; i >= 0; i--)
            if (config.visible.has(i) && config.result.rows[i][side] != null) {
              previous = config.result.rows[i][side];
              break;
            }
        const pos =
          next != null
            ? clampLine(view.state.doc, next).from
            : previous != null
              ? clampLine(view.state.doc, previous).to
              : 0;
        const block = view.lineBlockAt(pos);
        const blocks = Array.isArray(block.type) ? block.type : [block];
        const space = blocks.find(
          (item) =>
            item.widget instanceof AlignmentSpace &&
            item.widget.rows.includes(row),
        );
        if (space)
          view.scrollDOM.scrollTop = Math.max(
            0,
            space.top + space.widget.offsets[space.widget.rows.indexOf(row)],
          );
        else view.scrollDOM.scrollTop = Math.max(0, block.top);
      }
      requestAnimationFrame(() => {
        suppression.current = Math.max(0, suppression.current - 1);
      });
    };

    useImperativeHandle(ref, () => ({
      get view() {
        return viewRef.current;
      },
      focus: () => viewRef.current?.focus(),
      goToLine: reveal,
      selectLines: (from, to = from) => {
        const view = viewRef.current;
        if (!view) return;
        const first = clampLine(view.state.doc, Math.min(from, to));
        const last = clampLine(view.state.doc, Math.max(from, to));
        view.dispatch({
          selection: EditorSelection.single(first.from, last.to),
          effects: EditorView.scrollIntoView(first.from, { y: "center" }),
        });
        view.focus();
      },
      getSelection: () => {
        const view = viewRef.current;
        if (!view) return { fromLine: 0, toLine: 0, text: "", from: 0, to: 0 };
        const ranges = view.state.selection.ranges;
        const first = ranges[0].from;
        const last = ranges[ranges.length - 1].to;
        return {
          fromLine: view.state.doc.lineAt(first).number - 1,
          toLine:
            view.state.doc.lineAt(
              last > first && view.state.doc.lineAt(last).from === last
                ? last - 1
                : last,
            ).number - 1,
          text: ranges
            .map((range) => view.state.sliceDoc(range.from, range.to))
            .join("\n"),
          from: first,
          to: last,
        };
      },
      replaceSelection: (text) => {
        const view = viewRef.current;
        if (!view || latest.current.readOnly) return false;
        view.dispatch({
          ...view.state.replaceSelection(String(text)),
          annotations: [externalEdit, isolateHistory.of("full")],
          scrollIntoView: true,
        });
        return true;
      },
      replaceDocument: changeDocument,
      undo: () => historyCommand(undo),
      redo: () => historyCommand(redo),
      find: () => viewRef.current && openSearchPanel(viewRef.current),
      findNext: () => viewRef.current && findNext(viewRef.current),
      findPrevious: () => viewRef.current && findPrevious(viewRef.current),
      replace: () => {
        const view = viewRef.current;
        if (!view) return;
        openSearchPanel(view);
        view.dom.querySelector(".cm-search input[name=replace]")?.focus();
      },
      goToRow: (row, { focus = true, preserveCursor = false } = {}) => {
        const view = viewRef.current;
        const number =
          latest.current.result?.rows?.[row]?.[latest.current.side];
        if (!view) return;
        // A placeholder has no original document position. Never select a later row.
        if (preserveCursor || number == null) {
          scrollToRow(row);
          if (focus) view.focus();
          return;
        }
        const line = clampLine(view.state.doc, number);
        view.dispatch({
          selection: { anchor: line.from },
          effects: EditorView.scrollIntoView(line.from, { y: "center" }),
        });
        if (focus) view.focus();
      },
      scrollToRatio: (ratio) => {
        const view = viewRef.current;
        if (!view) return;
        suppression.current++;
        view.scrollDOM.scrollTop =
          Math.max(0, Math.min(1, ratio)) *
          Math.max(
            0,
            view.scrollDOM.scrollHeight - view.scrollDOM.clientHeight,
          );
        requestAnimationFrame(() => {
          suppression.current = Math.max(0, suppression.current - 1);
        });
      },
      scrollToRow,
      getCursor: cursor,
      runCommand: (name) => {
        const view = viewRef.current;
        if (name === "selectAll") return selectVisible();
        if (name === "insertLineBefore") return insertLine(false);
        if (name === "insertLineAfter") return insertLine(true);
        const commands = {
          find: openSearchPanel,
          findNext,
          findPrevious,
          closeSearch: closeSearchPanel,
          replaceNext,
          replaceAll,
          selectMatches,
          gotoLine,
          undo,
          redo,
          indentMore,
          indentLess,
          deleteLine,
          deleteLineStart: deleteLineBoundaryBackward,
          deleteLineEnd: deleteToLineEnd,
          deleteWord: deleteGroupForward,
          deleteWordStart: deleteGroupBackward,
          deleteWordEnd: deleteGroupForward,
        };
        if (
          !view ||
          !commands[name] ||
          (latest.current.readOnly &&
            ["replaceNext", "replaceAll", "undo", "redo"].includes(name))
        )
          return false;
        return [
          "undo",
          "redo",
          "indentMore",
          "indentLess",
          "deleteLine",
          "deleteLineStart",
          "deleteLineEnd",
          "deleteWord",
          "deleteWordStart",
          "deleteWordEnd",
        ].includes(name)
          ? historyCommand(commands[name])
          : commands[name](view);
      },
    }));

    useEffect(() => {
      const c = compartments.current;
      const measure = () => {
        const view = viewRef.current;
        const group = groupRef.current;
        if (!view) return;
        if (latest.current.onContentHeight)
          view.requestMeasure({
            key: sizeMeasureKey.current,
            read: () => ({
              // contentHeight is the document height map, not the viewport's minimum height.
              content: Math.ceil(
                view.contentHeight +
                  [...view.dom.querySelectorAll(".cm-panels")].reduce(
                    (sum, panel) => sum + panel.getBoundingClientRect().height,
                    0,
                  ),
              ),
              chrome: Math.ceil(
                Math.max(
                  0,
                  host.current.parentElement.getBoundingClientRect().height -
                    host.current.getBoundingClientRect().height,
                ),
              ),
            }),
            write: (size) => {
              if (
                size.content === reportedSize.current.content &&
                size.chrome === reportedSize.current.chrome
              )
                return;
              reportedSize.current = size;
              latest.current.onContentHeight?.(size.content, size.chrome);
            },
          });
        if (!group || !latest.current.settings?.wrap) return;
        view.requestMeasure({
          key: host.current,
          read: () => {
            const measurements = [];
            for (const dom of view.contentDOM.querySelectorAll(
              ".cm-line[data-row]",
            )) {
              const row = Number(dom.dataset.row);
              const range = document.createRange();
              range.selectNodeContents(dom);
              const base = lineHeight(latest.current.settings);
              // Text ranges omit the half-leading above and below their glyphs.
              const height = Math.max(
                base,
                Math.round(range.getBoundingClientRect().height / base) * base,
              );
              measurements.push([row, height]);
            }
            return measurements;
          },
          write: (measurements) => {
            if (group !== groupRef.current) return;
            let changed = false;
            const own = group.measured[latest.current.side];
            for (const [row, height] of measurements) {
              own.set(row, height);
              const maximum = Math.max(
                height,
                group.measured[
                  latest.current.side === "left" ? "right" : "left"
                ].get(row) || 0,
              );
              if (
                Math.abs(
                  (group.heights.get(row) ||
                    lineHeight(latest.current.settings)) - maximum,
                ) > 1
              ) {
                group.heights.set(row, maximum);
                changed = true;
              }
            }
            if (changed) {
              group.revision++;
              for (const notify of group.members.values()) notify();
            }
          },
        });
      };
      const extensions = () => [
        theme,
        drawSelection(),
        history(),
        search({ top: true }),
        alignmentField,
        EditorState.allowMultipleSelections.of(true),
        keymap.of([
          { key: "Mod-a", run: selectVisible },
          { key: "Mod-z", run: () => historyCommand(undo) },
          { key: "Mod-Shift-z", run: () => historyCommand(redo) },
          { key: "Mod-y", run: () => historyCommand(redo) },
          ...searchKeymap,
          ...historyKeymap,
          indentWithTab,
          ...defaultKeymap,
        ]),
        c.settings.of(settingsExtensions.current),
        c.syntax.of(syntaxRef.current),
        c.language.of(languageExtensions.current),
        c.bookmarks.of(bookmarkExtensions.current),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const changes = [];
            update.changes.iterChanges((from, to, _fromB, _toB, inserted) =>
              changes.push({ from, to, insert: inserted.toString() }),
            );
            latest.current.onChange?.(update.state.doc.toString(), changes);
          }
          if (update.selectionSet || update.docChanged)
            latest.current.onCursor?.(cursor());
          if (
            update.docChanged ||
            update.viewportChanged ||
            update.geometryChanged
          )
            measure();
        }),
        EditorView.domEventHandlers({
          focus: () => {
            latest.current.onFocus?.();
            return false;
          },
          contextmenu: (event, view) => {
            const pos = view.posAtCoords({
              x: event.clientX,
              y: event.clientY,
            });
            const line =
              view.state.doc.lineAt(pos ?? view.state.selection.main.head)
                .number - 1;
            const spacer = event.target.closest?.(".tc-spacer[data-row]");
            const row = spacer?.tcAlignment
              ? spacer.tcAlignment.rowAtOffset(
                  event.clientY - spacer.getBoundingClientRect().top,
                )
              : rowForLine(configRef.current || { lineRows: new Map() }, line);
            if (latest.current.onContextMenu) {
              event.preventDefault();
              latest.current.onContextMenu({
                x: event.clientX,
                y: event.clientY,
                line,
                row,
              });
              return true;
            }
            return false;
          },
          mousedown: (event, view) => {
            const spacer = event.target.closest?.(".tc-spacer[data-row]");
            if (spacer) {
              latest.current.onFocus?.();
              const row =
                spacer.tcAlignment?.rowAtOffset(
                  event.clientY - spacer.getBoundingClientRect().top,
                ) ?? Number(spacer.dataset.row);
              const before = (latest.current.result?.rows || [])
                .slice(0, row)
                .reverse()
                .find((item) => item[latest.current.side] != null);
              latest.current.onCursor?.({
                line: before?.[latest.current.side] ?? 0,
                column: 0,
                row,
              });
              event.preventDefault();
              view.focus();
              return true;
            }
            return false;
          },
        }),
      ];
      const view = new EditorView({
        parent: host.current,
        state: EditorState.create({
          doc: latest.current.text || "",
          extensions: extensions(),
        }),
      });
      viewRef.current = view;
      resetRef.current = (text) =>
        view.setState(
          EditorState.create({ doc: text, extensions: extensions() }),
        );
      let frame = 0;
      const onScroll = () => {
        if (suppression.current || frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (suppression.current) return;
          const top = view.scrollDOM.scrollTop;
          const block = view.lineBlockAtHeight(
            Math.min(view.contentHeight, top),
          );
          const part = Array.isArray(block.type)
            ? block.type.find((item) => top >= item.top && top < item.bottom) ||
              block
            : block;
          const line =
            view.state.doc.lineAt(Math.min(view.state.doc.length, part.from))
              .number - 1;
          const row =
            part.widget instanceof AlignmentSpace
              ? part.widget.rowAtOffset(top - part.top)
              : rowForLine(configRef.current || { lineRows: new Map() }, line);
          latest.current.onScroll?.({
            top,
            ratio:
              top /
              Math.max(
                1,
                view.scrollDOM.scrollHeight - view.scrollDOM.clientHeight,
              ),
            row,
          });
        });
      };
      view.scrollDOM.addEventListener("scroll", onScroll, { passive: true });
      let previousWidth = 0;
      const observer = new ResizeObserver(([entry]) => {
        const widthChanged =
          Math.abs(entry.contentRect.width - previousWidth) > 0.5;
        previousWidth = entry.contentRect.width;
        const group = groupRef.current;
        if (group && latest.current.settings?.wrap && widthChanged) {
          group.heights.clear();
          group.measured.left.clear();
          group.measured.right.clear();
          group.revision++;
          for (const notify of group.members.values()) notify();
        }
        measure();
      });
      observer.observe(host.current);
      return () => {
        cancelAnimationFrame(frame);
        cancelAnimationFrame(refreshFrame.current);
        observer.disconnect();
        view.scrollDOM.removeEventListener("scroll", onScroll);
        view.destroy();
        viewRef.current = null;
        resetRef.current = null;
      };
    }, []);

    const settings = props.settings || {};
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const size = Math.max(9, Math.min(32, Number(settings.fontSize) || 13));
      const tab = Math.max(1, Math.min(16, Number(settings.tabSize) || 4));
      const locked = props.readOnly || settings.fullEdit === false;
      settingsExtensions.current = [
        settings.lineNumbers === false ? [] : lineNumbers(),
        settings.whitespace ? highlightWhitespace() : [],
        settings.wrap ? EditorView.lineWrapping : [],
        EditorState.tabSize.of(tab),
        indentUnit.of(settings.spaces === false ? "\t" : " ".repeat(tab)),
        EditorState.readOnly.of(!!locked),
        EditorView.editable.of(!locked),
        EditorView.theme({
          "&": { fontSize: `${size}px` },
          ".cm-content": settings.ruler
            ? {
                backgroundImage:
                  "linear-gradient(to right, transparent calc(80ch + 8px), var(--border, #ddd) calc(80ch + 8px), var(--border, #ddd) calc(80ch + 9px), transparent calc(80ch + 9px))",
              }
            : {},
        }),
        EditorView.contentAttributes.of({
          role: "textbox",
          "aria-label":
            props.language === "en"
              ? `${props.side === "left" ? "Left" : "Right"} comparison text`
              : `${props.side === "left" ? "左侧" : "右侧"}比较文本`,
          "aria-multiline": "true",
          "aria-readonly": String(!!locked),
          spellcheck: "false",
          autocorrect: "off",
          autocapitalize: "off",
          tabindex: "0",
        }),
      ];
      view.dispatch({
        effects: compartments.current.settings.reconfigure(
          settingsExtensions.current,
        ),
      });
    }, [
      props.readOnly,
      props.language,
      props.side,
      settings.lineNumbers,
      settings.whitespace,
      settings.wrap,
      settings.fontSize,
      settings.tabSize,
      settings.spaces,
      settings.fullEdit,
      settings.ruler,
      props.documentId,
    ]);

    useEffect(() => {
      languageExtensions.current = EditorState.phrases.of(
        props.language === "en" ? {} : CHINESE_PHRASES,
      );
      viewRef.current?.dispatch({
        effects: compartments.current.language.reconfigure(
          languageExtensions.current,
        ),
      });
    }, [props.language, props.documentId]);

    useEffect(() => {
      let active = true;
      if (!settings.syntax) {
        syntaxRef.current = [];
        viewRef.current?.dispatch({
          effects: compartments.current.syntax.reconfigure([]),
        });
      } else
        loadSyntax(props.format)
          .then((syntax) => {
            if (!active || !viewRef.current) return;
            syntaxRef.current = [
              syntaxHighlighting(defaultHighlightStyle),
              syntax,
            ];
            viewRef.current.dispatch({
              effects: compartments.current.syntax.reconfigure(
                syntaxRef.current,
              ),
            });
          })
          .catch(() => {});
      return () => {
        active = false;
      };
    }, [props.format, settings.syntax, props.documentId]);

    useEffect(() => {
      bookmarkExtensions.current = props.bookmarks?.length
        ? gutter({
            class: "tc-bookmark-gutter",
            lineMarker: (view, block) => {
              const line = view.state.doc.lineAt(block.from).number - 1;
              const bookmark = latest.current.bookmarks?.find(
                (item) => item.line === line,
              );
              return bookmark
                ? new BookmarkMarker(bookmark.number, latest.current.language)
                : null;
            },
            lineMarkerChange: (update) =>
              update.docChanged ||
              update.transactions.some(
                (transaction) => transaction.effects.length > 0,
              ),
          })
        : [];
      viewRef.current?.dispatch({
        effects: compartments.current.bookmarks.reconfigure(
          bookmarkExtensions.current,
        ),
      });
    }, [props.bookmarks, props.language, props.documentId]);

    const previousDocumentId = useRef(props.documentId);
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      if (previousDocumentId.current !== props.documentId) {
        previousDocumentId.current = props.documentId;
        resetRef.current?.(props.text || "");
        // setState resets history. Reconfigure current preferences immediately.
        refreshRef.current?.();
        return;
      }
      const current = view.state.doc.toString();
      const next = props.text || "";
      if (current === next) return;
      let from = 0;
      while (
        from < current.length &&
        from < next.length &&
        current[from] === next[from]
      )
        from++;
      let to = current.length;
      let end = next.length;
      while (to > from && end > from && current[to - 1] === next[end - 1]) {
        to--;
        end--;
      }
      view.dispatch({
        changes: { from, to, insert: next.slice(from, end) },
        annotations: [externalEdit, isolateHistory.of("full")],
      });
    }, [props.text, props.documentId]);

    useEffect(() => {
      let group;
      if (props.result && typeof props.result === "object") {
        group = alignmentGroups.get(props.result);
        if (!group) {
          group = {
            revision: 0,
            heights: new Map(),
            measured: { left: new Map(), right: new Map() },
            members: new Map(),
          };
          alignmentGroups.set(props.result, group);
        }
        group.members.set(host.current, () => {
          if (refreshFrame.current) return;
          refreshFrame.current = requestAnimationFrame(() => {
            refreshFrame.current = 0;
            refreshRef.current?.();
          });
        });
      }
      groupRef.current = group;
      refreshRef.current?.();
      return () => {
        group?.members.delete(host.current);
        if (groupRef.current === group) groupRef.current = null;
      };
    }, [props.result]);

    useEffect(() => {
      refreshRef.current?.();
    }, [
      props.visibleRows,
      props.selectedRow,
      props.side,
      settings.wrap,
      settings.fontSize,
    ]);

    return (
      <div
        ref={host}
        className={`tc-editor tc-editor--${props.side}${settings.fullEdit === false ? " tc-editor--line-mode" : ""}`}
      />
    );
  },
);

export default TextCompareEditor;
