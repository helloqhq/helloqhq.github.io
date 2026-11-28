import { optimize } from "svgo/browser";
import postcss from "postcss";

export const SVG_LIMIT = 200000;
function checkCssValue(value) {
  const withoutLocalUrls = value.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\(\s*(['"]?)#[\w:.-]+\1\s*\)/gi, "");
  if (/\\|@|url\s*\(|(?:image|image-set|cross-fade)\s*\(/i.test(withoutLocalUrls)) throw new Error("SVG_EXTERNAL");
}

function checkStyles(css) {
  const sheet = postcss.parse(css);
  sheet.walkAtRules(() => { throw new Error("SVG_EXTERNAL"); });
  sheet.walkDecls((declaration) => {
    if (/\\|animation|transition|behavior|binding/i.test(declaration.prop)) throw new Error("SVG_ACTIVE");
    checkCssValue(declaration.value);
  });
}

const staticSvgOnly = {
  name: "staticSvgOnly",
  fn: () => {
    let count = 0;
    return {
      root: { enter(root) {
        const elements = root.children.filter((node) => node.type === "element");
        if (elements.length !== 1 || elements[0].name !== "svg" || elements[0].attributes.xmlns !== "http://www.w3.org/2000/svg") throw new Error("SVG_ROOT");
      } },
      instruction: { enter(node) { if (node.name !== "xml") throw new Error("SVG_ACTIVE"); } },
      element: { enter(node) {
        if (++count > 10000) throw new Error("SVG_COMPLEX");
        const name = node.name.split(":").at(-1).toLowerCase();
        if (/^(script|foreignobject|iframe|object|embed|audio|video|handler|set|discard)$/.test(name) || name.startsWith("animate")) throw new Error("SVG_ACTIVE");
        for (const [attribute, value] of Object.entries(node.attributes)) {
          const key = attribute.toLowerCase();
          const localName = key.split(":").at(-1);
          if (localName.startsWith("on")) throw new Error("SVG_ACTIVE");
          if (["href", "src", "base"].includes(localName) && !/^#[\w:.-]+$/.test(value)) throw new Error("SVG_EXTERNAL");
          if (key === "style") checkStyles(`svg { ${value} }`);
          else if (!key.startsWith("xmlns")) checkCssValue(value);
        }
        if (name === "style") checkStyles(node.children.filter((child) => child.type === "text" || child.type === "cdata").map((child) => child.value).join(""));
      } },
    };
  },
};

export function optimizeSvg(input, precision = 4) {
  if (!input.trim()) throw new Error("EMPTY_INPUT");
  if (input.length > SVG_LIMIT) throw new Error("SVG_LIMIT");
  if (!Number.isInteger(precision) || precision < 2 || precision > 6) throw new Error("SVG_PRECISION");
  if (/<!DOCTYPE|<!ENTITY/i.test(input)) throw new Error("SVG_DOCTYPE");
  const result = optimize(input, {
    multipass: false,
    floatPrecision: precision,
    plugins: [staticSvgOnly, "removeComments", "removeMetadata", "removeEditorsNSData", "cleanupAttrs", "convertColors", "cleanupNumericValues", "convertPathData", "sortAttrs"],
    js2svg: { pretty: false },
  });
  const encoder = new TextEncoder();
  const before = encoder.encode(input).length;
  const after = encoder.encode(result.data).length;
  return { output: result.data, before, after, saved: before - after };
}

export function svgError(error, language) {
  const code = error?.message || error;
  const messages = {
    SVG_ROOT: ["请输入带 SVG 命名空间的完整 <svg> 文档。", "Enter a complete <svg> document with the SVG namespace."],
    SVG_LIMIT: ["SVG 最多 200,000 字符，请减小文件。", "SVG input is limited to 200,000 characters."],
    SVG_COMPLEX: ["SVG 节点过多，最多 10,000 个元素。", "SVG is too complex: up to 10,000 elements."],
    SVG_PRECISION: ["精度必须为 2–6 位小数。", "Precision must be 2–6 decimal places."],
    SVG_ACTIVE: ["仅支持静态 SVG，请移除脚本、事件、动画、foreignObject 或样式处理指令。", "Only static SVG is supported. Remove scripts, events, animation, foreignObject or stylesheet instructions."],
    SVG_EXTERNAL: ["不支持外部或嵌入资源、CSS @规则及转义写法；引用仅支持本文件内的 #id。", "External or embedded resources, CSS at-rules and escape sequences are not supported. Only local #id references are allowed."],
    SVG_DOCTYPE: ["请移除 SVG 中的 DOCTYPE 和 ENTITY 声明后重试。", "Remove DOCTYPE and ENTITY declarations before continuing."],
  };
  if (messages[code]) return messages[code][language === "en" ? 1 : 0];
  if (["EMPTY_INPUT", "TIMEOUT", "WORKER_ERROR"].includes(code)) return code;
  return language === "en" ? "Invalid SVG or CSS syntax. Check closing tags, attributes and styles." : "SVG 或 CSS 语法有误，请检查闭合标签、属性与样式。";
}
