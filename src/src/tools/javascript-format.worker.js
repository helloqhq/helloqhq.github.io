import { transformJavaScript } from "../lib/javascript-format.js";

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({
      output: await transformJavaScript(data.input, data.options),
    });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
