import { decodeQr } from "../lib/qr-reader.js";
self.onmessage = ({ data }) => {
  try {
    self.postMessage(decodeQr(data.pixels, data.width, data.height));
  } catch (err) {
    self.postMessage({ error: err.message });
  }
};
