import { compareTexts } from "../lib/text-compare.js";

self.onmessage = ({ data }) => {
  const { id, left, right, rules, options } = data;
  try {
    self.postMessage({ id, result: compareTexts(left, right, rules, options) });
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
