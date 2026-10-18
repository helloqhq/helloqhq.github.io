import {
  checkSource,
  formatOptions,
  sourceResult,
} from "./source-transform.js";

export async function transformHtml(input, options = {}) {
  checkSource(input);
  let output;
  if (options.action === "minify") {
    // The prebuilt browser bundle also works inside a dedicated Worker.
    const { minify } =
      await import("html-minifier-terser/dist/htmlminifier.esm.bundle");
    output = await minify(input, {
      collapseWhitespace: true,
      conservativeCollapse: true,
      collapseInlineTagWhitespace: false,
      removeComments: true,
      ignoreCustomComments: [/^!/, /^\s*#/, /^\s*\/?\$/],
      minifyJS: false,
      minifyCSS: false,
      minifyURLs: false,
      removeOptionalTags: false,
      removeAttributeQuotes: false,
      removeRedundantAttributes: false,
      sortAttributes: false,
      sortClassName: false,
    });
  } else {
    const [{ format }, html] = await Promise.all([
      import("prettier/standalone"),
      import("prettier/plugins/html"),
    ]);
    output = await format(input, {
      ...formatOptions(options.indent),
      parser: "html",
      plugins: [html.default],
      htmlWhitespaceSensitivity: "css",
    });
  }
  return sourceResult(input, output, "html", options.action || "format");
}
