import test from "node:test";
import assert from "node:assert/strict";
import { checkSqlSyntax, sqlDiagnosticMessage } from "../src/lib/sql-syntax.js";
import { formatSql } from "../src/lib/sql-format.js";

test("checks common DML, DDL, CTEs, joins and multiple statements in all supported dialects", async () => {
  for (const dialect of ["mysql", "postgresql", "sqlite"]) {
    for (const sql of [
      "SELECT u.id, COUNT(o.id) FROM users u LEFT JOIN orders o ON o.user_id = u.id GROUP BY u.id;",
      "CREATE TABLE items (id INTEGER PRIMARY KEY, name VARCHAR(50)); INSERT INTO items(id,name) VALUES (1,'sample'); UPDATE items SET name='other' WHERE id=1; DELETE FROM items WHERE id=1;",
      "WITH active AS (SELECT id FROM users WHERE active = 1) SELECT * FROM active;",
    ])
      assert.equal(
        (await checkSqlSyntax(sql, dialect)).status,
        "passed",
        `${dialect}: ${sql}`,
      );
  }
  assert.equal(
    (await checkSqlSyntax("SELECT 1; SELECT 2;", "mysql")).statementCount,
    2,
  );
});

test("respects dialect-specific quoting, casts and bind parameters", async () => {
  assert.equal(
    (await checkSqlSyntax("SELECT `name` FROM `users` WHERE id = ?", "mysql"))
      .status,
    "passed",
  );
  assert.equal(
    (await checkSqlSyntax('SELECT $1::integer AS "number";', "postgresql"))
      .status,
    "passed",
  );
  assert.equal(
    (await checkSqlSyntax('SELECT "name" FROM "users" WHERE id = ?', "sqlite"))
      .status,
    "passed",
  );
  assert.equal(
    (await checkSqlSyntax("SELECT $1::integer;", "mysql")).status,
    "unparsed",
  );
});

test("diagnostics point to the original source after leading whitespace, CRLF and Unicode", async () => {
  const code =
    "\r\n-- 中文😀\r\nSELECT '😀汉字' AS title;\r\nSELECT * FROM users WHERE id = ;";
  const result = await checkSqlSyntax(code, "mysql");
  assert.equal(result.status, "unparsed");
  assert.equal(result.diagnostic.from, code.lastIndexOf(";"));
  assert.equal(code.slice(result.diagnostic.from, result.diagnostic.to), ";");
  assert.equal(result.diagnostic.line, 4);
  assert.equal(
    result.diagnostic.column,
    "SELECT * FROM users WHERE id = ".length + 1,
  );
});

test("detects unfinished strings, block comments, parentheses and expressions including EOF", async () => {
  for (const code of [
    "SELECT 'unfinished",
    "SELECT 1; /* unfinished",
    "SELECT (1 + 2",
    "SELECT * FROM users WHERE id =",
  ]) {
    const result = await checkSqlSyntax(code, "mysql");
    assert.equal(result.status, "unparsed", code);
    assert.ok(
      result.diagnostic.from >= 0 && result.diagnostic.to <= code.length,
    );
    assert.equal(result.diagnostic.found, null);
    assert.ok(
      sqlDiagnosticMessage(result.diagnostic, "en").includes("ends here"),
    );
  }
});

test("syntax failure does not block the independent formatter or mutate source", async () => {
  const code = "SELECT FROM users;";
  assert.equal((await checkSqlSyntax(code, "mysql")).status, "unparsed");
  assert.ok(formatSql(code).includes("SELECT"));
  assert.equal(code, "SELECT FROM users;");
});

test("does not claim semantic validation and handles comments without claiming checked statements", async () => {
  assert.equal(
    (
      await checkSqlSyntax(
        "SELECT missing_column FROM nonexistent_table;",
        "mysql",
      )
    ).status,
    "passed",
  );
  const result = await checkSqlSyntax(
    "-- just a comment\n/* another */",
    "mysql",
  );
  assert.equal(result.statementCount, 0);
});

test("rejects empty, oversized and unsupported-dialect input before parsing", async () => {
  await assert.rejects(() => checkSqlSyntax(" \n"), /EMPTY_INPUT/);
  await assert.rejects(
    () => checkSqlSyntax("x".repeat(200001)),
    /INPUT_TOO_LARGE/,
  );
  await assert.rejects(
    () => checkSqlSyntax("SELECT 1", "oracle"),
    /INVALID_DIALECT/,
  );
  const { diagnostic } = await checkSqlSyntax(
    "SELECT * FROM users WHERE ;",
    "mysql",
  );
  assert.ok(diagnostic.expected.length <= 6);
  assert.match(sqlDiagnosticMessage(diagnostic, "zh"), /解析器/);
});
