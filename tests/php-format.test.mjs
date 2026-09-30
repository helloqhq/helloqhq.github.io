import assert from "node:assert/strict";
import test from "node:test";
import { formatPhpCode } from "../src/lib/php-format.js";

test("formats pure PHP with four-space indentation and is idempotent", async () => {
  const source = '<?php\nfunction greet($name){return "你好，".$name;}\necho greet("世界");';
  const result = await formatPhpCode(source);
  assert.match(result, /\n {4}return "你好，" \. \$name;/);
  assert.match(result, /echo greet\("世界"\);/);
  assert.equal(await formatPhpCode(result), result);
});

test("preserves HTML inside PHP strings, comments, and heredocs", async () => {
  const source = '<?php\n// <main>Example</main>\n$html="<p>你好</p>";\n$template=<<<HTML\n<section>世界</section>\nHTML;\necho $html.$template;';
  const result = await formatPhpCode(source);
  assert.match(result, /<p>你好<\/p>/);
  assert.match(result, /<section>世界<\/section>/);
});

test("rejects mixed content, including HTML nested in PHP control flow", async () => {
  for (const source of [
    '<h1>Title</h1><?php echo "Hello";',
    '<?php if (true) { ?><p>Hello</p><?php }',
    '<?php if (true): ?><p>Hello</p><?php endif;',
    '<?php echo "Hello"; ?><script>alert(1)</script>',
    'echo "missing PHP tag";',
  ]) {
    await assert.rejects(formatPhpCode(source), { code: "PHP_MIXED_CONTENT" });
  }
});

test("accepts adjacent PHP blocks separated only by whitespace", async () => {
  const result = await formatPhpCode('<?php echo 1;?>\n<?php echo 2;');
  assert.match(result, /echo 1;/);
  assert.match(result, /echo 2;/);
});

test("reports syntax locations without returning replacement text", async () => {
  await assert.rejects(formatPhpCode('<?php\nfunction broken( {'), (error) => {
    assert.equal(error.loc.start.line, 2);
    return true;
  });
});

test("keeps empty files intact", async () => {
  assert.equal(await formatPhpCode(""), "");
  assert.equal(await formatPhpCode(" \n"), " \n");
});
