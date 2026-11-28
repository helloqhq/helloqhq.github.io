import {
  checkSource,
  formatOptions,
  sourceResult,
} from "./source-transform.js";

export async function transformCss(input, options = {}) {
  checkSource(input);
  const { default: parse } = await import("postcss/lib/parse");
  const root = parse(input, { from: undefined });
  let output;
  if (options.action === "minify") {
    // Change syntax spacing only. Values, selectors and declaration order stay intact.
    root.walkComments((comment) => {
      if (!comment.text.startsWith("!")) comment.remove();
    });
    root.walk((node) => {
      if (/^\s*$/.test(node.raws.before || "")) node.raws.before = "";
      if (/^\s*$/.test(node.raws.after || "")) node.raws.after = "";
      if (node.type === "decl") {
        // Whitespace can be the complete value of a custom property.
        if (
          !node.prop.startsWith("--") &&
          /^[\s:]*$/.test(node.raws.between || "")
        ) {
          node.raws.between = ":";
        }
      } else if (/^\s*$/.test(node.raws.between || "")) {
        node.raws.between = "";
      }
    });
    root.raws.after = "";
    output = root.toString();
  } else {
    const [{ format }, css] = await Promise.all([
      import("prettier/standalone"),
      import("prettier/plugins/postcss"),
    ]);
    output = await format(input, {
      ...formatOptions(options.indent),
      parser: "css",
      plugins: [css.default],
    });
  }
  return sourceResult(input, output, "css", options.action || "format");
}
