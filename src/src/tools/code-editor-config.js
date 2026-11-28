import { EditorView } from "@codemirror/view";

export const CHINESE_PHRASES = {
  "Find": "查找",
  "Replace": "替换",
  "next": "下一个",
  "previous": "上一个",
  "all": "全部",
  "match case": "区分大小写",
  "regexp": "正则表达式",
  "by word": "全词匹配",
  "replace": "替换",
  "replace all": "全部替换",
  "close": "关闭",
  "Fold line": "折叠代码",
  "Unfold line": "展开代码",
  "Go to line": "跳转到行",
  "go": "跳转",
};

export const EDITOR_THEME = EditorView.theme({
  "&": { height: "100%", fontSize: "14px", backgroundColor: "#fff" },
  ".cm-scroller": { overflow: "auto", fontFamily: "var(--font-mono)", lineHeight: "1.75" },
  ".cm-content": { padding: "18px 0", minHeight: "100%" },
  ".cm-line": { padding: "0 18px" },
  ".cm-gutters": { backgroundColor: "#f8fafc", color: "#94a3b8", borderRight: "1px solid #eef0f3" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 12px 0 16px" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#f1f5f9" },
  "&.cm-focused": { outline: "none" },
});

