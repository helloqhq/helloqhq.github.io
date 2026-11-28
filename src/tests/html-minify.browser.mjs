// Run from a served page: import('/tests/html-minify.browser.mjs').then(m => m.verifyHtmlMinification())
import { transformHtml } from "../src/lib/html-format.js";

export async function verifyHtmlMinification() {
  const checks = [];
  function check(name, condition) {
    if (!condition) throw new Error(name);
    checks.push(name);
  }
  const source = '<!doctype html><html><head><style> .a { color: red; } </style></head><body>\n<!-- ordinary -->\n<!--! License -->\n<!--[if IE]><p>Legacy</p><![endif]-->\n<p><span>A</span> <span>B</span></p><pre> a\n   b </pre><textarea> a\n  b </textarea><script> globalThis.__htmlMinifierSentinel = true; const x = "a  b"; </script></body></html>';
  const result = await transformHtml(source, { action: "minify" });
  const parser = new DOMParser();
  const before = parser.parseFromString(source, "text/html");
  const after = parser.parseFromString(result.output, "text/html");
  for (const tag of ["p", "pre", "textarea", "script", "style"]) {
    check(`${tag} content preserved`, before.querySelector(tag).textContent === after.querySelector(tag).textContent);
  }
  check("ordinary comment removed", !result.output.includes("ordinary"));
  check("license retained", result.output.includes("<!--! License -->"));
  check("conditional comment retained", result.output.includes("<!--[if IE]><p>Legacy</p><![endif]-->"));
  check("input not executed", globalThis.__htmlMinifierSentinel === undefined);
  check("UTF-8 size reduced", result.outputBytes < result.inputBytes);
  const fragment = '<section>\n  <span title="a  b">A</span> <span>B</span>\n</section>';
  const minified = await transformHtml(fragment, { action: "minify" });
  check("fragment and attribute spacing preserved", minified.output.includes('title="a  b"') && minified.output.includes('</span> <span>'));
  const formatted = await transformHtml(source, { action: "format" });
  const formattedDoc = parser.parseFromString(formatted.output, "text/html");
  for (const tag of ["p", "pre", "textarea"]) {
    check(`format ${tag} content preserved`, before.querySelector(tag).textContent === formattedDoc.querySelector(tag).textContent);
  }
  return { passed: checks.length, checks };
}
