// Pure-JS GIF89a encoder & decoder (zero external dependencies, runs in browser and Node tests).

function clampByte(n) {
  return Math.max(0, Math.min(255, n | 0));
}

// ---------------------------------------------------------------------------
// GIF89a Encoder (RGBA frames -> Uint8Array)
// Uses 256-color RGB332-ish / 6x6x6 + grayscale + transparent palette or custom median-cut
// Let's implement clean 256-color quantization with optional transparency index 255.
// ---------------------------------------------------------------------------

function buildWebSafePlusGrayPalette(hasAlpha) {
  // 216 web colors (6x6x6) + 39 grayscale ramp = 255 colors; index 255 reserved for transparency when needed
  const palette = new Uint8Array(256 * 3);
  let idx = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[idx * 3] = Math.round((r * 255) / 5);
        palette[idx * 3 + 1] = Math.round((g * 255) / 5);
        palette[idx * 3 + 2] = Math.round((b * 255) / 5);
        idx++;
      }
    }
  }
  const grays = hasAlpha ? 39 : 40;
  for (let i = 0; i < grays; i++) {
    const v = Math.round((i * 255) / Math.max(1, grays - 1));
    palette[idx * 3] = v;
    palette[idx * 3 + 1] = v;
    palette[idx * 3 + 2] = v;
    idx++;
  }
  return palette;
}

function quantizeFrameToIndices(rgba, palette, transparentIndex, alphaThreshold = 128) {
  const pixelCount = rgba.length >> 2;
  const indices = new Uint8Array(pixelCount);
  const cache = new Map();

  for (let p = 0; p < pixelCount; p++) {
    const off = p << 2;
    const a = rgba[off + 3];
    if (transparentIndex >= 0 && a < alphaThreshold) {
      indices[p] = transparentIndex;
      continue;
    }
    const r = rgba[off];
    const g = rgba[off + 1];
    const b = rgba[off + 2];
    const key = (r << 16) | (g << 8) | b;
    const cached = cache.get(key);
    if (cached !== undefined) {
      indices[p] = cached;
      continue;
    }

    // Fast candidate check: nearest in 6x6x6 cube + check grayscale ramp
    const ri = Math.round((r * 5) / 255);
    const gi = Math.round((g * 5) / 255);
    const bi = Math.round((b * 5) / 255);
    let bestIdx = ri * 36 + gi * 6 + bi;
    let dr = r - palette[bestIdx * 3];
    let dg = g - palette[bestIdx * 3 + 1];
    let db = b - palette[bestIdx * 3 + 2];
    let bestDist = dr * dr + dg * dg + db * db;

    const maxColorIdx = transparentIndex >= 0 ? 255 : 256;
    for (let i = 216; i < maxColorIdx; i++) {
      dr = r - palette[i * 3];
      dg = g - palette[i * 3 + 1];
      db = b - palette[i * 3 + 2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    cache.set(key, bestIdx);
    indices[p] = bestIdx;
  }
  return indices;
}

function lzwEncode(indices, minCodeSize = 8) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const bytes = [];
  let bitBuffer = 0;
  let bitCount = 0;

  function writeBits(code, size) {
    bitBuffer |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      bytes.push(bitBuffer & 0xff);
      bitBuffer >>>= 8;
      bitCount -= 8;
    }
  }

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let table = new Map();

  function resetTable() {
    table = new Map();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  }

  writeBits(clearCode, codeSize);
  let prefix = indices[0];

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = prefix * 4096 + k;
    const found = table.get(key);
    if (found !== undefined) {
      prefix = found;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode < 4096) {
        table.set(key, nextCode++);
        if (nextCode - 1 === (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      } else {
        writeBits(clearCode, codeSize);
        resetTable();
      }
      prefix = k;
    }
  }

  writeBits(prefix, codeSize);
  writeBits(eoiCode, codeSize);
  if (bitCount > 0) {
    bytes.push(bitBuffer & 0xff);
  }
  return bytes;
}

function pushSubBlocks(out, dataBytes) {
  let offset = 0;
  while (offset < dataBytes.length) {
    const size = Math.min(255, dataBytes.length - offset);
    out.push(size);
    for (let i = 0; i < size; i++) {
      out.push(dataBytes[offset + i]);
    }
    offset += size;
  }
  out.push(0);
}

/**
 * Encode RGBA frames into a GIF89a Uint8Array.
 * @param {Array<{rgba: Uint8ClampedArray|Uint8Array, delayMs?: number}>} frames
 * @param {{width: number, height: number, loopCount?: number, transparent?: boolean}} options
 */
export function encodeGif(frames, options) {
  const width = Math.max(1, Math.min(4096, Math.round(options.width)));
  const height = Math.max(1, Math.min(4096, Math.round(options.height)));
  const loopCount = options.loopCount ?? 0; // 0 = infinite
  const transparent = Boolean(options.transparent);
  const transparentIndex = transparent ? 255 : -1;

  if (!Array.isArray(frames) || frames.length === 0) {
    throw new Error("NO_FRAMES");
  }

  const expectedLen = width * height * 4;
  for (const frame of frames) {
    if (!frame?.rgba || frame.rgba.length !== expectedLen) {
      throw new Error("FRAME_SIZE_MISMATCH");
    }
  }

  const palette = buildWebSafePlusGrayPalette(transparent);
  const out = [];

  // Header: GIF89a
  out.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

  // Logical Screen Descriptor
  out.push(width & 0xff, (width >> 8) & 0xff);
  out.push(height & 0xff, (height >> 8) & 0xff);
  // Packed: Global Color Table Flag (1), Color Res (7 -> 111), Sort (0), Size of GCT (7 -> 256 colors)
  out.push(0xf7);
  out.push(transparent ? 255 : 0); // Background color index
  out.push(0); // Pixel aspect ratio

  // Global Color Table (256 * 3 bytes)
  for (let i = 0; i < palette.length; i++) {
    out.push(palette[i]);
  }

  // Netscape 2.0 Application Extension for looping (when >1 frames or loop requested)
  if (frames.length > 1 && loopCount >= 0) {
    out.push(0x21, 0xff, 0x0b);
    const ns = "NETSCAPE2.0";
    for (let i = 0; i < ns.length; i++) {
      out.push(ns.charCodeAt(i));
    }
    out.push(0x03, 0x01, loopCount & 0xff, (loopCount >> 8) & 0xff, 0x00);
  }

  for (const frame of frames) {
    const delayCs = Math.max(2, Math.min(65535, Math.round((frame.delayMs ?? 200) / 10)));
    // Graphic Control Extension
    out.push(0x21, 0xf9, 0x04);
    // Disposal method = 2 (restore to background) when transparent, else 1 (do not dispose)
    const disposal = transparent ? 2 : 1;
    const packedGce = (disposal << 2) | (transparent ? 0x01 : 0x00);
    out.push(packedGce);
    out.push(delayCs & 0xff, (delayCs >> 8) & 0xff);
    out.push(transparent ? 255 : 0);
    out.push(0x00);

    // Image Descriptor
    out.push(0x2c);
    out.push(0, 0, 0, 0); // left, top = 0
    out.push(width & 0xff, (width >> 8) & 0xff);
    out.push(height & 0xff, (height >> 8) & 0xff);
    out.push(0x00); // No local color table, not interlaced

    // LZW Minimum Code Size = 8
    out.push(8);
    const indices = quantizeFrameToIndices(frame.rgba, palette, transparentIndex);
    const lzwBytes = lzwEncode(indices, 8);
    pushSubBlocks(out, lzwBytes);
  }

  // GIF Trailer
  out.push(0x3b);
  return new Uint8Array(out);
}

// ---------------------------------------------------------------------------
// GIF89a / GIF87a Decoder (Uint8Array -> { width, height, frames: [{ rgba, delayMs, ... }] })
// Properly handles LZW decompression, interlaced images, Local Color Tables,
// transparent index, and Disposal Methods 0/1/2/3.
// ---------------------------------------------------------------------------

function readSubBlocks(bytes, pos) {
  const chunks = [];
  let total = 0;
  while (pos < bytes.length) {
    const size = bytes[pos++];
    if (size === 0) {
      break;
    }
    const end = Math.min(bytes.length, pos + size);
    chunks.push(bytes.subarray(pos, end));
    total += end - pos;
    pos = end;
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return { data: merged, nextPos: pos };
}

function lzwDecode(data, minCodeSize, pixelCount) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const output = new Uint8Array(pixelCount);
  let outPos = 0;

  let codeSize = minCodeSize + 1;
  let codeMask = (1 << codeSize) - 1;
  let nextCode = eoiCode + 1;

  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4096);

  function initDict() {
    for (let i = 0; i < clearCode; i++) {
      prefix[i] = -1;
      suffix[i] = i;
    }
    codeSize = minCodeSize + 1;
    codeMask = (1 << codeSize) - 1;
    nextCode = eoiCode + 1;
  }

  initDict();

  let bitBuffer = 0;
  let bitCount = 0;
  let bytePos = 0;

  function readCode() {
    while (bitCount < codeSize && bytePos < data.length) {
      bitBuffer |= data[bytePos++] << bitCount;
      bitCount += 8;
    }
    if (bitCount < codeSize) {
      return -1;
    }
    const code = bitBuffer & codeMask;
    bitBuffer >>>= codeSize;
    bitCount -= codeSize;
    return code;
  }

  let prevCode = -1;
  let firstChar = 0;

  while (outPos < pixelCount) {
    const code = readCode();
    if (code === -1 || code === eoiCode) {
      break;
    }
    if (code === clearCode) {
      initDict();
      prevCode = -1;
      continue;
    }

    let inCode = code;
    let stackTop = 0;
    if (code >= nextCode) {
      if (prevCode === -1) {
        break;
      }
      stack[stackTop++] = firstChar;
      inCode = prevCode;
    }

    let safety = 0;
    while (inCode >= clearCode && safety++ < 4096) {
      stack[stackTop++] = suffix[inCode];
      inCode = prefix[inCode];
      if (inCode < 0) break;
    }
    firstChar = suffix[inCode];
    stack[stackTop++] = firstChar;

    while (stackTop > 0 && outPos < pixelCount) {
      output[outPos++] = stack[--stackTop];
    }

    if (prevCode !== -1 && nextCode < 4096) {
      prefix[nextCode] = prevCode;
      suffix[nextCode] = firstChar;
      nextCode++;
      if (nextCode === 1 << codeSize && codeSize < 12) {
        codeSize++;
        codeMask = (1 << codeSize) - 1;
      }
    }
    prevCode = code;
  }

  return output;
}

function deinterlaceRows(height) {
  const order = [];
  const passes = [
    [0, 8],
    [4, 8],
    [2, 4],
    [1, 2],
  ];
  for (const [start, step] of passes) {
    for (let y = start; y < height; y += step) {
      order.push(y);
    }
  }
  return order;
}

export function decodeGif(inputBytes) {
  const bytes = inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes);
  if (bytes.length < 14) {
    throw new Error("INVALID_GIF");
  }
  const header = String.fromCharCode(...bytes.subarray(0, 6));
  if (header !== "GIF87a" && header !== "GIF89a") {
    throw new Error("INVALID_GIF");
  }

  const width = bytes[6] | (bytes[7] << 8);
  const height = bytes[8] | (bytes[9] << 8);
  if (width === 0 || height === 0 || width * height > 25_000_000) {
    throw new Error("GIF_TOO_LARGE");
  }

  const packed = bytes[10];
  const hasGct = Boolean(packed & 0x80);
  const gctSize = hasGct ? 1 << ((packed & 0x07) + 1) : 0;
  let pos = 13;

  let gct = null;
  if (hasGct) {
    const gctEnd = pos + gctSize * 3;
    if (gctEnd > bytes.length) {
      throw new Error("INVALID_GIF");
    }
    gct = bytes.subarray(pos, gctEnd);
    pos = gctEnd;
  }

  const canvas = new Uint8ClampedArray(width * height * 4);
  const frames = [];
  let gce = { disposal: 0, transparentFlag: false, delayMs: 100, transparentIndex: 0 };

  while (pos < bytes.length) {
    const block = bytes[pos++];
    if (block === 0x3b) {
      break; // Trailer
    }
    if (block === 0x21) {
      const label = bytes[pos++];
      if (label === 0xf9 && pos + 5 <= bytes.length) {
        const blockSize = bytes[pos++];
        if (blockSize === 4) {
          const gcePacked = bytes[pos];
          const disposal = (gcePacked >> 2) & 0x07;
          const transparentFlag = Boolean(gcePacked & 0x01);
          const delayCs = bytes[pos + 1] | (bytes[pos + 2] << 8);
          const transparentIndex = bytes[pos + 3];
          gce = {
            disposal,
            transparentFlag,
            delayMs: delayCs > 0 ? delayCs * 10 : 100,
            transparentIndex,
          };
          pos += 4;
          if (bytes[pos] === 0) pos++;
        } else {
          pos += blockSize;
          pos = readSubBlocks(bytes, pos).nextPos;
        }
      } else {
        const appBlockSize = bytes[pos++];
        pos += appBlockSize;
        pos = readSubBlocks(bytes, pos).nextPos;
      }
      continue;
    }

    if (block === 0x2c) {
      if (pos + 9 > bytes.length) {
        throw new Error("INVALID_GIF");
      }
      const left = bytes[pos] | (bytes[pos + 1] << 8);
      const top = bytes[pos + 2] | (bytes[pos + 3] << 8);
      const imgW = bytes[pos + 4] | (bytes[pos + 5] << 8);
      const imgH = bytes[pos + 6] | (bytes[pos + 7] << 8);
      const imgPacked = bytes[pos + 8];
      pos += 9;

      const hasLct = Boolean(imgPacked & 0x80);
      const interlaced = Boolean(imgPacked & 0x40);
      const lctSize = hasLct ? 1 << ((imgPacked & 0x07) + 1) : 0;

      let colorTable = gct;
      if (hasLct) {
        const lctEnd = pos + lctSize * 3;
        if (lctEnd > bytes.length) {
          throw new Error("INVALID_GIF");
        }
        colorTable = bytes.subarray(pos, lctEnd);
        pos = lctEnd;
      }
      if (!colorTable) {
        throw new Error("INVALID_GIF");
      }

      const minCodeSize = bytes[pos++];
      if (minCodeSize < 2 || minCodeSize > 11) {
        throw new Error("INVALID_GIF");
      }
      const { data, nextPos } = readSubBlocks(bytes, pos);
      pos = nextPos;

      const indices = lzwDecode(data, minCodeSize, imgW * imgH);
      const prevCanvas = gce.disposal === 3 ? new Uint8ClampedArray(canvas) : null;
      const rowMap = interlaced ? deinterlaceRows(imgH) : null;

      for (let ry = 0; ry < imgH; ry++) {
        const dstY = top + (rowMap ? rowMap[ry] : ry);
        if (dstY < 0 || dstY >= height) continue;
        for (let rx = 0; rx < imgW; rx++) {
          const dstX = left + rx;
          if (dstX < 0 || dstX >= width) continue;
          const colorIdx = indices[ry * imgW + rx];
          if (gce.transparentFlag && colorIdx === gce.transparentIndex) {
            continue;
          }
          const cOff = colorIdx * 3;
          if (cOff + 2 >= colorTable.length) continue;
          const pOff = (dstY * width + dstX) * 4;
          canvas[pOff] = colorTable[cOff];
          canvas[pOff + 1] = colorTable[cOff + 1];
          canvas[pOff + 2] = colorTable[cOff + 2];
          canvas[pOff + 3] = 255;
        }
      }

      frames.push({
        index: frames.length,
        width,
        height,
        delayMs: gce.delayMs,
        rgba: new Uint8ClampedArray(canvas),
      });

      if (gce.disposal === 2) {
        for (let ry = 0; ry < imgH; ry++) {
          const dstY = top + ry;
          if (dstY < 0 || dstY >= height) continue;
          for (let rx = 0; rx < imgW; rx++) {
            const dstX = left + rx;
            if (dstX < 0 || dstX >= width) continue;
            const pOff = (dstY * width + dstX) * 4;
            canvas[pOff] = 0;
            canvas[pOff + 1] = 0;
            canvas[pOff + 2] = 0;
            canvas[pOff + 3] = 0;
          }
        }
      } else if (gce.disposal === 3 && prevCanvas) {
        canvas.set(prevCanvas);
      }

      gce = { disposal: 0, transparentFlag: false, delayMs: 100, transparentIndex: 0 };
      if (frames.length >= 400) {
        break;
      }
      continue;
    }

    // Unknown byte - abort safely
    break;
  }

  if (frames.length === 0) {
    throw new Error("INVALID_GIF");
  }

  return { width, height, header, frames };
}
