import { format } from "prettier";
import javaPlugin from "prettier-plugin-java";
import { checkSource, formatOptions, sourceResult } from "./source-transform.js";

export async function formatJava(input, options = {}) {
  checkSource(input);
  const output = await format(input, {
    ...formatOptions(options.indent),
    parser: "java",
    plugins: [javaPlugin],
  });
  return sourceResult(input, output, "java", "format");
}
