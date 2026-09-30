import assert from "node:assert/strict";
import test from "node:test";
import { checkPhpSyntax } from "../src/lib/php-syntax.js";

test("accepts valid PHP and mixed PHP/HTML without executing code", async () => {
  for (const code of ["", "<?php\n", '<?php file_put_contents("/tmp/example", "test");', '<?php if (true) { ?><p>Hello</p><?php }']) {
    assert.deepEqual(await checkPhpSyntax(code), []);
  }
});

test("points to the offending token after Unicode text", async () => {
  const code = '<?php\n$greeting = "世界😀";\n$value = ;';
  const [error] = await checkPhpSyntax(code);
  assert.equal(error.from, code.lastIndexOf(";"));
  assert.equal(error.to, error.from + 1);
  assert.equal(error.severity, "error");
  assert.match(error.message, /unexpected ';'.*line 3/);
});

test("reports missing closing braces at the end of the file", async () => {
  const code = "<?php\nif (true) {";
  const [error] = await checkPhpSyntax(code);
  assert.equal(error.from, code.length);
  assert.equal(error.to, code.length);
  assert.match(error.message, /expecting '}'/);
});

test("checks PHP inside mixed files and clears errors after correction", async () => {
  const code = '<h1>Hello</h1>\n<?php\n$value = ;';
  const errors = await checkPhpSyntax(code);
  assert.equal(errors[0].from, code.lastIndexOf(";"));
  assert.deepEqual(await checkPhpSyntax(code.replace("= ;", "= 1;")), []);
});

test("avoids recovery errors on valid lines after a syntax error", async () => {
  const code = "<?php\n$value = ;\necho $value;";
  const errors = await checkPhpSyntax(code);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].from, code.indexOf(";"));
});

test("flags unterminated block comments without misreading strings or HTML", async () => {
  for (const code of ["<?php\n/* unfinished", "<?php\nif (true) {\n/** unfinished"]) {
    const [error] = await checkPhpSyntax(code);
    assert.equal(error.from, code.indexOf("/*"));
    assert.match(error.message, /unterminated block comment/);
  }
  assert.deepEqual(await checkPhpSyntax('<?php\n$value = "/* text"; /* finished */ ?> <p>/*</p>'), []);
});
