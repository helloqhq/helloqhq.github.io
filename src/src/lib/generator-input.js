export const GENERATOR_INPUT_LIMIT = 200000;

export function checkGeneratorInput(input) {
  if (!input.trim()) throw new Error("EMPTY_INPUT");
  if (input.length > GENERATOR_INPUT_LIMIT) throw new Error("INPUT_TOO_LARGE");
}

export function parseGeneratorJson(input) {
  checkGeneratorInput(input);
  let value;
  try {
    value = JSON.parse(input);
  } catch {
    throw new Error("INVALID_JSON");
  }
  const pending = [[value, 0]];
  let count = 0;
  while (pending.length) {
    const [item, depth] = pending.pop();
    if (++count > 20000 || depth > 40) throw new Error("JSON_COMPLEX");
    if (typeof item === "number" && (!Number.isFinite(item) || (Number.isInteger(item) && !Number.isSafeInteger(item)))) {
      throw new Error("UNSAFE_NUMBER");
    }
    if (item && typeof item === "object") {
      for (const child of Object.values(item)) pending.push([child, depth + 1]);
    }
  }
  return value;
}

export function checkGeneratorOutput(output) {
  if (output.length > 2000000) throw new Error("OUTPUT_TOO_LARGE");
  return output;
}

export function generatorError(code, language = "zh") {
  const messages = {
    EMPTY_INPUT: ["请先输入内容。", "Enter some content first."],
    INPUT_TOO_LARGE: ["最多支持 200,000 个字符，请拆分后处理。", "Use at most 200,000 characters per conversion."],
    OUTPUT_TOO_LARGE: ["结果超过 2,000,000 字符，请减少输入。", "Output exceeds 2,000,000 characters. Reduce the input."],
    INVALID_JSON: ["JSON 格式有误，请检查引号、逗号和括号。", "Invalid JSON. Check quotes, commas and brackets."],
    JSON_COMPLEX: ["最多支持 40 层嵌套和 20,000 个数据节点。", "Limit: 40 nesting levels and 20,000 data nodes."],
    UNSAFE_NUMBER: ["存在无法安全表示的数字；大整数请用带引号的字符串表示。", "A number cannot be represented safely. Encode large integers as quoted strings."],
    SQL_ROWS: ["请输入非空 JSON 对象或对象数组，最多 1,000 行。", "Enter a nonempty JSON object or an array of objects, up to 1,000 rows."],
    SQL_COLUMNS: ["字段不能为空，最多支持 200 列，字段名不能仅大小写不同。", "Use 1–200 columns with names that do not differ only by case."],
    SQL_IDENTIFIER: ["表名和字段名不能为空或含控制字符；MySQL 最多 64 字符，PostgreSQL 最多 63 UTF-8 字节。", "Table and column names must be nonempty and contain no control characters. MySQL: 64 characters; PostgreSQL: 63 UTF-8 bytes."],
    SQL_NUL: ["SQL 文本不能包含空字符（U+0000）。", "SQL text cannot contain a null character (U+0000)."],
    CURL_COMMAND: ["请输入一条以 curl 开头的命令。", "Enter a single command starting with curl."],
    CURL_QUOTES: ["命令引号或转义不完整，请使用 Bash/POSIX 格式。", "Unclosed quote or escape. Use Bash/POSIX quoting."],
    CURL_SHELL: ["不支持变量展开、命令替换、管道或重定向；请粘贴一条静态 cURL 命令。", "Variables, command substitution, pipes and redirection are not supported. Paste a single static cURL command."],
    CURL_OPTION: ["包含不支持的 cURL 参数。支持 -X、-H、-d、--data-raw、--data-binary、--data-urlencode、--json、-G、-I、-L、-b 和 -u；不支持文件、代理或表单上传。", "Unsupported cURL option. Supported: -X, -H, -d, --data-raw, --data-binary, --data-urlencode, --json, -G, -I, -L, -b and -u. Files, proxies and multipart uploads are not supported."],
    CURL_VALUE: ["cURL 参数缺少值或请求方法无效。", "A cURL option is missing a value or the method is invalid."],
    CURL_URL: ["只支持单个 HTTP/HTTPS URL，不支持 URL 中的账号密码或花括号通配。", "Use a single HTTP/HTTPS URL without embedded credentials or brace expansion."],
    CURL_FILE: ["不能读取 cURL 中的本地文件。请改用直接提供的文本内容。", "Local file references are not supported. Supply inline text instead."],
    CURL_HEADER: ["请求头格式不正确或有重复名称；空值/移除默认请求头的语法暂不支持。", "Invalid or duplicate header. Empty headers and default-header removal syntax are not supported."],
    CURL_BODY: ["所选请求方式与请求体不兼容，或混用了 --json 与其他数据参数。", "The request method and body conflict, or --json was mixed with other data options."],
    WORKER_ERROR: ["处理模块启动失败，请刷新后重试。", "Could not start the processing module. Refresh and try again."],
    TIMEOUT: ["处理超时，请减少输入后重试。", "Processing timed out. Try a smaller input."],
  };
  return messages[code]?.[language === "en" ? 1 : 0] || (language === "en" ? "Conversion failed. Check the input." : "转换失败，请检查输入。");
}
