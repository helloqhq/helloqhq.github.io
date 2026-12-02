import { compareContentPair } from "../lib/folder-compare-content.js";

let currentJobId = 0;

self.onmessage = async (event) => {
  const data = event.data || {};
  if (data.type === "cancel") {
    currentJobId = data.jobId || currentJobId + 1;
    return;
  }

  if (data.type !== "compare-pair") {
    return;
  }

  const {
    jobId,
    nodeKey,
    leftFile,
    rightFile,
    leftBytes,
    rightBytes,
    leftCrc,
    rightCrc,
    method,
    textRules,
  } = data;

  if (jobId < currentJobId) {
    return;
  }
  currentJobId = jobId;

  try {
    const result = await compareContentPair({
      leftInput: leftFile || leftBytes || null,
      rightInput: rightFile || rightBytes || null,
      leftCrc,
      rightCrc,
      method,
      textRules,
    });
    if (jobId !== currentJobId) return;
    self.postMessage({
      type: "pair-result",
      jobId,
      nodeKey,
      result,
    });
  } catch (err) {
    if (jobId !== currentJobId) return;
    self.postMessage({
      type: "pair-result",
      jobId,
      nodeKey,
      result: {
        method,
        status: "error",
        detail: err?.message || String(err),
      },
    });
  }
};
