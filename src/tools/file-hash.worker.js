import { hashFile } from "../lib/file-hash.js";

self.onmessage = async ({ data }) => {
  try {
    const hashes = await hashFile(
      data.file,
      data.algorithms,
      (loaded, total) => {
        self.postMessage({
          progress: total ? Math.floor((loaded / total) * 100) : 100,
        });
      },
    );
    self.postMessage({ hashes });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
