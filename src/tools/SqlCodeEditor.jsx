import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  indentWithTab,
  isolateHistory,
  undo,
  undoDepth,
} from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { MySQL, PostgreSQL, SQLite, sql } from "@codemirror/lang-sql";
import { lintGutter, setDiagnostics } from "@codemirror/lint";
import { Compartment, EditorState, Prec, Transaction } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { CHINESE_PHRASES, EDITOR_THEME } from "./code-editor-config";
import { sqlDiagnosticMessage } from "../lib/sql-syntax.js";

const DIALECTS = { mysql: MySQL, postgresql: PostgreSQL, sqlite: SQLite };

export const SqlCodeEditor = forwardRef(function SqlCodeEditor(props, ref) {
  const {
    value,
    language,
    dialect,
    indent,
    readOnly = false,
    diagnostic,
    labelId,
    id,
  } = props;
  const hostRef = useRef(null);
  const viewRef = useRef(null);
  const latest = useRef(props);
  latest.current = props;
  const [configuration] = useState(() => new Compartment());

  useImperativeHandle(
    ref,
    () => ({
      replace(code) {
        const view = viewRef.current;
        if (!view || view.state.doc.toString() === code) return;
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: code },
          annotations: isolateHistory.of("full"),
          selection: { anchor: 0 },
          scrollIntoView: true,
        });
        view.focus();
      },
      undo() {
        if (viewRef.current) undo(viewRef.current);
      },
      jump(position) {
        const view = viewRef.current;
        if (!view) return;
        const from = Math.min(position.from, view.state.doc.length);
        const to = Math.min(position.to, view.state.doc.length);
        view.dispatch({
          selection: { anchor: from, head: to },
          effects: EditorView.scrollIntoView(from, { y: "center" }),
        });
        view.focus();
      },
    }),
    [],
  );

  useEffect(() => {
    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: latest.current.value,
        extensions: [
          basicSetup,
          EDITOR_THEME,
          lintGutter(),
          Prec.high(
            keymap.of([
              {
                key: "Alt-Shift-f",
                run: () => {
                  latest.current.onFormat?.();
                  return true;
                },
              },
              {
                key: "Mod-Enter",
                run: () => {
                  latest.current.onCheck?.();
                  return true;
                },
              },
              indentWithTab,
            ]),
          ),
          configuration.of([]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged)
              latest.current.onChange?.(update.state.doc.toString());
            if (update.docChanged || update.selectionSet) {
              const position = update.state.selection.main.head;
              const line = update.state.doc.lineAt(position);
              latest.current.onUpdate?.({
                line: line.number,
                column: position - line.from + 1,
                lines: update.state.doc.lines,
                canUndo: undoDepth(update.state) > 0,
              });
            }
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
    const view = viewRef.current;
    view?.dispatch({
      effects: configuration.reconfigure([
        sql({ dialect: DIALECTS[dialect] }),
        indentUnit.of(indent === "tabs" ? "\t" : " ".repeat(Number(indent))),
        EditorState.tabSize.of(indent === "tabs" ? 4 : Number(indent)),
        EditorState.phrases.of(language === "en" ? {} : CHINESE_PHRASES),
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
        EditorView.contentAttributes.of({
          id,
          role: "textbox",
          "aria-labelledby": labelId,
          "aria-multiline": "true",
          "aria-readonly": String(readOnly),
          spellcheck: "false",
          autocorrect: "off",
          autocapitalize: "off",
          tabindex: "0",
        }),
      ]),
    });
  }, [configuration, language, dialect, indent, readOnly, id, labelId]);

  useEffect(() => {
    const view = viewRef.current;
    if (view && view.state.doc.toString() !== value) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
        annotations: Transaction.addToHistory.of(false),
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch(
      setDiagnostics(
        view.state,
        diagnostic
          ? [
              {
                from: diagnostic.from,
                to: diagnostic.to,
                severity: "error",
                source: "SQL",
                message: sqlDiagnosticMessage(diagnostic, language),
              },
            ]
          : [],
      ),
    );
  }, [diagnostic, language, value]);

  return (
    <div
      ref={hostRef}
      className={`sql-workspace__editor${readOnly ? " sql-workspace__editor--readonly" : ""}`}
    />
  );
});
