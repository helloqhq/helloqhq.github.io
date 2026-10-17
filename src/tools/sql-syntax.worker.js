import { checkSqlSyntax } from "../lib/sql-syntax.js";

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({
      result: await checkSqlSyntax(data.input, data.dialect),
    });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
