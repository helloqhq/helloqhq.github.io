import { compareTables } from "../lib/table-compare-engine.js";

let latestJobId = 0;

self.onmessage = (event) => {
  const data = event.data || {};
  if (data.type === "cancel") {
    latestJobId = Math.max(latestJobId, data.jobId || latestJobId + 1);
    return;
  }
  if (data.type !== "compare") return;

  const { jobId, leftTable, rightTable, columns, settings } = data;
  if (jobId < latestJobId) return;
  latestJobId = jobId;

  try {
    const result = compareTables({ leftTable, rightTable, columns, settings });
    if (jobId !== latestJobId) return;
    self.postMessage({
      type: "result",
      jobId,
      result,
    });
  } catch (err) {
    if (jobId !== latestJobId) return;
    self.postMessage({
      type: "error",
      jobId,
      error: err?.message || String(err),
    });
  }
};
