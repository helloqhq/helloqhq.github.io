const ASCII_DECODER = new TextDecoder("utf-8", { fatal: false });

export const EXIF_LIMITS = {
  maxFileBytes: 50 * 1024 * 1024,
  maxIfdEntries: 512,
  maxTagBytes: 64 * 1024,
};

const TYPE_SIZES = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  6: 1, // SBYTE
  7: 1, // UNDEFINED
  8: 2, // SSHORT
  9: 4, // SLONG
  10: 8, // SRATIONAL
  11: 4, // FLOAT
  12: 8, // DOUBLE
};

const TAG_NAMES = {
  ifd0: {
    0x010e: { name: "ImageDescription", zh: "图像描述", en: "Image Description", group: "image" },
    0x010f: { name: "Make", zh: "相机制造商", en: "Camera Make", group: "camera" },
    0x0110: { name: "Model", zh: "相机型号", en: "Camera Model", group: "camera" },
    0x0112: { name: "Orientation", zh: "图像方向", en: "Orientation", group: "image" },
    0x011a: { name: "XResolution", zh: "水平分辨率", en: "X Resolution", group: "image" },
    0x011b: { name: "YResolution", zh: "垂直分辨率", en: "Y Resolution", group: "image" },
    0x0128: { name: "ResolutionUnit", zh: "分辨率单位", en: "Resolution Unit", group: "image" },
    0x0131: { name: "Software", zh: "处理软件", en: "Software", group: "image" },
    0x0132: { name: "DateTime", zh: "修改时间", en: "Modify Date", group: "image" },
    0x013b: { name: "Artist", zh: "作者", en: "Artist", group: "image" },
    0x0213: { name: "YCbCrPositioning", zh: "色度定位", en: "YCbCr Positioning", group: "image" },
    0x8298: { name: "Copyright", zh: "版权信息", en: "Copyright", group: "image" },
    0x8769: { name: "ExifIFDPointer", zh: "Exif 子表指针", en: "Exif IFD Pointer", group: "other" },
    0x8825: { name: "GPSInfoIFDPointer", zh: "GPS 子表指针", en: "GPS IFD Pointer", group: "gps" },
  },
  exif: {
    0x829a: { name: "ExposureTime", zh: "快门速度", en: "Exposure Time", group: "camera" },
    0x829d: { name: "FNumber", zh: "光圈值", en: "Aperture (F-Number)", group: "camera" },
    0x8822: { name: "ExposureProgram", zh: "曝光程序", en: "Exposure Program", group: "camera" },
    0x8827: { name: "ISOSpeedRatings", zh: "ISO 感光度", en: "ISO", group: "camera" },
    0x9000: { name: "ExifVersion", zh: "EXIF 版本", en: "EXIF Version", group: "image" },
    0x9003: { name: "DateTimeOriginal", zh: "拍摄时间", en: "Date Taken", group: "camera" },
    0x9004: { name: "DateTimeDigitized", zh: "数字化时间", en: "Date Digitized", group: "image" },
    0x9010: { name: "OffsetTime", zh: "时区偏移", en: "Time Zone Offset", group: "image" },
    0x9011: { name: "OffsetTimeOriginal", zh: "拍摄时区偏移", en: "Original Time Zone", group: "camera" },
    0x9201: { name: "ShutterSpeedValue", zh: "APEX 快门值", en: "Shutter Speed Value", group: "camera" },
    0x9202: { name: "ApertureValue", zh: "APEX 光圈值", en: "Aperture Value", group: "camera" },
    0x9203: { name: "BrightnessValue", zh: "亮度值", en: "Brightness Value", group: "camera" },
    0x9204: { name: "ExposureBiasValue", zh: "曝光补偿", en: "Exposure Bias", group: "camera" },
    0x9205: { name: "MaxApertureValue", zh: "最大光圈", en: "Max Aperture", group: "camera" },
    0x9207: { name: "MeteringMode", zh: "测光模式", en: "Metering Mode", group: "camera" },
    0x9208: { name: "LightSource", zh: "光源", en: "Light Source", group: "camera" },
    0x9209: { name: "Flash", zh: "闪光灯", en: "Flash", group: "camera" },
    0x920a: { name: "FocalLength", zh: "焦距", en: "Focal Length", group: "camera" },
    0x9286: { name: "UserComment", zh: "用户注释", en: "User Comment", group: "image" },
    0xa000: { name: "FlashpixVersion", zh: "Flashpix 版本", en: "Flashpix Version", group: "image" },
    0xa001: { name: "ColorSpace", zh: "色彩空间", en: "Color Space", group: "image" },
    0xa002: { name: "PixelXDimension", zh: "图像宽度", en: "EXIF Width", group: "image" },
    0xa003: { name: "PixelYDimension", zh: "图像高度", en: "EXIF Height", group: "image" },
    0xa005: { name: "InteroperabilityIFDPointer", zh: "互通子表指针", en: "Interop Pointer", group: "other" },
    0xa20e: { name: "FocalPlaneXResolution", zh: "焦平面水平分辨率", en: "Focal Plane X Res", group: "camera" },
    0xa20f: { name: "FocalPlaneYResolution", zh: "焦平面垂直分辨率", en: "Focal Plane Y Res", group: "camera" },
    0xa217: { name: "SensingMethod", zh: "感光器类型", en: "Sensing Method", group: "camera" },
    0xa401: { name: "CustomRendered", zh: "自定义渲染", en: "Custom Rendered", group: "image" },
    0xa402: { name: "ExposureMode", zh: "曝光模式", en: "Exposure Mode", group: "camera" },
    0xa403: { name: "WhiteBalance", zh: "白平衡", en: "White Balance", group: "camera" },
    0xa404: { name: "DigitalZoomRatio", zh: "数码变焦比", en: "Digital Zoom Ratio", group: "camera" },
    0xa405: { name: "FocalLengthIn35mmFilm", zh: "等效 35mm 焦距", en: "35mm Focal Length", group: "camera" },
    0xa406: { name: "SceneCaptureType", zh: "场景拍摄类型", en: "Scene Capture Type", group: "camera" },
    0xa430: { name: "CameraOwnerName", zh: "相机拥有者", en: "Camera Owner", group: "image" },
    0xa431: { name: "BodySerialNumber", zh: "机身序列号", en: "Serial Number", group: "camera" },
    0xa432: { name: "LensSpecification", zh: "镜头规格", en: "Lens Specification", group: "camera" },
    0xa433: { name: "LensMake", zh: "镜头品牌", en: "Lens Make", group: "camera" },
    0xa434: { name: "LensModel", zh: "镜头型号", en: "Lens Model", group: "camera" },
    0xa435: { name: "LensSerialNumber", zh: "镜头序列号", en: "Lens Serial Number", group: "camera" },
  },
  gps: {
    0x0000: { name: "GPSVersionID", zh: "GPS 版本", en: "GPS Version", group: "gps" },
    0x0001: { name: "GPSLatitudeRef", zh: "纬度半球", en: "Latitude Ref", group: "gps" },
    0x0002: { name: "GPSLatitude", zh: "纬度", en: "Latitude", group: "gps" },
    0x0003: { name: "GPSLongitudeRef", zh: "经度半球", en: "Longitude Ref", group: "gps" },
    0x0004: { name: "GPSLongitude", zh: "经度", en: "Longitude", group: "gps" },
    0x0005: { name: "GPSAltitudeRef", zh: "海拔基准", en: "Altitude Ref", group: "gps" },
    0x0006: { name: "GPSAltitude", zh: "海拔高度", en: "Altitude", group: "gps" },
    0x0007: { name: "GPSTimeStamp", zh: "GPS 时间 (UTC)", en: "GPS Time (UTC)", group: "gps" },
    0x000c: { name: "GPSSpeedRef", zh: "速度单位", en: "Speed Ref", group: "gps" },
    0x000d: { name: "GPSSpeed", zh: "移动速度", en: "GPS Speed", group: "gps" },
    0x0010: { name: "GPSImgDirectionRef", zh: "方向基准", en: "Img Direction Ref", group: "gps" },
    0x0011: { name: "GPSImgDirection", zh: "拍摄方位角", en: "Img Direction", group: "gps" },
    0x0012: { name: "GPSMapDatum", zh: "大地坐标系", en: "Map Datum", group: "gps" },
    0x001d: { name: "GPSDateStamp", zh: "GPS 日期", en: "GPS Date", group: "gps" },
    0x001f: { name: "GPSHPositioningError", zh: "水平定位误差", en: "Positioning Error", group: "gps" },
  },
  interop: {
    0x0001: { name: "InteroperabilityIndex", zh: "互通规范索引", en: "Interop Index", group: "image" },
    0x0002: { name: "InteroperabilityVersion", zh: "互通版本", en: "Interop Version", group: "image" },
  },
};

const ORIENTATION_LABELS = {
  1: { zh: "正常 (1)", en: "Normal (1)" },
  2: { zh: "水平翻转 (2)", en: "Flip Horizontal (2)" },
  3: { zh: "旋转 180° (3)", en: "Rotate 180° (3)" },
  4: { zh: "垂直翻转 (4)", en: "Flip Vertical (4)" },
  5: { zh: "顺时针 90° + 水平翻转 (5)", en: "Transpose (5)" },
  6: { zh: "顺时针 90° (6)", en: "Rotate 90° CW (6)" },
  7: { zh: "逆时针 90° + 水平翻转 (7)", en: "Transverse (7)" },
  8: { zh: "逆时针 90° (8)", en: "Rotate 270° CW (8)" },
};

const EXPOSURE_PROGRAM_LABELS = {
  0: "Not defined",
  1: "Manual",
  2: "Program AE",
  3: "Aperture-priority AE",
  4: "Shutter speed priority AE",
  5: "Creative (Slow speed)",
  6: "Action (High speed)",
  7: "Portrait",
  8: "Landscape",
};

const METERING_MODE_LABELS = {
  0: "Unknown",
  1: "Average",
  2: "Center-weighted average",
  3: "Spot",
  4: "Multi-spot",
  5: "Multi-segment (Pattern)",
  6: "Partial",
  255: "Other",
};

function createExifError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function toUint8Array(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  throw createExifError("INVALID_INPUT", "Expected binary image buffer.");
}

function readAscii(bytes, start, length) {
  let out = "";
  for (let i = 0; i < length && start + i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[start + i]);
  }
  return out;
}

export function detectImageFormat(input) {
  const bytes = toUint8Array(input);
  if (bytes.length < 4) return "unknown";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpeg";
  if (
    bytes.length >= 12 &&
    readAscii(bytes, 0, 4) === "RIFF" &&
    readAscii(bytes, 8, 4) === "WEBP"
  ) {
    return "webp";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  if (
    (bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) ||
    (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a)
  ) {
    return "tiff";
  }
  return "unknown";
}

function scanJpeg(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;
  let tiffBytes = null;
  let width = null;
  let height = null;
  let hasXmp = false;
  let hasIptc = false;
  let hasComment = false;
  const segments = [];

  while (offset + 1 < bytes.length) {
    while (offset < bytes.length && bytes[offset] === 0xff) {
      if (offset + 1 < bytes.length && bytes[offset + 1] === 0xff) {
        offset += 1;
      } else {
        break;
      }
    }
    if (offset + 1 >= bytes.length || bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];

    if (marker === 0xd9 || marker === 0xda) {
      if (marker === 0xda) {
        segments.push({ marker, start: offset, end: bytes.length, kind: "SOS" });
      }
      break;
    }

    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      offset += 2;
      continue;
    }

    if (offset + 4 > bytes.length) break;
    const length = view.getUint16(offset + 2, false);
    if (length < 2 || offset + 2 + length > bytes.length) break;

    const payloadStart = offset + 4;
    const segmentEnd = offset + 2 + length;
    let kind = `M_${marker.toString(16).toUpperCase()}`;

    if (marker === 0xe1) {
      const header6 = readAscii(bytes, payloadStart, 6);
      const header29 = readAscii(bytes, payloadStart, 29);
      if (header6 === "Exif\0\0") {
        kind = "EXIF";
        if (!tiffBytes) {
          tiffBytes = bytes.subarray(payloadStart + 6, segmentEnd);
        }
      } else if (header29 === "http://ns.adobe.com/xap/1.0/\0") {
        kind = "XMP";
        hasXmp = true;
      } else {
        kind = "APP1";
      }
    } else if (marker === 0xed) {
      kind = "IPTC";
      hasIptc = true;
    } else if (marker === 0xec) {
      kind = "APP12";
    } else if (marker === 0xfe) {
      kind = "COM";
      hasComment = true;
    } else if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (payloadStart + 5 <= segmentEnd) {
        height = view.getUint16(payloadStart + 1, false);
        width = view.getUint16(payloadStart + 3, false);
      }
    }

    segments.push({ marker, start: offset, end: segmentEnd, kind });
    offset = segmentEnd;
  }

  return { tiffBytes, width, height, hasXmp, hasIptc, hasComment, segments };
}

function scanWebp(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  let tiffBytes = null;
  let width = null;
  let height = null;
  let hasXmp = false;
  const chunks = [];

  while (offset + 8 <= bytes.length) {
    const fourCC = readAscii(bytes, offset, 4);
    const size = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    const dataEnd = dataStart + size;
    if (dataEnd > bytes.length) break;

    const paddedEnd = dataEnd + (size % 2);
    chunks.push({ fourCC, start: offset, dataStart, dataEnd, paddedEnd, size });

    if (fourCC === "EXIF" && !tiffBytes) {
      if (readAscii(bytes, dataStart, 6) === "Exif\0\0") {
        tiffBytes = bytes.subarray(dataStart + 6, dataEnd);
      } else {
        tiffBytes = bytes.subarray(dataStart, dataEnd);
      }
    } else if (fourCC === "XMP ") {
      hasXmp = true;
    } else if (fourCC === "VP8X" && size >= 10) {
      width = 1 + (bytes[dataStart + 4] | (bytes[dataStart + 5] << 8) | (bytes[dataStart + 6] << 16));
      height = 1 + (bytes[dataStart + 7] | (bytes[dataStart + 8] << 8) | (bytes[dataStart + 9] << 16));
    } else if (fourCC === "VP8 " && size >= 10) {
      if (bytes[dataStart + 3] === 0x9d && bytes[dataStart + 4] === 0x01 && bytes[dataStart + 5] === 0x2a) {
        width = view.getUint16(dataStart + 6, true) & 0x3fff;
        height = view.getUint16(dataStart + 8, true) & 0x3fff;
      }
    } else if (fourCC === "VP8L" && size >= 5 && bytes[dataStart] === 0x2f) {
      const bits = view.getUint32(dataStart + 1, true);
      width = (bits & 0x3fff) + 1;
      height = ((bits >> 14) & 0x3fff) + 1;
    }

    offset = paddedEnd;
  }

  return { tiffBytes, width, height, hasXmp, chunks };
}

function scanPng(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8;
  let tiffBytes = null;
  let width = null;
  let height = null;
  let hasTextMeta = false;
  const chunks = [];

  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset, false);
    const type = readAscii(bytes, offset + 4, 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const totalEnd = dataEnd + 4;
    if (totalEnd > bytes.length) break;

    chunks.push({ type, start: offset, end: totalEnd, dataStart, dataEnd });

    if (type === "IHDR" && length >= 8) {
      width = view.getUint32(dataStart, false);
      height = view.getUint32(dataStart + 4, false);
    } else if (type === "eXIf" && !tiffBytes) {
      tiffBytes = bytes.subarray(dataStart, dataEnd);
    } else if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
      hasTextMeta = true;
    }

    offset = totalEnd;
    if (type === "IEND") break;
  }

  return { tiffBytes, width, height, hasTextMeta, chunks };
}

function readTagValue(view, bytes, type, count, valueOrOffsetPos, littleEndian) {
  const unitSize = TYPE_SIZES[type];
  if (!unitSize) return null;
  const totalBytes = count * unitSize;
  if (totalBytes <= 0 || totalBytes > EXIF_LIMITS.maxTagBytes) return null;

  let dataOffset = valueOrOffsetPos;
  if (totalBytes > 4) {
    dataOffset = view.getUint32(valueOrOffsetPos, littleEndian);
  }
  if (dataOffset < 0 || dataOffset + totalBytes > bytes.length) {
    return null;
  }

  if (type === 2) {
    const slice = bytes.subarray(dataOffset, dataOffset + totalBytes);
    let end = slice.indexOf(0);
    if (end === -1) end = slice.length;
    return ASCII_DECODER.decode(slice.subarray(0, end)).trim();
  }

  if (type === 1 || type === 7) {
    if (count === 1) return bytes[dataOffset];
    return Array.from(bytes.subarray(dataOffset, dataOffset + Math.min(count, 64)));
  }

  const values = [];
  for (let i = 0; i < count; i += 1) {
    const pos = dataOffset + i * unitSize;
    switch (type) {
      case 3:
        values.push(view.getUint16(pos, littleEndian));
        break;
      case 4:
        values.push(view.getUint32(pos, littleEndian));
        break;
      case 5: {
        const num = view.getUint32(pos, littleEndian);
        const den = view.getUint32(pos + 4, littleEndian);
        values.push({ num, den, value: den ? num / den : 0 });
        break;
      }
      case 6:
        values.push(view.getInt8(pos));
        break;
      case 8:
        values.push(view.getInt16(pos, littleEndian));
        break;
      case 9:
        values.push(view.getInt32(pos, littleEndian));
        break;
      case 10: {
        const num = view.getInt32(pos, littleEndian);
        const den = view.getInt32(pos + 4, littleEndian);
        values.push({ num, den, value: den ? num / den : 0 });
        break;
      }
      case 11:
        values.push(view.getFloat32(pos, littleEndian));
        break;
      case 12:
        values.push(view.getFloat64(pos, littleEndian));
        break;
      default:
        break;
    }
  }

  return count === 1 ? values[0] : values;
}

function formatExifTagValue(ifdKind, tagId, raw) {
  if (raw === null || raw === undefined) return "";

  if (ifdKind === "exif" && tagId === 0x829a && typeof raw === "object" && "num" in raw) {
    if (raw.value > 0 && raw.value < 1) {
      const denom = Math.round(1 / raw.value);
      return `1/${denom} s`;
    }
    return `${Number(raw.value.toFixed(3))} s`;
  }

  if (ifdKind === "exif" && tagId === 0x829d && typeof raw === "object" && "value" in raw) {
    return `f/${Number(raw.value.toFixed(1))}`;
  }

  if (ifdKind === "exif" && tagId === 0x920a && typeof raw === "object" && "value" in raw) {
    return `${Number(raw.value.toFixed(1))} mm`;
  }

  if (ifdKind === "exif" && tagId === 0xa405 && typeof raw === "number") {
    return `${raw} mm`;
  }

  if (ifdKind === "exif" && tagId === 0x9204 && typeof raw === "object" && "value" in raw) {
    const v = Number(raw.value.toFixed(2));
    return `${v >= 0 ? "+" : ""}${v} EV`;
  }

  if (ifdKind === "exif" && tagId === 0x8822 && typeof raw === "number") {
    return EXPOSURE_PROGRAM_LABELS[raw] || String(raw);
  }

  if (ifdKind === "exif" && tagId === 0x9207 && typeof raw === "number") {
    return METERING_MODE_LABELS[raw] || String(raw);
  }

  if (ifdKind === "exif" && tagId === 0x9209 && typeof raw === "number") {
    return (raw & 1) === 1 ? "Fired" : "Did not fire";
  }

  if (ifdKind === "exif" && tagId === 0xa403 && typeof raw === "number") {
    return raw === 0 ? "Auto" : raw === 1 ? "Manual" : String(raw);
  }

  if (ifdKind === "exif" && tagId === 0xa001 && typeof raw === "number") {
    return raw === 1 ? "sRGB" : raw === 65535 ? "Uncalibrated" : String(raw);
  }

  if (ifdKind === "exif" && tagId === 0x9000 && Array.isArray(raw)) {
    return raw.map((c) => String.fromCharCode(c)).join("");
  }

  if (ifdKind === "ifd0" && tagId === 0x0112 && typeof raw === "number") {
    return ORIENTATION_LABELS[raw]?.en || String(raw);
  }

  if (ifdKind === "ifd0" && tagId === 0x0128 && typeof raw === "number") {
    return raw === 2 ? "inches" : raw === 3 ? "cm" : String(raw);
  }

  if (ifdKind === "gps" && (tagId === 0x0002 || tagId === 0x0004) && Array.isArray(raw) && raw.length >= 3) {
    const d = raw[0]?.value ?? 0;
    const m = raw[1]?.value ?? 0;
    const s = raw[2]?.value ?? 0;
    return `${d}° ${m}' ${s.toFixed(2)}"`;
  }

  if (ifdKind === "gps" && tagId === 0x0006 && typeof raw === "object" && "value" in raw) {
    return `${raw.value.toFixed(1)} m`;
  }

  if (ifdKind === "gps" && tagId === 0x0007 && Array.isArray(raw) && raw.length >= 3) {
    const pad = (v) => String(Math.floor(v)).padStart(2, "0");
    return `${pad(raw[0]?.value ?? 0)}:${pad(raw[1]?.value ?? 0)}:${pad(raw[2]?.value ?? 0)} UTC`;
  }

  if (typeof raw === "object" && !Array.isArray(raw) && "value" in raw) {
    return String(Number(raw.value.toFixed(4)));
  }

  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === "object" && item && "value" in item ? Number(item.value.toFixed(4)) : item))
      .join(", ");
  }

  return String(raw);
}

function parseIfd(view, bytes, offset, littleEndian, ifdKind, visitedOffsets) {
  if (!offset || offset + 2 > bytes.length || visitedOffsets.has(offset)) {
    return { tags: [], nextIfdOffset: 0 };
  }
  visitedOffsets.add(offset);

  const count = view.getUint16(offset, littleEndian);
  const safeCount = Math.min(count, EXIF_LIMITS.maxIfdEntries);
  const tags = [];
  const dict = TAG_NAMES[ifdKind] || {};

  for (let i = 0; i < safeCount; i += 1) {
    const entryOffset = offset + 2 + i * 12;
    if (entryOffset + 12 > bytes.length) break;

    const tagId = view.getUint16(entryOffset, littleEndian);
    const type = view.getUint16(entryOffset + 2, littleEndian);
    const valueCount = view.getUint32(entryOffset + 4, littleEndian);
    const rawValue = readTagValue(view, bytes, type, valueCount, entryOffset + 8, littleEndian);
    if (rawValue === null) continue;

    const meta = dict[tagId];
    const hexId = `0x${tagId.toString(16).toUpperCase().padStart(4, "0")}`;
    tags.push({
      tagId,
      hexId,
      ifd: ifdKind,
      name: meta?.name || `Tag_${hexId}`,
      labelZh: meta?.zh || `标签 ${hexId}`,
      labelEn: meta?.en || `Tag ${hexId}`,
      group: meta?.group || (ifdKind === "gps" ? "gps" : "other"),
      rawValue,
      displayValue: formatExifTagValue(ifdKind, tagId, rawValue),
    });
  }

  const nextPos = offset + 2 + count * 12;
  const nextIfdOffset = nextPos + 4 <= bytes.length ? view.getUint32(nextPos, littleEndian) : 0;
  return { tags, nextIfdOffset };
}

export function parseTiffExif(tiffBytes) {
  const bytes = toUint8Array(tiffBytes);
  if (bytes.length < 8) {
    throw createExifError("INVALID_TIFF", "TIFF/EXIF header is truncated.");
  }

  const endianMark = readAscii(bytes, 0, 2);
  let littleEndian;
  if (endianMark === "II") {
    littleEndian = true;
  } else if (endianMark === "MM") {
    littleEndian = false;
  } else {
    throw createExifError("INVALID_TIFF", "Invalid TIFF byte order marker.");
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(2, littleEndian) !== 0x002a) {
    throw createExifError("INVALID_TIFF", "Invalid TIFF magic number (expected 42).");
  }

  const ifd0Offset = view.getUint32(4, littleEndian);
  const visited = new Set();
  const { tags: ifd0Tags, nextIfdOffset } = parseIfd(view, bytes, ifd0Offset, littleEndian, "ifd0", visited);

  const allTags = [...ifd0Tags];

  const exifPointer = ifd0Tags.find((tag) => tag.tagId === 0x8769 && typeof tag.rawValue === "number");
  if (exifPointer) {
    const { tags: exifTags } = parseIfd(
      view,
      bytes,
      exifPointer.rawValue,
      littleEndian,
      "exif",
      visited,
    );
    allTags.push(...exifTags);

    const interopPointer = exifTags.find(
      (tag) => tag.tagId === 0xa005 && typeof tag.rawValue === "number",
    );
    if (interopPointer) {
      const { tags: interopTags } = parseIfd(
        view,
        bytes,
        interopPointer.rawValue,
        littleEndian,
        "interop",
        visited,
      );
      allTags.push(...interopTags);
    }
  }

  const gpsPointer = ifd0Tags.find((tag) => tag.tagId === 0x8825 && typeof tag.rawValue === "number");
  if (gpsPointer) {
    const { tags: gpsTags } = parseIfd(
      view,
      bytes,
      gpsPointer.rawValue,
      littleEndian,
      "gps",
      visited,
    );
    allTags.push(...gpsTags);
  }

  return {
    byteOrder: littleEndian ? "Little-Endian (II)" : "Big-Endian (MM)",
    hasThumbnail: nextIfdOffset > 0 && nextIfdOffset < bytes.length,
    tags: allTags.filter(
      (tag) => tag.tagId !== 0x8769 && tag.tagId !== 0x8825 && tag.tagId !== 0xa005,
    ),
  };
}

function dmsToDecimal(dmsArray, ref) {
  if (!Array.isArray(dmsArray) || dmsArray.length < 3) return null;
  const d = dmsArray[0]?.value ?? 0;
  const m = dmsArray[1]?.value ?? 0;
  const s = dmsArray[2]?.value ?? 0;
  let decimal = d + m / 60 + s / 3600;
  if (ref === "S" || ref === "W") {
    decimal = -decimal;
  }
  return Number(decimal.toFixed(6));
}

function buildSummary(tags) {
  const byName = Object.fromEntries(tags.map((tag) => [tag.name, tag]));

  const make = byName.Make?.displayValue || "";
  const model = byName.Model?.displayValue || "";
  const camera = model
    ? make && !model.toLowerCase().startsWith(make.toLowerCase())
      ? `${make} ${model}`
      : model
    : make;

  const latDecimal = dmsToDecimal(byName.GPSLatitude?.rawValue, byName.GPSLatitudeRef?.displayValue);
  const lonDecimal = dmsToDecimal(
    byName.GPSLongitude?.rawValue,
    byName.GPSLongitudeRef?.displayValue,
  );
  let gps = null;
  if (latDecimal !== null && lonDecimal !== null) {
    const altVal = byName.GPSAltitude?.rawValue?.value;
    const altRef = byName.GPSAltitudeRef?.rawValue === 1 ? -1 : 1;
    gps = {
      latitude: latDecimal,
      longitude: lonDecimal,
      latitudeText: `${Math.abs(latDecimal).toFixed(6)}° ${latDecimal >= 0 ? "N" : "S"}`,
      longitudeText: `${Math.abs(lonDecimal).toFixed(6)}° ${lonDecimal >= 0 ? "E" : "W"}`,
      altitudeText:
        typeof altVal === "number" ? `${(altVal * altRef).toFixed(1)} m` : null,
    };
  }

  return {
    camera: camera || null,
    lens: byName.LensModel?.displayValue || null,
    aperture: byName.FNumber?.displayValue || null,
    shutter: byName.ExposureTime?.displayValue || null,
    iso: byName.ISOSpeedRatings?.displayValue || null,
    focalLength: byName.FocalLength?.displayValue || null,
    takenAt: byName.DateTimeOriginal?.displayValue || byName.DateTime?.displayValue || null,
    software: byName.Software?.displayValue || null,
    orientation: byName.Orientation?.rawValue ?? null,
    gps,
  };
}

export function parseImageExif(input) {
  const bytes = toUint8Array(input);
  if (bytes.length > EXIF_LIMITS.maxFileBytes) {
    throw createExifError("FILE_TOO_LARGE", "Image file exceeds 50 MB limit.");
  }

  const format = detectImageFormat(bytes);
  let container = { tiffBytes: null, width: null, height: null, hasXmp: false, hasIptc: false, hasComment: false };

  if (format === "jpeg") {
    container = scanJpeg(bytes);
  } else if (format === "webp") {
    container = scanWebp(bytes);
  } else if (format === "png") {
    container = scanPng(bytes);
  } else if (format === "tiff") {
    container = { tiffBytes: bytes, width: null, height: null, hasXmp: false, hasIptc: false, hasComment: false };
  }

  let exifResult = { byteOrder: null, hasThumbnail: false, tags: [] };
  if (container.tiffBytes && container.tiffBytes.length >= 8) {
    try {
      exifResult = parseTiffExif(container.tiffBytes);
    } catch {
      exifResult = { byteOrder: null, hasThumbnail: false, tags: [] };
    }
  }

  const summary = buildSummary(exifResult.tags);
  const pixelWidth =
    container.width ||
    exifResult.tags.find((t) => t.name === "PixelXDimension")?.rawValue ||
    null;
  const pixelHeight =
    container.height ||
    exifResult.tags.find((t) => t.name === "PixelYDimension")?.rawValue ||
    null;

  return {
    format,
    fileSize: bytes.length,
    width: typeof pixelWidth === "number" ? pixelWidth : null,
    height: typeof pixelHeight === "number" ? pixelHeight : null,
    hasExif: exifResult.tags.length > 0,
    hasXmp: Boolean(container.hasXmp),
    hasIptc: Boolean(container.hasIptc),
    hasComment: Boolean(container.hasComment),
    hasTextMeta: Boolean(container.hasTextMeta),
    hasThumbnail: exifResult.hasThumbnail,
    byteOrder: exifResult.byteOrder,
    losslessStripSupported: format === "jpeg" || format === "webp" || format === "png",
    tags: exifResult.tags,
    summary,
  };
}

export function stripImageMetadata(input) {
  const bytes = toUint8Array(input);
  const format = detectImageFormat(bytes);
  const removedSegments = [];

  if (format === "jpeg") {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const pieces = [bytes.subarray(0, 2)];
    let offset = 2;

    while (offset + 1 < bytes.length) {
      while (offset < bytes.length && bytes[offset] === 0xff) {
        if (offset + 1 < bytes.length && bytes[offset + 1] === 0xff) {
          offset += 1;
        } else {
          break;
        }
      }
      if (offset + 1 >= bytes.length || bytes[offset] !== 0xff) {
        pieces.push(bytes.subarray(offset));
        break;
      }

      const marker = bytes[offset + 1];
      if (marker === 0xda || marker === 0xd9) {
        pieces.push(bytes.subarray(offset));
        break;
      }
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        pieces.push(bytes.subarray(offset, offset + 2));
        offset += 2;
        continue;
      }
      if (offset + 4 > bytes.length) {
        pieces.push(bytes.subarray(offset));
        break;
      }

      const length = view.getUint16(offset + 2, false);
      const segmentEnd = offset + 2 + length;
      if (length < 2 || segmentEnd > bytes.length) {
        pieces.push(bytes.subarray(offset));
        break;
      }

      const isExifOrXmp = marker === 0xe1;
      const isApp12Or13 = marker === 0xec || marker === 0xed;
      const isComment = marker === 0xfe;

      if (isExifOrXmp || isApp12Or13 || isComment) {
        if (marker === 0xe1) {
          const sig6 = readAscii(bytes, offset + 4, 6);
          removedSegments.push(sig6 === "Exif\0\0" ? "EXIF (APP1)" : "XMP/APP1");
        } else if (marker === 0xed) {
          removedSegments.push("IPTC (APP13)");
        } else if (marker === 0xfe) {
          removedSegments.push("Comment (COM)");
        } else {
          removedSegments.push(`APP${marker - 0xe0}`);
        }
      } else {
        pieces.push(bytes.subarray(offset, segmentEnd));
      }

      offset = segmentEnd;
    }

    const totalLength = pieces.reduce((sum, piece) => sum + piece.length, 0);
    const cleanedBytes = new Uint8Array(totalLength);
    let cursor = 0;
    for (const piece of pieces) {
      cleanedBytes.set(piece, cursor);
      cursor += piece.length;
    }

    return {
      format,
      lossless: true,
      cleanedBytes,
      removedSegments,
      originalSize: bytes.length,
      cleanedSize: cleanedBytes.length,
    };
  }

  if (format === "webp") {
    const { chunks } = scanWebp(bytes);
    const kept = [];
    for (const chunk of chunks) {
      if (chunk.fourCC === "EXIF" || chunk.fourCC === "XMP ") {
        removedSegments.push(chunk.fourCC.trim());
        continue;
      }
      const copy = bytes.slice(chunk.start, chunk.paddedEnd);
      if (chunk.fourCC === "VP8X" && copy.length >= 12) {
        // Clear EXIF (bit 3 = 0x08) and XMP (bit 2 = 0x04) flags in VP8X
        copy[8] = copy[8] & ~0x0c;
      }
      kept.push(copy);
    }

    const payloadSize = kept.reduce((sum, item) => sum + item.length, 0);
    const cleanedBytes = new Uint8Array(12 + payloadSize);
    cleanedBytes.set(bytes.subarray(0, 12), 0);
    const view = new DataView(cleanedBytes.buffer);
    view.setUint32(4, 4 + payloadSize, true);
    let cursor = 12;
    for (const item of kept) {
      cleanedBytes.set(item, cursor);
      cursor += item.length;
    }

    return {
      format,
      lossless: true,
      cleanedBytes,
      removedSegments,
      originalSize: bytes.length,
      cleanedSize: cleanedBytes.length,
    };
  }

  if (format === "png") {
    const { chunks } = scanPng(bytes);
    const kept = [bytes.subarray(0, 8)];
    for (const chunk of chunks) {
      if (["eXIf", "tEXt", "iTXt", "zTXt"].includes(chunk.type)) {
        removedSegments.push(chunk.type);
      } else {
        kept.push(bytes.subarray(chunk.start, chunk.end));
      }
    }
    const totalLength = kept.reduce((sum, item) => sum + item.length, 0);
    const cleanedBytes = new Uint8Array(totalLength);
    let cursor = 0;
    for (const item of kept) {
      cleanedBytes.set(item, cursor);
      cursor += item.length;
    }

    return {
      format,
      lossless: true,
      cleanedBytes,
      removedSegments,
      originalSize: bytes.length,
      cleanedSize: cleanedBytes.length,
    };
  }

  throw createExifError(
    "UNSUPPORTED_LOSSLESS_FORMAT",
    "Direct lossless metadata stripping supports JPEG, WebP, and PNG.",
  );
}

// --- Built-in sample JPEG with rich EXIF + GPS for zero-asset testing ---

function buildSampleTiffExif() {
  const buf = [];
  const pushU16 = (v) => buf.push((v >> 8) & 0xff, v & 0xff);
  const pushU32 = (v) => buf.push((v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff);
  const patchU32 = (pos, v) => {
    buf[pos] = (v >>> 24) & 0xff;
    buf[pos + 1] = (v >>> 16) & 0xff;
    buf[pos + 2] = (v >>> 8) & 0xff;
    buf[pos + 3] = v & 0xff;
  };
  const writeAscii = (str) => {
    const start = buf.length;
    for (let i = 0; i < str.length; i += 1) buf.push(str.charCodeAt(i));
    buf.push(0);
    if (buf.length % 2 === 1) buf.push(0);
    return { offset: start, count: str.length + 1 };
  };
  const writeRationals = (pairs) => {
    const start = buf.length;
    for (const [n, d] of pairs) {
      pushU32(n);
      pushU32(d);
    }
    return start;
  };

  // Big-endian TIFF header
  buf.push(0x4d, 0x4d, 0x00, 0x2a);
  pushU32(8); // IFD0 offset

  // Reserve IFD0 (6 entries)
  const ifd0Start = buf.length;
  const ifd0Count = 6;
  for (let i = 0; i < 2 + ifd0Count * 12 + 4; i += 1) buf.push(0);

  // Reserve ExifIFD (7 entries)
  const exifIfdStart = buf.length;
  const exifIfdCount = 7;
  for (let i = 0; i < 2 + exifIfdCount * 12 + 4; i += 1) buf.push(0);

  // Reserve GPS IFD (6 entries)
  const gpsIfdStart = buf.length;
  const gpsIfdCount = 6;
  for (let i = 0; i < 2 + gpsIfdCount * 12 + 4; i += 1) buf.push(0);

  // Data area
  const make = writeAscii("UTool Optics");
  const model = writeAscii("UTool Demo Cam X1");
  const software = writeAscii("UTool Exif Studio 1.0");
  const dtOrig = writeAscii("2026:12:01 14:30:00");
  const lensModel = writeAscii("35mm f/1.8 Prime");
  const shutter = writeRationals([[1, 250]]);
  const fnumber = writeRationals([[18, 10]]);
  const focal = writeRationals([[35, 1]]);
  const lat = writeRationals([[31, 1], [13, 1], [4944, 100]]);
  const lon = writeRationals([[121, 1], [28, 1], [2532, 100]]);
  const alt = writeRationals([[185, 10]]);

  const writeIfdEntry = (ifdStart, idx, tag, type, count, valOrOff, isInlineAscii = false) => {
    const pos = ifdStart + 2 + idx * 12;
    buf[pos] = (tag >> 8) & 0xff;
    buf[pos + 1] = tag & 0xff;
    buf[pos + 2] = (type >> 8) & 0xff;
    buf[pos + 3] = type & 0xff;
    patchU32(pos + 4, count);
    if (type === 3 && count === 1) {
      buf[pos + 8] = (valOrOff >> 8) & 0xff;
      buf[pos + 9] = valOrOff & 0xff;
    } else if (isInlineAscii) {
      for (let i = 0; i < valOrOff.length && i < 4; i += 1) {
        buf[pos + 8 + i] = valOrOff.charCodeAt(i);
      }
    } else {
      patchU32(pos + 8, valOrOff);
    }
  };

  // Fill IFD0
  buf[ifd0Start] = 0;
  buf[ifd0Start + 1] = ifd0Count;
  writeIfdEntry(ifd0Start, 0, 0x010f, 2, make.count, make.offset);
  writeIfdEntry(ifd0Start, 1, 0x0110, 2, model.count, model.offset);
  writeIfdEntry(ifd0Start, 2, 0x0112, 3, 1, 1);
  writeIfdEntry(ifd0Start, 3, 0x0131, 2, software.count, software.offset);
  writeIfdEntry(ifd0Start, 4, 0x8769, 4, 1, exifIfdStart);
  writeIfdEntry(ifd0Start, 5, 0x8825, 4, 1, gpsIfdStart);

  // Fill ExifIFD
  buf[exifIfdStart] = 0;
  buf[exifIfdStart + 1] = exifIfdCount;
  writeIfdEntry(exifIfdStart, 0, 0x829a, 5, 1, shutter);
  writeIfdEntry(exifIfdStart, 1, 0x829d, 5, 1, fnumber);
  writeIfdEntry(exifIfdStart, 2, 0x8827, 3, 1, 100);
  writeIfdEntry(exifIfdStart, 3, 0x9003, 2, dtOrig.count, dtOrig.offset);
  writeIfdEntry(exifIfdStart, 4, 0x920a, 5, 1, focal);
  writeIfdEntry(exifIfdStart, 5, 0xa001, 3, 1, 1);
  writeIfdEntry(exifIfdStart, 6, 0xa434, 2, lensModel.count, lensModel.offset);

  // Fill GPS IFD
  buf[gpsIfdStart] = 0;
  buf[gpsIfdStart + 1] = gpsIfdCount;
  writeIfdEntry(gpsIfdStart, 0, 0x0001, 2, 2, "N\0", true);
  writeIfdEntry(gpsIfdStart, 1, 0x0002, 5, 3, lat);
  writeIfdEntry(gpsIfdStart, 2, 0x0003, 2, 2, "E\0", true);
  writeIfdEntry(gpsIfdStart, 3, 0x0004, 5, 3, lon);
  writeIfdEntry(gpsIfdStart, 4, 0x0005, 1, 1, 0);
  writeIfdEntry(gpsIfdStart, 5, 0x0006, 5, 1, alt);

  return new Uint8Array(buf);
}

// Valid 1x1 baseline JPEG without metadata
const MINIMAL_1X1_JPEG_BODY = new Uint8Array([
  0xff, 0xdb, 0x00, 0x43, 0x00,
  0x03, 0x02, 0x02, 0x03, 0x02, 0x02, 0x03, 0x03,
  0x03, 0x03, 0x04, 0x03, 0x03, 0x04, 0x05, 0x08,
  0x05, 0x05, 0x04, 0x04, 0x05, 0x0a, 0x07, 0x07,
  0x06, 0x08, 0x0c, 0x0a, 0x0c, 0x0c, 0x0b, 0x0a,
  0x0b, 0x0b, 0x0d, 0x0e, 0x12, 0x10, 0x0d, 0x0e,
  0x11, 0x0e, 0x0b, 0x0b, 0x10, 0x16, 0x10, 0x11,
  0x13, 0x14, 0x15, 0x15, 0x15, 0x0c, 0x0f, 0x17,
  0x18, 0x16, 0x14, 0x18, 0x12, 0x14, 0x15, 0x14,
  0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00,
  0xff, 0xc4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x09,
  0xff, 0xc4, 0x00, 0x14, 0x10, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xd2, 0xcf, 0x20,
  0xff, 0xd9,
]);

export function createSampleExifJpeg() {
  const tiff = buildSampleTiffExif();
  const app1Length = 2 + 6 + tiff.length;
  const app1 = new Uint8Array(2 + app1Length);
  app1[0] = 0xff;
  app1[1] = 0xe1;
  app1[2] = (app1Length >> 8) & 0xff;
  app1[3] = app1Length & 0xff;
  app1.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 4);
  app1.set(tiff, 10);

  const out = new Uint8Array(2 + app1.length + MINIMAL_1X1_JPEG_BODY.length);
  out[0] = 0xff;
  out[1] = 0xd8;
  out.set(app1, 2);
  out.set(MINIMAL_1X1_JPEG_BODY, 2 + app1.length);
  return out;
}
