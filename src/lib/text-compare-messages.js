export function comparisonStatus({
  left,
  right,
  result,
  valid,
  busy,
  cancelled,
  ignoreMinor,
  language,
}) {
  const t = (zh, en) => (language === "en" ? en : zh);
  if (busy) return t("正在对比…", "Comparing…");
  if (cancelled) return t("对比已取消", "Comparison cancelled");
  if (!left.text && !right.text) return t("等待输入", "Waiting for input");
  if (!valid) return t("等待对比", "Waiting to compare");
  const count =
    result.counts.important + (ignoreMinor ? 0 : result.counts.minor);
  if (count)
    return t(
      `发现 ${result.sections.length} 个差异块`,
      `${result.sections.length} difference ${result.sections.length === 1 ? "block" : "blocks"} found`,
    );
  // The editor normalizes newlines; check the retained endings before claiming exact text equality.
  if (
    left.text === right.text &&
    JSON.stringify(left.endings) === JSON.stringify(right.endings)
  )
    return t("两侧文本完全一致", "Both texts are identical");
  if (ignoreMinor && result.counts.minor)
    return t(
      "按当前规则无差异 · 已忽略次要差异",
      "No differences under current rules · Minor differences ignored",
    );
  return t("按当前规则无差异", "No differences under current rules");
}

export function comparisonError(error, language = "zh", context) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const message = error?.message || String(error);
  let match;
  if ((match = message.match(/^Unsupported encoding: (.+)$/)))
    return t(
      `不支持编码 ${match[1]}。请选择列表中的编码后重试。`,
      `Encoding ${match[1]} is unsupported. Choose an encoding from the list.`,
    );
  if ((match = message.match(/^Invalid (.+?) input\./)))
    return t(
      `无法按 ${match[1].toUpperCase()} 读取文件。请选择文件实际使用的编码后重新读取。`,
      `Could not read this file as ${match[1].toUpperCase()}. Select its actual encoding and read it again.`,
    );
  if (
    (match = message.match(/^Some characters cannot be represented in (.+?)\./))
  )
    return t(
      `部分字符无法使用 ${match[1].toUpperCase()} 保存。请选择 UTF-8 后重试。`,
      `Some characters cannot be saved as ${match[1].toUpperCase()}. Choose UTF-8 and try again.`,
    );
  if ((match = message.match(/^The file BOM identifies (.+?);/)))
    return t(
      `文件标记的编码为 ${match[1].toUpperCase()}。请选择此编码后重新打开。`,
      `The file identifies its encoding as ${match[1].toUpperCase()}. Select this encoding and open it again.`,
    );
  if (/binary (files|data|format)/i.test(message))
    return t(
      "此文件不能作为文本读取。请打开文本、源码、PDF、DOCX 或 ZIP 内的文本文件。",
      "This file cannot be read as text. Open a text/source file, PDF, DOCX, or a text entry in ZIP.",
    );
  if (/PDF has no extractable text/i.test(message))
    return t(
      "此 PDF 没有可提取的文字。请先将扫描图片识别为文字，再导入对比。",
      "This PDF has no extractable text. Convert scanned images to text before comparing.",
    );
  if (
    /password|encrypted/i.test(message) ||
    error?.name === "PasswordException"
  )
    return t(
      "无法读取加密文件。请先解除文件加密后重新打开。",
      "Could not read the encrypted file. Remove its encryption and open it again.",
    );
  if (/ZIP entry does not exist/i.test(message))
    return t(
      "压缩包中找不到所选文件，请重新选择。",
      "The selected file was not found in the archive. Select another entry.",
    );
  if (error?.name === "QuotaExceededError")
    return t(
      "浏览器存储空间不足，请导出比较记录文件保存。",
      "Browser storage is full. Export a comparison record file to keep your work.",
    );
  if (/session/i.test(message))
    return t(
      "比较记录格式不正确或版本不受支持。请导入本工具导出的完整记录文件。",
      "This comparison record is invalid or unsupported. Import a complete record exported by this tool.",
    );
  if (error?.name === "NotAllowedError" || error?.name === "SecurityError")
    return context === "clipboard"
      ? t(
          "无法访问剪贴板。请使用 Ctrl/⌘ + V 手动粘贴到输入区。",
          "Could not access the clipboard. Paste into the editor using Ctrl/⌘ + V.",
        )
      : t(
          "未获得操作权限，请允许访问后重试。",
          "Access was not granted. Allow access and try again.",
        );
  if (error?.name === "NotFoundError")
    return t(
      "找不到文件，文件可能已移动或删除。请重新打开文件。",
      "The file may have moved or been deleted. Open it again.",
    );
  if (/BOM can only be used/i.test(message))
    return t(
      "当前编码不支持 BOM。请取消 BOM，或选择 UTF-8／UTF-16。",
      "This encoding does not support BOM. Turn BOM off or choose UTF-8/UTF-16.",
    );
  if (/Alignment points must/i.test(message))
    return t(
      "手动对齐位置无效。请清除手动对齐后，按行顺序重新选择。",
      "Manual alignment points are invalid. Clear them and select matching lines in order.",
    );
  if (/regular expression|unterminated|invalid flags/i.test(message))
    return t(
      "正则表达式无效，请检查表达式和标记后重试。",
      "The regular expression is invalid. Check its pattern and flags.",
    );
  if (context === "worker")
    return t(
      "无法完成对比，请点击“重新对比”重试。",
      "Could not complete the comparison. Choose Recompare to retry.",
    );
  if (
    /Failed to fetch dynamically imported module|Loading chunk|network|fetch/i.test(
      message,
    )
  )
    return t(
      "所需组件未能加载，请检查网络后重试。",
      "A required component could not load. Check your connection and try again.",
    );
  if (language !== "en" && /[\u4e00-\u9fff]/.test(message)) return message;
  return t(
    `操作未完成，请重试。详细信息：${message}`,
    `Could not complete the operation. Try again. Details: ${message}`,
  );
}

export function comparisonWarning(message, language = "zh") {
  const t = (zh, en) => (language === "en" ? en : zh);
  if (message.includes("edit-path budget"))
    return t(
      "内容较复杂，本次采用了简化对齐，部分差异块的划分可能与完整计算不同。",
      "This complex input used simplified alignment. Some difference blocks may be grouped differently from a full calculation.",
    );
  if (message.includes("Similarity lookahead"))
    return t(
      "较大的修改区域采用了有限范围的相似行匹配，部分行的对齐可能不同。",
      "Large changed regions used a limited similarity search. Some line alignment may differ.",
    );
  return message;
}
