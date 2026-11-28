const loaders = {
  mysql: () => import("node-sql-parser/build/mysql.js"),
  postgresql: () => import("node-sql-parser/build/postgresql.js"),
  sqlite: () => import("node-sql-parser/build/sqlite.js"),
};

const parsers = new Map();

function diagnosticFor(code, error) {
  const position = error.location?.start?.offset;
  if (!Number.isInteger(position)) return null;
  const from = Math.max(0, Math.min(position, code.length));
  const end = error.location.end?.offset ?? from + 1;
  const prefix = code.slice(0, from).split(/\r\n|\r|\n/);
  const expected = [
    ...new Set(
      (error.expected || [])
        .filter(
          (item) =>
            item.type === "literal" &&
            item.text.trim() &&
            !["--", "/*", "#"].includes(item.text),
        )
        .map((item) => item.text),
    ),
  ].slice(0, 6);
  return {
    from,
    to: Math.max(from, Math.min(end, code.length)),
    line: prefix.length,
    column: prefix.at(-1).length + 1,
    found: error.found ?? null,
    expected,
  };
}

export async function checkSqlSyntax(code, dialect = "mysql") {
  if (!code.trim()) throw new Error("EMPTY_INPUT");
  if (code.length > 200000) throw new Error("INPUT_TOO_LARGE");
  if (!Object.hasOwn(loaders, dialect)) throw new Error("INVALID_DIALECT");
  if (!parsers.has(dialect)) {
    parsers.set(
      dialect,
      loaders[dialect]()
        .then((module) => {
          const Parser = module.Parser || module.default.Parser;
          return new Parser();
        })
        .catch((error) => {
          parsers.delete(dialect);
          throw error;
        }),
    );
  }
  const parser = await parsers.get(dialect);
  try {
    // Preserve leading whitespace so diagnostics refer to the original editor text.
    const ast = parser.astify(code, { database: dialect, trimQuery: false });
    const statements = (Array.isArray(ast) ? ast : [ast]).filter(Boolean);
    return { status: "passed", statementCount: statements.length };
  } catch (error) {
    const diagnostic = diagnosticFor(code, error);
    if (!diagnostic) return { status: "unavailable" };
    return { status: "unparsed", diagnostic };
  }
}

export function sqlDiagnosticMessage(diagnostic, language) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const found =
    diagnostic.found === null
      ? t(
          "语句在此结束，请检查是否缺少必要内容。",
          "The statement ends here. Check for missing content.",
        )
      : t(
          `解析器在 ${JSON.stringify(diagnostic.found)} 附近无法继续。`,
          `The parser could not continue near ${JSON.stringify(diagnostic.found)}.`,
        );
  return diagnostic.expected.length
    ? `${found} ${t("此处可能需要：", "Expected here: ")}${diagnostic.expected.join(", ")}`
    : found;
}
