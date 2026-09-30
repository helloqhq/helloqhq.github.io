function containsInlineContent(node) {
  if (!node || typeof node !== "object") return false;
  if (node.kind === "inline") {
    // The PHP parser inserts this marker between adjacent PHP blocks.
    return Boolean(node.value.replaceAll("___PSEUDO_INLINE_PLACEHOLDER___", "").trim());
  }
  return Object.values(node).some(containsInlineContent);
}

export async function formatPhpCode(code) {
  if (!code.trim()) return code;

  const [prettier, phpModule] = await Promise.all([
    import("prettier/standalone"),
    import("@prettier/plugin-php/standalone"),
  ]);
  const phpPlugin = phpModule.default ?? phpModule;
  const options = {
    parser: "php",
    plugins: [phpPlugin],
    phpVersion: "8.4",
    tabWidth: 4,
    useTabs: false,
    printWidth: 100,
    endOfLine: "lf",
  };

  const ast = phpPlugin.parsers.php.parse(code, { ...options });
  if (containsInlineContent(ast)) {
    const error = new Error("Only pure PHP files with PHP tags can be formatted.");
    error.code = "PHP_MIXED_CONTENT";
    throw error;
  }

  return prettier.format(code, options);
}
