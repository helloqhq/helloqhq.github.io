import { convertCurl } from "../lib/curl-code.js";
import { generateJsonSql } from "../lib/json-sql.js";
import { generateJsonSchema } from "../lib/json-schema.js";

const converters = {
  "curl-to-code": convertCurl,
  "json-to-sql": generateJsonSql,
  "json-to-schema": generateJsonSchema,
};

self.onmessage = ({ data }) => {
  try {
    self.postMessage(converters[data.kind](data.input, data.options));
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
