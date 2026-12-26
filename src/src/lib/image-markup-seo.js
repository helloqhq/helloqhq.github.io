// Bilingual SEO metadata for Image Handwrite & Markup tool.
// Keeps faqSchema: false per repository SEO rules.

export const IMAGE_MARKUP_SEO = {
  "image-markup": {
    zh: {
      metaTitle: "图片手写批改在线工具 - 作业试卷红笔批注、打勾打叉印章与矢量手绘标注",
      metaDescription:
        "纯前端在线图片手写批改工具，支持鼠标、触控屏与 Apple Pencil 压感流畅书写，内置红笔、荧光笔、对勾/错叉/半对/分数印章、箭头圈画、文字批注与无损橡皮擦，支持多图队列批改、剪贴板粘贴、原图对比与高清导出，全程本地处理不上传。",
      intro: [
        "无需安装软件、无需上传隐私照片，直接在浏览器里对作业照片、试卷扫描件、设计截图或文档图片进行流畅手写批改。工具采用非破坏性矢量分层架构，橡皮擦仅擦除批改笔迹而完全不损原图，放大局部批改依然清晰锐利。",
        "内置平滑手写红笔（支持触控笔压感笔锋）、不遮字的正片叠底荧光笔、高频批改印章（✓ 对勾、✗ 错叉、✓/ 半对、★ 星星、? 疑问与自定义分数/评语章）、箭头/方框/椭圆圈画与文字批注，支持一键旋转竖拍/横拍作业、多图连续批改以及原图分辨率高清导出或一键复制到剪贴板。",
      ],
      useCases: [
        "老师与家长在线批改学生数学、语文、英语作业与试卷照片，快速打勾、打叉、圈出错题、手写解题步骤并盖分数章。",
        "产品经理、设计师与开发者对界面截图或原型图进行红笔圈注、箭头指向与文字说明，复制后直接发往微信、飞书或钉钉。",
        "在 iPad、触控笔记本或数位板上使用手写笔审阅合同图片、图纸草稿，支持缩放平移与多页打包导出 ZIP。",
      ],
      steps: [
        "点击上传、拖拽图片、按 Ctrl/Cmd+V 直接粘贴截图，或先在内置示例作业图上试用。",
        "选择手写红笔、荧光笔、批改印章（✓/✗/分数）、箭头圈画或文字工具进行批改；照片方向不正时可一键旋转 90°。",
        "随时使用撤回/重做、选择移动、按住查看原图核对效果，最后点击复制图片、导出高清 PNG/JPEG 或多图打包 ZIP。",
      ],
      processingNote:
        "所有图片解码、矢量批注绘制与高清合成导出均在浏览器本地内存完成，绝不上传任何作业、试卷或隐私图片。",
      limits: [
        "单张图片建议不超过 25 MiB；超宽/超高图片导出时会自动按 4096 px 上限等比约束以防止浏览器画布内存溢出。",
        "直接复制图片到剪贴板依赖现代浏览器的 Clipboard Image API；若浏览器受限，可使用“导出图片”按钮保存到本地。",
      ],
      faq: [
        {
          q: "橡皮擦会把原来的作业图片一起擦白吗？",
          a: "不会。批改内容与原始底图完全分层存储，使用橡皮擦滑动时只会精准擦除经过的手写笔迹、印章、图形或文字批注，原始图片丝毫不受影响。",
        },
        {
          q: "手机拍的作业照片是横着的，批改一半才发现能旋转吗？",
          a: "可以。点击工具栏中的左转/右转 90° 按钮，底图和已经画上去的所有批注会同步精确旋转到正确方向，无需重画。",
        },
        {
          q: "支持 iPad Apple Pencil 或多张作业连续批改吗？",
          a: "支持。画布基于 Pointer Events 与压感笔锋渲染，禁用书写区域误滚动，适配触控笔和手指操作；同时支持一次导入多张图片，逐页批改后可一键打包导出 ZIP。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["drawing-board", "image-watermark", "signature-extractor"],
    },
    en: {
      metaTitle: "Online Image Handwrite & Grading Markup Tool - Red Pen, Stamps & Annotations",
      metaDescription:
        "Grade homework photos, annotate screenshots, and mark up images locally in your browser with pressure-sensitive pen, highlighter, check/cross/score stamps, shapes, text notes, non-destructive eraser, multi-page queue, and full-res export.",
      intro: [
        "Mark up homework photos, exam scans, UI screenshots, and document images right in your browser without uploading private files. Every stroke, stamp, shape, and note is stored as non-destructive vectors on top of the original image—so erasing never damages the photo and zooming stays razor-sharp.",
        "Includes a smooth pressure-sensitive red pen, multiply highlighter, one-click grading stamps (✓, ✗, ✓/, ★, ?, and custom score/comment badges), arrows, rectangles, circles, text notes, 90° synchronized rotation, multi-image grading queue, clipboard paste/copy, and full-resolution PNG/JPEG/WebP or batch ZIP export.",
      ],
      useCases: [
        "Teachers and parents grading student worksheets and homework photos with red pen handwriting, check/cross stamps, and score badges.",
        "Designers, PMs, and engineers circling UI issues, drawing arrows, and adding callout notes on pasted screenshots.",
        "Reviewing photo scans or sketches with Apple Pencil, stylus, or mouse and exporting a ZIP archive for multi-page packets.",
      ],
      steps: [
        "Upload, drag & drop, paste an image from clipboard (Ctrl/Cmd+V), or try the built-in demo worksheet.",
        "Pick Pen, Highlighter, Grading Stamp, Arrow/Shape, or Text tool to annotate; rotate 90° anytime if the photo is sideways.",
        "Use Undo/Redo, Select to move notes, or Hold-to-Compare Original, then copy to clipboard or export high-res PNG/JPEG/ZIP.",
      ],
      processingNote:
        "All image decoding, vector annotation rendering, and high-resolution export run strictly locally in your browser.",
      limits: [
        "Recommended max file size is 25 MiB per image; very large exports are capped at 4096 px on the longest side to protect browser canvas memory.",
        "Copy-to-clipboard uses the browser Clipboard Image API; if restricted by browser permissions, use Export Image instead.",
      ],
      faq: [
        {
          q: "Does the eraser remove part of the underlying photo?",
          a: "No. Annotations live on a separate vector layer above the image, so erasing removes only strokes, stamps, shapes, or notes without altering the original photo.",
        },
        {
          q: "Can I rotate a sideways photo after I already started marking it up?",
          a: "Yes. Clicking Rotate 90° rotates both the base photo and all existing annotations in sync so every mark stays aligned.",
        },
        {
          q: "Does it support stylus/Apple Pencil and multi-page homework?",
          a: "Yes. Pointer Events with pressure-sensitive stroke width and touch-action isolation provide smooth stylus writing, and you can queue multiple pages and export all of them as a ZIP.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["drawing-board", "image-watermark", "signature-extractor"],
    },
  },
};
