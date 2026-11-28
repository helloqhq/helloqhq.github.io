import { generateJsonSample } from "../lib/json-generator.js";

self.onmessage = ({ data }) => {
  try {
    self.postMessage(generateJsonSample(data.options));
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
