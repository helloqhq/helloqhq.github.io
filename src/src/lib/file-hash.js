import CryptoJS from "crypto-js";

export const HASH_ALGORITHMS = {
  MD5: { name: "MD5", length: 32 },
  SHA1: { name: "SHA-1", length: 40 },
  SHA256: { name: "SHA-256", length: 64 },
  SHA512: { name: "SHA-512", length: 128 },
};

export async function hashFile(
  file,
  algorithms,
  onProgress = () => {},
  chunkSize = 2 * 1024 * 1024,
) {
  if (
    !algorithms.length ||
    algorithms.some((key) => !Object.hasOwn(HASH_ALGORITHMS, key))
  ) {
    throw new Error("INVALID_ALGORITHMS");
  }
  const hashers = algorithms.map((key) => [key, CryptoJS.algo[key].create()]);
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const bytes = new Uint8Array(
      await file.slice(offset, offset + chunkSize).arrayBuffer(),
    );
    const words = CryptoJS.lib.WordArray.create(bytes);
    for (const [, hasher] of hashers) hasher.update(words);
    onProgress(Math.min(file.size, offset + bytes.length), file.size);
  }
  onProgress(file.size, file.size);
  return Object.fromEntries(
    hashers.map(([key, hasher]) => [key, hasher.finalize().toString()]),
  );
}

export function compareDigest(actual, expected) {
  const normalized = expected.trim().toLowerCase();
  if (!/^[a-f0-9]+$/.test(normalized)) return "invalid";
  if (normalized.length !== actual.length) return "length";
  return normalized === actual ? "match" : "different";
}
