import { parseDelimited, readWorkbook, rowsToJson } from "../lib/table-json.js";

self.onmessage = ({ data }) => {
  try {
    const source = data.buffer
      ? readWorkbook(data.buffer, data.sheetName)
      : {
          rows: parseDelimited(data.input, data.delimiter),
          sheetNames: [],
          sheetName: "",
        };
    let converted;
    try {
      converted = rowsToJson(source.rows, data.options);
    } catch (error) {
      converted = { conversionError: error.message };
    }
    self.postMessage({
      ...converted,
      preview: source.rows.slice(0, 8),
      sheetNames: source.sheetNames,
      sheetName: source.sheetName,
    });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
