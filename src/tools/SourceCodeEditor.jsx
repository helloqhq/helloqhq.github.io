import { useEffect, useRef, useState } from "react";
import { indentWithTab, isolateHistory } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { xml } from "@codemirror/lang-xml";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { indentUnit, StreamLanguage } from "@codemirror/language";
import { java } from "@codemirror/legacy-modes/mode/clike";
import { javascript } from "@codemirror/legacy-modes/mode/javascript";
import { yaml } from "@codemirror/legacy-modes/mode/yaml";
import { Compartment, EditorState, Transaction } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { minimalSetup } from "codemirror";

const LANGUAGES = {
  java: StreamLanguage.define(java),
  javascript: StreamLanguage.define(javascript),
  yaml: StreamLanguage.define(yaml),
  html: html({ autoCloseTags: false }),
  xml: xml(),
  css: css(),
  json: json(),
  markdown: markdown(),
};
const THEME = EditorView.theme({
  "&": { height: "100%", fontSize: "14px", backgroundColor: "transparent" },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "var(--font-mono)",
    lineHeight: "1.5",
  },
  ".cm-content": { padding: "8px 0", minHeight: "100%" },
  ".cm-line": { padding: "0 12px" },
  ".cm-placeholder": { color: "var(--text-faint)" },
  "&.cm-focused": { outline: "none" },
});

export function SourceCodeEditor(props) {
  const {
    value,
    kind,
    indent,
    id,
    labelId,
    hintId,
    readOnly = false,
    placeholder: hint,
  } = props;
  const hostRef = useRef(null);
  const viewRef = useRef(null);
  const latest = useRef(props);
  latest.current = props;
  const [configuration] = useState(() => new Compartment());

  useEffect(() => {
    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: latest.current.value,
        extensions: [
          minimalSetup,
          THEME,
          EditorView.lineWrapping,
          keymap.of([indentWithTab]),
          configuration.of([]),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged || latest.current.readOnly) return;
            const next = update.state.doc.toString();
            if (next !== latest.current.value) latest.current.onChange?.(next);
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => {
      viewRef.current = null;
      view.destroy();
    };
  }, [configuration]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: configuration.reconfigure([
        LANGUAGES[kind],
        indentUnit.of(indent === "tab" ? "\t" : " ".repeat(Number(indent))),
        EditorState.tabSize.of(indent === "tab" ? 4 : Number(indent)),
        placeholder(hint),
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
        EditorView.contentAttributes.of({
          id,
          role: "textbox",
          "aria-labelledby": labelId,
          "aria-describedby": hintId,
          "aria-multiline": "true",
          "aria-readonly": String(readOnly),
          tabindex: "0",
          spellcheck: "false",
          autocorrect: "off",
          autocapitalize: "off",
        }),
      ]),
    });
  }, [configuration, kind, indent, id, labelId, hintId, hint, readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || view.state.doc.toString() === value) return;
    // Example and Clear remain isolated edits that users can undo.
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
      annotations: readOnly
        ? Transaction.addToHistory.of(false)
        : isolateHistory.of("full"),
      selection: { anchor: 0 },
      scrollIntoView: true,
    });
  }, [value, readOnly]);

  return <div ref={hostRef} className="source-code-tool__editor" />;
}
