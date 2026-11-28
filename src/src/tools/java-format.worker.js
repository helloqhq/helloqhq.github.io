import { sourceError } from "../lib/source-transform.js";

self.onmessage = async ({ data }) => {
  try {
    // web-tree-sitter 0.27 mistakes a browser process shim for Node.
    if (globalThis.process && !globalThis.process.versions?.node) globalThis.process = undefined;
    const { formatJava } = await import("../lib/java-format.js");
    self.postMessage(await formatJava(data.input, data.options));
  } catch (error) {
    self.postMessage({ error: sourceError(error, data.language) });
  }
};
