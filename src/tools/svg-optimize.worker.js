import { optimizeSvg, svgError } from "../lib/svg-optimize.js";

self.onmessage = ({ data }) => {
  try {
    self.postMessage(optimizeSvg(data.input, data.precision));
  } catch (error) {
    self.postMessage({ error: svgError(error, data.language) });
  }
};
