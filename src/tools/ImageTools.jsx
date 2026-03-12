import { useEffect, useRef, useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { downloadDataUrl, readFileAsDataUrl } from "../lib/tool-utils";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function createCanvasResult(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  draw(ctx, canvas);
  return canvas.toDataURL("image/png");
}

export function ImageTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [imageData, setImageData] = useState("");
  const [resultData, setResultData] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 200, height: 200 });
  const [size, setSize] = useState({ width: 600, height: 400 });
  const [rotate, setRotate] = useState(90);
  const [flip, setFlip] = useState("horizontal");
  const [text, setText] = useState("在线工具箱");
  const [colors, setColors] = useState({ bg: "#2563EB", fg: "#FFFFFF" });
  const [samples, setSamples] = useState([]);
  const [picked, setPicked] = useState("#2563EB");
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [brush, setBrush] = useState("#0f172a");

  useEffect(() => {
    if (tool.id !== "drawing-board" || !canvasRef.current) {
      return undefined;
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    return undefined;
  }, [tool.id]);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const url = await readFileAsDataUrl(file);
    setImageData(url);
    setResultData("");
    setSamples([]);
    toast(t("图片已加载", "Image loaded"), "success");
  }

  async function runImageAction() {
    try {
      if (!imageData && tool.id !== "placeholder-image" && tool.id !== "text-to-image" && tool.id !== "drawing-board") {
        throw new Error(t("请先上传图片", "Upload an image first"));
      }

      if (tool.id === "image-crop") {
        const image = await loadImage(imageData);
        setResultData(
          await createCanvasResult(crop.width, crop.height, (ctx) => {
            ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
          }),
        );
      }

      if (tool.id === "image-resize") {
        const image = await loadImage(imageData);
        setResultData(
          await createCanvasResult(size.width, size.height, (ctx) => {
            ctx.drawImage(image, 0, 0, size.width, size.height);
          }),
        );
      }

      if (tool.id === "image-rotate") {
        const image = await loadImage(imageData);
        const radians = (rotate * Math.PI) / 180;
        const sin = Math.abs(Math.sin(radians));
        const cos = Math.abs(Math.cos(radians));
        const width = Math.round(image.width * cos + image.height * sin);
        const height = Math.round(image.width * sin + image.height * cos);
        setResultData(
          await createCanvasResult(width, height, (ctx, canvas) => {
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate(radians);
            ctx.drawImage(image, -image.width / 2, -image.height / 2);
          }),
        );
      }

      if (tool.id === "image-flip") {
        const image = await loadImage(imageData);
        setResultData(
          await createCanvasResult(image.width, image.height, (ctx) => {
            if (flip === "horizontal") {
              ctx.translate(image.width, 0);
              ctx.scale(-1, 1);
            } else {
              ctx.translate(0, image.height);
              ctx.scale(1, -1);
            }
            ctx.drawImage(image, 0, 0);
          }),
        );
      }

      if (tool.id === "text-to-image") {
        setResultData(
          await createCanvasResult(size.width, size.height, (ctx, canvas) => {
            ctx.fillStyle = colors.bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = colors.fg;
            ctx.font = `700 ${Math.max(24, canvas.width / 12)}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            wrapCanvasText(ctx, text, canvas.width / 2, canvas.height / 2, canvas.width * 0.78, canvas.width / 10);
          }),
        );
      }

      if (tool.id === "placeholder-image") {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}"><rect width="100%" height="100%" fill="${colors.bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${colors.fg}" font-family="Arial, sans-serif" font-size="${Math.max(24, size.width / 10)}">${text || `${size.width}×${size.height}`}</text></svg>`;
        setResultData(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
      }

      if (tool.id === "nine-grid") {
        const image = await loadImage(imageData);
        const width = Math.floor(image.width / 3);
        const height = Math.floor(image.height / 3);
        const next = [];
        for (let row = 0; row < 3; row += 1) {
          for (let col = 0; col < 3; col += 1) {
            next.push(
              await createCanvasResult(width, height, (ctx) => {
                ctx.drawImage(
                  image,
                  col * width,
                  row * height,
                  width,
                  height,
                  0,
                  0,
                  width,
                  height,
                );
              }),
            );
          }
        }
        setSamples(next);
      }

      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function handleCanvasPick(event) {
    if (tool.id !== "color-picker" || !canvasRef.current || !imageData) {
      return;
    }
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (canvas.width / rect.width));
    const y = Math.floor((event.clientY - rect.top) * (canvas.height / rect.height));
    const ctx = canvas.getContext("2d");
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const color = `#${[pixel[0], pixel[1], pixel[2]].map((value) => value.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
    setPicked(color);
  }

  useEffect(() => {
    if ((tool.id !== "color-picker" && tool.id !== "drawing-board") || !canvasRef.current) {
      return undefined;
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (tool.id === "color-picker" && imageData) {
      loadImage(imageData).then((image) => {
        canvas.width = image.width;
        canvas.height = image.height;
        ctx.drawImage(image, 0, 0);
      });
    }
    return undefined;
  }, [imageData, tool.id]);

  function pointer(event) {
    if (tool.id !== "drawing-board" || !canvasRef.current) {
      return;
    }
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function startDraw(event) {
    if (tool.id !== "drawing-board") {
      return;
    }
    const ctx = canvasRef.current.getContext("2d");
    const point = pointer(event);
    ctx.strokeStyle = brush;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    setDrawing(true);
  }

  function moveDraw(event) {
    if (!drawing || tool.id !== "drawing-board") {
      return;
    }
    const ctx = canvasRef.current.getContext("2d");
    const point = pointer(event);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }

  function stopDraw() {
    setDrawing(false);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function clearGenerated() {
    setResultData("");
    setSamples([]);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {t(
            "所有图片操作都在浏览器本地完成，适合快速裁切、改尺寸、出图和取色。",
            "All image operations stay in the browser, making them suitable for quick crops, resizing, exports and color picking.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {tool.id !== "placeholder-image" && tool.id !== "text-to-image" && tool.id !== "drawing-board" ? (
          <Field label={t("上传图片", "Upload image")}>
            <Input type="file" accept="image/*" onChange={handleFile} />
          </Field>
        ) : null}

        {(tool.id === "image-crop") && (
          <div className="quad-grid">
            {["x", "y", "width", "height"].map((key) => (
              <Field key={key} label={key}>
                <Input
                  type="number"
                  value={crop[key]}
                  onChange={(event) => setCrop((current) => ({ ...current, [key]: Number(event.target.value) }))}
                />
              </Field>
            ))}
          </div>
        )}

        {(tool.id === "image-resize" || tool.id === "text-to-image" || tool.id === "placeholder-image") && (
          <div className="two-column">
            <Field label={t("宽度", "Width")}>
              <Input
                type="number"
                value={size.width}
                onChange={(event) => setSize((current) => ({ ...current, width: Number(event.target.value) }))}
              />
            </Field>
            <Field label={t("高度", "Height")}>
              <Input
                type="number"
                value={size.height}
                onChange={(event) => setSize((current) => ({ ...current, height: Number(event.target.value) }))}
              />
            </Field>
          </div>
        )}

        {tool.id === "image-rotate" ? (
          <Field label={t("旋转角度", "Rotate angle")}>
            <Input type="number" value={rotate} onChange={(event) => setRotate(Number(event.target.value))} />
          </Field>
        ) : null}

        {tool.id === "image-flip" ? (
          <Field label={t("翻转方向", "Flip direction")}>
            <Select value={flip} onChange={(event) => setFlip(event.target.value)}>
              <option value="horizontal">{t("水平翻转", "Horizontal")}</option>
              <option value="vertical">{t("垂直翻转", "Vertical")}</option>
            </Select>
          </Field>
        ) : null}

        {(tool.id === "text-to-image" || tool.id === "placeholder-image") && (
          <>
            <Field label={t("文字内容", "Text")}>
              <Textarea size="lg" value={text} onChange={(event) => setText(event.target.value)} />
            </Field>
            <div className="two-column">
              <Field label={t("背景色", "Background color")}>
                <Input type="color" value={colors.bg} onChange={(event) => setColors((current) => ({ ...current, bg: event.target.value }))} />
              </Field>
              <Field label={t("文字色", "Text color")}>
                <Input type="color" value={colors.fg} onChange={(event) => setColors((current) => ({ ...current, fg: event.target.value }))} />
              </Field>
            </div>
          </>
        )}

        {tool.id === "drawing-board" ? (
          <>
            <div className="button-row">
              <Input type="color" value={brush} onChange={(event) => setBrush(event.target.value)} style={{ width: 60, padding: 4 }} />
              <Button variant="outline" onClick={clearCanvas}>
                {t("清空画布", "Clear canvas")}
              </Button>
              <Button
                onClick={() => {
                  const dataUrl = canvasRef.current.toDataURL("image/png");
                  downloadDataUrl("drawing.png", dataUrl);
                }}
              >
                {t("下载 PNG", "Download PNG")}
              </Button>
            </div>
            <div className="canvas-wrap">
              <canvas
                ref={canvasRef}
                width="900"
                height="480"
                style={{ width: "100%", display: "block", cursor: "crosshair" }}
                onMouseDown={startDraw}
                onMouseMove={moveDraw}
                onMouseUp={stopDraw}
                onMouseLeave={stopDraw}
              />
            </div>
          </>
        ) : null}

        {tool.id === "color-picker" ? (
          <>
            <div className="canvas-wrap">
              <canvas
                ref={canvasRef}
                onClick={handleCanvasPick}
                style={{ width: "100%", display: "block", cursor: "crosshair" }}
              />
            </div>
            <div className="button-row">
              <Input type="color" value={picked} readOnly style={{ width: 60, padding: 4 }} />
              <Input mono value={picked} readOnly />
              <Button
                variant="outline"
                onClick={() =>
                  navigator.clipboard
                    .writeText(picked)
                    .then(() => toast(t("已复制", "Copied"), "success"))
                    .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                }
              >
                {t("复制颜色", "Copy color")}
              </Button>
            </div>
          </>
        ) : null}

        {tool.id !== "drawing-board" && tool.id !== "color-picker" ? (
          <div className="button-row">
            <Button onClick={runImageAction}>
              {tool.id === "nine-grid"
                ? t("切分九宫格", "Create 9-grid")
                : t("生成结果", "Generate result")}
            </Button>
            <Button variant="outline" onClick={clearGenerated}>
              {t("清空结果", "Clear result")}
            </Button>
            {resultData ? (
              <Button variant="outline" onClick={() => downloadDataUrl(`${tool.slug || tool.id}.png`, resultData)}>
                {t("下载结果", "Download result")}
              </Button>
            ) : null}
          </div>
        ) : null}

        {imageData && tool.id !== "color-picker" && tool.id !== "drawing-board" ? (
          <div className="canvas-wrap">
            <img src={imageData} alt="source" />
          </div>
        ) : null}

        {resultData ? (
          <div className="canvas-wrap">
            <img src={resultData} alt="result" />
          </div>
        ) : null}

        {samples.length ? (
          <div className="three-column">
            {samples.map((sample, index) => (
              <div key={sample} className="tool-seo">
                <div className="canvas-wrap">
                  <img src={sample} alt={`grid-${index + 1}`} />
                </div>
                <Button variant="outline" onClick={() => downloadDataUrl(`grid-${index + 1}.png`, sample)}>
                  {t("下载切片", "Download slice")} {index + 1}
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";
  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  });
  if (current) {
    lines.push(current);
  }
  const offset = ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y - offset + index * lineHeight);
  });
}
