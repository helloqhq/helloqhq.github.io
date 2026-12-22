// Pure-frontend Binary File Signature Detector & Magic Bytes Reference Database.

export const MAGIC_CATEGORIES = [
  { id: "all", zh: "全部", en: "All" },
  { id: "image", zh: "图片图像", en: "Images" },
  { id: "archive", zh: "压缩归档", en: "Archives" },
  { id: "document", zh: "文档数据库", en: "Docs & DB" },
  { id: "media", zh: "音频视频", en: "Audio & Video" },
  { id: "executable", zh: "可执行与字节码", en: "Executables" },
  { id: "font", zh: "字体文件", en: "Fonts" },
];

export const MAGIC_SIGNATURES = [
  // Images
  { id: "png", category: "image", name: "PNG", mime: "image/png", extensions: ["png"], offset: 0, hex: "89 50 4E 47 0D 0A 1A 0A", zh: "便携式网络图形 (PNG)", en: "Portable Network Graphics (PNG)" },
  { id: "jpeg", category: "image", name: "JPEG / JPG", mime: "image/jpeg", extensions: ["jpg", "jpeg", "jfif"], offset: 0, hex: "FF D8 FF", zh: "JPEG 联合图像格式", en: "JPEG Image" },
  { id: "gif89a", category: "image", name: "GIF89a", mime: "image/gif", extensions: ["gif"], offset: 0, hex: "47 49 46 38 39 61", zh: "GIF 89a 动图", en: "GIF 89a Image" },
  { id: "gif87a", category: "image", name: "GIF87a", mime: "image/gif", extensions: ["gif"], offset: 0, hex: "47 49 46 38 37 61", zh: "GIF 87a 静态图", en: "GIF 87a Image" },
  { id: "webp", category: "image", name: "WebP", mime: "image/webp", extensions: ["webp"], offset: 0, hex: "52 49 46 46 ?? ?? ?? ?? 57 45 42 50", zh: "Google WebP 现代图片", en: "Google WebP Image" },
  { id: "bmp", category: "image", name: "BMP", mime: "image/bmp", extensions: ["bmp", "dib"], offset: 0, hex: "42 4D", zh: "Windows 位图 (BMP)", en: "Windows Bitmap (BMP)" },
  { id: "ico", category: "image", name: "ICO", mime: "image/x-icon", extensions: ["ico"], offset: 0, hex: "00 00 01 00", zh: "Windows 图标 (ICO)", en: "Windows Icon (ICO)" },
  { id: "cur", category: "image", name: "CUR", mime: "image/x-win-bitmap", extensions: ["cur"], offset: 0, hex: "00 00 02 00", zh: "Windows 光标 (CUR)", en: "Windows Cursor (CUR)" },
  { id: "tiff-le", category: "image", name: "TIFF (Little Endian)", mime: "image/tiff", extensions: ["tif", "tiff"], offset: 0, hex: "49 49 2A 00", zh: "TIFF 图像 (小端序)", en: "TIFF Image (Little Endian)" },
  { id: "tiff-be", category: "image", name: "TIFF (Big Endian)", mime: "image/tiff", extensions: ["tif", "tiff"], offset: 0, hex: "4D 4D 00 2A", zh: "TIFF 图像 (大端序)", en: "TIFF Image (Big Endian)" },
  { id: "psd", category: "image", name: "PSD", mime: "image/vnd.adobe.photoshop", extensions: ["psd"], offset: 0, hex: "38 42 50 53", zh: "Adobe Photoshop 工程图", en: "Adobe Photoshop Document" },
  { id: "avif", category: "image", name: "AVIF", mime: "image/avif", extensions: ["avif"], offset: 4, hex: "66 74 79 70 61 76 69 66", zh: "AVIF 现代图片", en: "AV1 Image File Format" },
  { id: "heic", category: "image", name: "HEIC / HEIF", mime: "image/heic", extensions: ["heic", "heif"], offset: 4, hex: "66 74 79 70 68 65 69 63", zh: "Apple HEIC 照片", en: "High Efficiency Image Container" },

  // Archives
  { id: "zip", category: "archive", name: "ZIP / Office / JAR / APK", mime: "application/zip", extensions: ["zip", "docx", "xlsx", "pptx", "jar", "apk", "epub", "odt"], offset: 0, hex: "50 4B 03 04", zh: "ZIP 归档 (含 DOCX/XLSX/JAR/APK)", en: "ZIP Archive (or DOCX/XLSX/JAR/APK)" },
  { id: "zip-empty", category: "archive", name: "ZIP (Empty)", mime: "application/zip", extensions: ["zip"], offset: 0, hex: "50 4B 05 06", zh: "空 ZIP 归档", en: "Empty ZIP Archive" },
  { id: "gzip", category: "archive", name: "GZIP", mime: "application/gzip", extensions: ["gz", "tgz"], offset: 0, hex: "1F 8B", zh: "GNU Zip 压缩流 (GZIP)", en: "GZIP Compressed Stream" },
  { id: "7z", category: "archive", name: "7-Zip", mime: "application/x-7z-compressed", extensions: ["7z"], offset: 0, hex: "37 7A BC AF 27 1C", zh: "7-Zip 压缩包", en: "7-Zip Archive" },
  { id: "rar5", category: "archive", name: "RAR5", mime: "application/vnd.rar", extensions: ["rar"], offset: 0, hex: "52 61 72 21 1A 07 01 00", zh: "RAR 5.0+ 压缩包", en: "RAR5 Archive" },
  { id: "rar4", category: "archive", name: "RAR4", mime: "application/vnd.rar", extensions: ["rar"], offset: 0, hex: "52 61 72 21 1A 07 00", zh: "RAR 4.x 压缩包", en: "RAR4 Archive" },
  { id: "bzip2", category: "archive", name: "BZIP2", mime: "application/x-bzip2", extensions: ["bz2"], offset: 0, hex: "42 5A 68", zh: "Bzip2 压缩文件", en: "Bzip2 Compressed File" },
  { id: "xz", category: "archive", name: "XZ", mime: "application/x-xz", extensions: ["xz"], offset: 0, hex: "FD 37 7A 58 5A 00", zh: "XZ / LZMA2 压缩文件", en: "XZ Compressed Archive" },
  { id: "zstd", category: "archive", name: "Zstandard (ZSTD)", mime: "application/zstd", extensions: ["zst", "zstd"], offset: 0, hex: "28 B5 2F FD", zh: "Zstandard 高速压缩帧", en: "Zstandard Compressed Frame" },
  { id: "tar", category: "archive", name: "TAR (ustar)", mime: "application/x-tar", extensions: ["tar"], offset: 257, hex: "75 73 74 61 72", zh: "POSIX TAR 归档包 (偏移 257)", en: "POSIX TAR Archive (offset 257)" },

  // Documents & DB
  { id: "pdf", category: "document", name: "PDF", mime: "application/pdf", extensions: ["pdf"], offset: 0, hex: "25 50 44 46 2D", zh: "Adobe PDF 文档", en: "PDF Document" },
  { id: "ole2", category: "document", name: "MS Office (OLE2)", mime: "application/msword", extensions: ["doc", "xls", "ppt", "msi", "msg"], offset: 0, hex: "D0 CF 11 E0 A1 B1 1A E1", zh: "旧版 Office 复合文档 (DOC/XLS/PPT)", en: "Legacy MS Office Compound File (OLE2)" },
  { id: "rtf", category: "document", name: "RTF", mime: "application/rtf", extensions: ["rtf"], offset: 0, hex: "7B 5C 72 74 66 31", zh: "富文本文档 (RTF)", en: "Rich Text Format" },
  { id: "sqlite", category: "document", name: "SQLite 3", mime: "application/vnd.sqlite3", extensions: ["sqlite", "sqlite3", "db"], offset: 0, hex: "53 51 4C 69 74 65 20 66 6F 72 6D 61 74 20 33 00", zh: "SQLite 3 数据库文件", en: "SQLite 3 Database" },
  { id: "parquet", category: "document", name: "Apache Parquet", mime: "application/vnd.apache.parquet", extensions: ["parquet"], offset: 0, hex: "50 41 52 31", zh: "Apache Parquet 列式数据文件", en: "Apache Parquet Columnar File" },
  { id: "utf8-bom", category: "document", name: "UTF-8 with BOM", mime: "text/plain", extensions: ["txt", "csv", "json"], offset: 0, hex: "EF BB BF", zh: "带 BOM 的 UTF-8 文本", en: "UTF-8 Text with BOM" },

  // Audio & Video
  { id: "mp4", category: "media", name: "MP4 / M4V / M4A", mime: "video/mp4", extensions: ["mp4", "m4v", "m4a", "mov"], offset: 4, hex: "66 74 79 70", zh: "ISO BMFF 媒体容器 (MP4/MOV/M4A)", en: "ISO Base Media Container (MP4/MOV/M4A)" },
  { id: "mp3-id3", category: "media", name: "MP3 (ID3v2)", mime: "audio/mpeg", extensions: ["mp3"], offset: 0, hex: "49 44 33", zh: "带 ID3v2 标签的 MP3 音频", en: "MP3 Audio with ID3v2 Tag" },
  { id: "mp3-sync", category: "media", name: "MP3 (MPEG Frame)", mime: "audio/mpeg", extensions: ["mp3"], offset: 0, hex: "FF FB", zh: "无 ID3 标签的 MP3 音频帧", en: "MPEG-1 Layer 3 Audio Frame" },
  { id: "wav", category: "media", name: "WAV", mime: "audio/wav", extensions: ["wav"], offset: 0, hex: "52 49 46 46 ?? ?? ?? ?? 57 41 56 45", zh: "RIFF WAVE 无损音频", en: "Waveform Audio (WAV)" },
  { id: "avi", category: "media", name: "AVI", mime: "video/x-msvideo", extensions: ["avi"], offset: 0, hex: "52 49 46 46 ?? ?? ?? ?? 41 56 49 20", zh: "RIFF AVI 视频", en: "Audio Video Interleave (AVI)" },
  { id: "flac", category: "media", name: "FLAC", mime: "audio/flac", extensions: ["flac"], offset: 0, hex: "66 4C 61 43", zh: "FLAC 无损音频", en: "Free Lossless Audio Codec" },
  { id: "ogg", category: "media", name: "OGG / Opus", mime: "audio/ogg", extensions: ["ogg", "oga", "ogv", "opus"], offset: 0, hex: "4F 67 67 53", zh: "Ogg 媒体容器 (Vorbis/Opus)", en: "Ogg Media Container" },
  { id: "mkv", category: "media", name: "MKV / WebM (EBML)", mime: "video/x-matroska", extensions: ["mkv", "webm", "mka"], offset: 0, hex: "1A 45 DF A3", zh: "Matroska / WebM 视频容器", en: "Matroska / WebM Container" },
  { id: "flv", category: "media", name: "FLV", mime: "video/x-flv", extensions: ["flv"], offset: 0, hex: "46 4C 56 01", zh: "Flash Video 流媒体", en: "Flash Video (FLV)" },
  { id: "midi", category: "media", name: "MIDI", mime: "audio/midi", extensions: ["mid", "midi"], offset: 0, hex: "4D 54 68 64", zh: "MIDI 乐器数字接口文件", en: "MIDI Audio File" },

  // Executables & Bytecode
  { id: "elf", category: "executable", name: "ELF Binary", mime: "application/x-elf", extensions: ["elf", "so", "o", "out"], offset: 0, hex: "7F 45 4C 46", zh: "Linux/Unix ELF 可执行文件或动态库", en: "Linux/Unix ELF Executable / Shared Object" },
  { id: "pe", category: "executable", name: "Windows PE (EXE/DLL)", mime: "application/vnd.microsoft.portable-executable", extensions: ["exe", "dll", "sys", "scr"], offset: 0, hex: "4D 5A", zh: "Windows MZ/PE 可执行程序或 DLL", en: "Windows PE Executable / DLL" },
  { id: "macho-64-le", category: "executable", name: "Mach-O 64-bit (macOS)", mime: "application/x-mach-binary", extensions: ["dylib", "o", "bin"], offset: 0, hex: "CF FA ED FE", zh: "macOS / iOS 64位 Mach-O 二进制", en: "macOS 64-bit Mach-O Binary (LE)" },
  { id: "macho-fat", category: "executable", name: "Mach-O Universal / Java Class", mime: "application/octet-stream", extensions: ["class", "dylib"], offset: 0, hex: "CA FE BA BE", zh: "Java 字节码 (.class) 或 macOS 通用二进制", en: "Java Class Bytecode or macOS Fat Binary" },
  { id: "wasm", category: "executable", name: "WebAssembly (WASM)", mime: "application/wasm", extensions: ["wasm"], offset: 0, hex: "00 61 73 6D", zh: "WebAssembly 二进制模块", en: "WebAssembly Binary Module" },
  { id: "dex", category: "executable", name: "Android DEX", mime: "application/vnd.android.dex", extensions: ["dex"], offset: 0, hex: "64 65 78 0A 30 33", zh: "Android Dalvik 可执行文件 (DEX)", en: "Android Dalvik Executable (DEX)" },
  { id: "pyc", category: "executable", name: "Java / ZIP / AAR", mime: "application/x-bencoded", extensions: ["torrent"], offset: 0, hex: "64 38 3A 61 6E 6E 6F 75 6E 63 65", zh: "BitTorrent 种子文件 (d8:announce)", en: "BitTorrent Metadata File (.torrent)" },

  // Fonts
  { id: "woff", category: "font", name: "WOFF", mime: "font/woff", extensions: ["woff"], offset: 0, hex: "77 4F 46 46", zh: "Web 开放字体格式 (WOFF)", en: "Web Open Font Format (WOFF)" },
  { id: "woff2", category: "font", name: "WOFF2", mime: "font/woff2", extensions: ["woff2"], offset: 0, hex: "77 4F 46 32", zh: "Web 开放字体格式 2.0 (WOFF2)", en: "Web Open Font Format 2 (WOFF2)" },
  { id: "otf", category: "font", name: "OpenType (OTF)", mime: "font/otf", extensions: ["otf"], offset: 0, hex: "4F 54 54 4F", zh: "OpenType 矢量字体 (OTF)", en: "OpenType Font (OTF)" },
  { id: "ttf", category: "font", name: "TrueType (TTF)", mime: "font/ttf", extensions: ["ttf"], offset: 0, hex: "00 01 00 00 00", zh: "TrueType 矢量字体 (TTF)", en: "TrueType Font (TTF)" },
];

function matchPattern(bytes, offset, hexPattern) {
  const tokens = hexPattern.trim().split(/\s+/);
  if (bytes.length < offset + tokens.length) return false;
  for (let i = 0; i < tokens.length; i += 1) {
    if (tokens[i] === "??") continue;
    const expected = parseInt(tokens[i], 16);
    if (bytes[offset + i] !== expected) return false;
  }
  return true;
}

export function parseHexInput(hexStr) {
  const clean = String(hexStr ?? "")
    .replace(/0x/gi, "")
    .replace(/[^0-9a-fA-F]/g, "");
  if (!clean || clean.length % 2 !== 0) {
    throw new Error("INVALID_HEX");
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function formatHexDump(bytes, maxBytes = 64) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const limit = Math.min(data.length, maxBytes);
  const rows = [];
  for (let offset = 0; offset < limit; offset += 16) {
    const slice = data.subarray(offset, Math.min(offset + 16, limit));
    const hexPart = Array.from(slice, (b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    const asciiPart = Array.from(slice, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
    rows.push({
      offset: offset.toString(16).toUpperCase().padStart(4, "0"),
      hex: hexPart.padEnd(47, " "),
      ascii: asciiPart,
    });
  }
  return rows;
}

function extractExtension(filename) {
  const name = String(filename ?? "").trim();
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) return "";
  return name.slice(dot + 1).toLowerCase();
}

export function detectFileSignature(inputBytes, filename = "") {
  const bytes = inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes);
  const matches = [];

  // Prefer more specific patterns first (longer non-wildcard byte count)
  const ordered = [...MAGIC_SIGNATURES].sort((a, b) => {
    const lenA = a.hex.split(/\s+/).filter((t) => t !== "??").length;
    const lenB = b.hex.split(/\s+/).filter((t) => t !== "??").length;
    return lenB - lenA;
  });

  for (const sig of ordered) {
    if (matchPattern(bytes, sig.offset, sig.hex)) {
      matches.push(sig);
    }
  }

  // Fallback text detection for XML / SVG / JSON / PEM / Shebang
  let textFallback = null;
  if (matches.length === 0 && bytes.length > 0) {
    const sample = bytes.subarray(0, Math.min(256, bytes.length));
    const printable = sample.every((b) => b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126) || b >= 128);
    if (printable) {
      const head = new TextDecoder("utf-8", { fatal: false }).decode(sample).trimStart();
      if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) {
        textFallback = { id: "svg", name: "SVG Vector", mime: "image/svg+xml", extensions: ["svg"], zh: "SVG 矢量图 (纯文本 XML)", en: "SVG Vector Graphic (Text XML)" };
      } else if (head.startsWith("<?xml")) {
        textFallback = { id: "xml", name: "XML", mime: "application/xml", extensions: ["xml", "plist", "xsd"], zh: "XML 结构化文档", en: "XML Document" };
      } else if (head.startsWith("-----BEGIN ")) {
        textFallback = { id: "pem", name: "PEM Certificate / Key", mime: "application/x-pem-file", extensions: ["pem", "crt", "cer", "key"], zh: "PEM 编码证书或密钥", en: "PEM Certificate or Key" };
      } else if (head.startsWith("#!")) {
        textFallback = { id: "script", name: "Shell / Script", mime: "text/x-shellscript", extensions: ["sh", "py", "rb", "pl", "js"], zh: "带 Shebang 的可执行脚本", en: "Executable Script (Shebang)" };
      } else if (head.startsWith("{") || head.startsWith("[")) {
        textFallback = { id: "json", name: "JSON / Text", mime: "application/json", extensions: ["json", "txt"], zh: "疑似 JSON 或纯文本文件", en: "Likely JSON or Plain Text" };
      } else {
        textFallback = { id: "text", name: "Plain Text (UTF-8)", mime: "text/plain", extensions: ["txt", "md", "csv", "log", "js", "css", "html"], zh: "纯文本文件 (无二进制魔数)", en: "Plain Text (No binary magic bytes)" };
      }
    }
  }

  const primary = matches[0] || textFallback || null;
  const ext = extractExtension(filename);
  const extensionMismatch = Boolean(
    ext && primary && primary.extensions.length > 0 && !primary.extensions.includes(ext) && primary.id !== "text",
  );

  return {
    matched: Boolean(primary),
    primary,
    allMatches: matches,
    filename,
    extension: ext,
    extensionMismatch,
    byteLength: bytes.length,
    hexDump: formatHexDump(bytes, 64),
  };
}

export function filterMagicBytes({ query = "", category = "all" } = {}) {
  const terms = String(query ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return MAGIC_SIGNATURES.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (terms.length === 0) return true;
    const hay = `${item.name} ${item.mime} ${item.extensions.join(" ")} ${item.hex} ${item.zh} ${item.en}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}
