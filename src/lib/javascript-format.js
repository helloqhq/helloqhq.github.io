export async function transformJavaScript(input, options = {}) {
  if (!input.trim()) throw new Error("EMPTY_INPUT");
  if (input.length > 200000) throw new Error("JS_TOO_LARGE");
  if (options.action === "minify") {
    const { minify } = await import("terser");
    const result = await minify(input, {
      module: options.module === true,
      compress: true,
      mangle: options.mangle === true,
      keep_fnames: true,
      keep_classnames: true,
      format: { comments: "some" },
    });
    return result.code;
  }
  const [{ format }, babel, estree] = await Promise.all([
    import("prettier/standalone"),
    import("prettier/plugins/babel"),
    import("prettier/plugins/estree"),
  ]);
  return format(input, {
    parser: "babel",
    plugins: [babel.default, estree.default],
    tabWidth: options.indent === "4" ? 4 : 2,
    useTabs: options.indent === "tab",
    printWidth: 100,
    embeddedLanguageFormatting: "off",
  });
}
