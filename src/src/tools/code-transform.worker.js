import { sourceError } from "../lib/source-transform.js";

self.onmessage = async ({ data }) => {
  try {
    let transform;
    if (data.kind === "yaml") {
      ({ transformYaml: transform } = await import("../lib/yaml-tools.js"));
    } else if (data.kind === "html") {
      ({ transformHtml: transform } = await import("../lib/html-format.js"));
    } else {
      ({ transformCss: transform } = await import("../lib/css-format.js"));
    }
    self.postMessage(await transform(data.input, data.options));
  } catch (error) {
    self.postMessage({ error: sourceError(error, data.language) });
  }
};
