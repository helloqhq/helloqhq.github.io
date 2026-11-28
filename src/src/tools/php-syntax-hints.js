import { linter, lintGutter, setDiagnosticsEffect } from "@codemirror/lint";
import { StateField } from "@codemirror/state";
import { Decoration, EditorView, WidgetType } from "@codemirror/view";
import { checkPhpSyntax } from "../lib/php-syntax";

class SyntaxErrorWidget extends WidgetType {
  constructor(message) {
    super();
    this.message = message;
  }

  eq(other) {
    return this.message === other.message;
  }

  toDOM() {
    const element = document.createElement("div");
    element.className = "php-editor__syntax-error";
    element.textContent = `PHP: ${this.message}`;
    return element;
  }
}

const syntaxHints = StateField.define({
  create: () => Decoration.none,
  update(decorations, transaction) {
    // Hide stale messages immediately while the next check is pending.
    if (transaction.docChanged) return Decoration.none;
    for (const effect of transaction.effects) {
      if (!effect.is(setDiagnosticsEffect)) continue;
      const ranges = [];
      const markedLines = new Set();
      for (const diagnostic of effect.value) {
        const line = transaction.state.doc.lineAt(diagnostic.from);
        if (markedLines.has(line.number)) continue;
        markedLines.add(line.number);
        ranges.push(
          Decoration.line({ class: "php-editor__error-line" }).range(line.from),
          Decoration.widget({ widget: new SyntaxErrorWidget(diagnostic.message), block: true, side: 1 }).range(line.to),
        );
      }
      return Decoration.set(ranges, true);
    }
    return decorations;
  },
  provide: (field) => EditorView.decorations.from(field),
});

export function phpSyntaxHints() {
  return [
    linter((view) => checkPhpSyntax(view.state.doc.toString()), { delay: 400 }),
    lintGutter(),
    syntaxHints,
  ];
}
