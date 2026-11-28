export async function checkPhpSyntax(code) {
  if (!code.trim()) return [];

  const { default: Engine } = await import("php-parser");
  const parser = new Engine({
    parser: { version: "8.4", suppressErrors: true, extractDoc: true },
    ast: { withPositions: true },
  });
  const ast = parser.parseCode(code);
  // The parser accepts unfinished block comments, though PHP rejects them.
  const unfinishedComment = ast.comments.find((comment) => comment.kind === "commentblock" && !comment.value.endsWith("*/"));
  if (unfinishedComment && (!ast.errors.length || unfinishedComment.loc.start.offset < ast.errors[0].loc.start.offset)) {
    return [{
      from: unfinishedComment.loc.start.offset,
      to: Math.min(unfinishedComment.loc.start.offset + 2, code.length),
      severity: "error",
      source: "PHP",
      message: `syntax error, unterminated block comment on line ${unfinishedComment.loc.start.line}`,
    }];
  }

  // Recovery errors can flag valid lines after the first actual syntax error.
  return ast.errors.slice(0, 1).map((error) => ({
    from: Math.min(error.loc.start.offset, code.length),
    to: Math.min(error.loc.end.offset, code.length),
    severity: "error",
    source: "PHP",
    message: error.message.replace(/^Parse Error\s*:\s*/i, ""),
  }));
}
