import { previewCron } from "../lib/cron.js";

self.onmessage = ({ data }) => {
  try {
    self.postMessage({
      times: previewCron(data.expression, data.mode, data.timezone, data.start),
    });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
