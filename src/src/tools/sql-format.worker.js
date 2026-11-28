import { formatSql } from "../lib/sql-format.js";

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ output: formatSql(data.input, data.options) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
