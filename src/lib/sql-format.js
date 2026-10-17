import { format } from "sql-formatter";

export function formatSql(
  input,
  { dialect = "mysql", indent = 2, keywordCase = "upper" } = {},
) {
  if (!input.trim()) throw new Error("EMPTY_INPUT");
  if (input.length > 200000) throw new Error("INPUT_TOO_LARGE");
  if (!["mysql", "postgresql", "sqlite"].includes(dialect))
    throw new Error("INVALID_DIALECT");
  return format(input, {
    language: dialect,
    tabWidth: indent === "tabs" ? 2 : Number(indent),
    useTabs: indent === "tabs",
    keywordCase,
    linesBetweenQueries: 1,
  });
}
