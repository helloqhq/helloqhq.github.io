import test from "node:test";
import assert from "node:assert/strict";

import {
  computeImageScale,
  countGradingStamps,
  distanceToSegment,
  estimateTextMetrics,
  findTopHitAnnotation,
  getAnnotationBounds,
  getRotatedDimensions,
  hitTestAnnotation,
  normalizeRotation,
  rotateAnnotations,
  rotatePoint,
  shouldAppendStrokePoint,
  translateAnnotation,
} from "../src/lib/image-markup.js";
import { IMAGE_MARKUP_SEO } from "../src/lib/image-markup-seo.js";
import { TOOL_BY_ID } from "../src/lib/catalog.js";

test("normalizeRotation and getRotatedDimensions handle 90-degree increments", () => {
  assert.equal(normalizeRotation(0), 0);
  assert.equal(normalizeRotation(-90), 270);
  assert.equal(normalizeRotation(450), 90);

  assert.deepEqual(getRotatedDimensions(1200, 800, 0), { width: 1200, height: 800 });
  assert.deepEqual(getRotatedDimensions(1200, 800, 90), { width: 800, height: 1200 });
  assert.deepEqual(getRotatedDimensions(1200, 800, 180), { width: 1200, height: 800 });
  assert.deepEqual(getRotatedDimensions(1200, 800, 270), { width: 800, height: 1200 });
});

test("rotatePoint and rotateAnnotations preserve exact positions after four 90-degree turns", () => {
  const w = 1000;
  const h = 600;
  const p = { x: 240, y: 150, p: 0.7 };
  const p90 = rotatePoint(p, w, h, 90);
  assert.equal(p90.x, 450);
  assert.equal(p90.y, 240);
  assert.equal(p90.p, 0.7);

  const original = [
    {
      id: "s1",
      type: "pen",
      points: [
        { x: 100, y: 80, p: 0.5 },
        { x: 300, y: 200, p: 0.8 },
      ],
      color: "#ef4444",
      width: 6,
      opacity: 1,
    },
    {
      id: "a1",
      type: "arrow",
      x1: 50,
      y1: 60,
      x2: 400,
      y2: 320,
      color: "#2563eb",
      width: 5,
      opacity: 1,
    },
    {
      id: "st1",
      type: "stamp",
      stampKind: "check",
      x: 500,
      y: 250,
      size: 64,
      color: "#ef4444",
      opacity: 1,
    },
  ];

  // Rotate +90 four times and verify round-trip back to original coordinates
  let cur = original;
  let curW = w;
  let curH = h;
  for (let i = 0; i < 4; i += 1) {
    cur = rotateAnnotations(cur, curW, curH, 90);
    [curW, curH] = [curH, curW];
  }
  assert.deepEqual(cur, original);

  // Rotate +90 then -90 returns original
  const cw = rotateAnnotations(original, w, h, 90);
  const back = rotateAnnotations(cw, h, w, -90);
  assert.deepEqual(back, original);
});

test("translateAnnotation shifts strokes, shapes, stamps, and text accurately", () => {
  const stroke = {
    id: "p1",
    type: "pen",
    points: [
      { x: 10, y: 20, p: 0.5 },
      { x: 30, y: 40, p: 0.6 },
    ],
    color: "#ef4444",
    width: 4,
  };
  const movedStroke = translateAnnotation(stroke, 15, -5);
  assert.deepEqual(movedStroke.points, [
    { x: 25, y: 15, p: 0.5 },
    { x: 45, y: 35, p: 0.6 },
  ]);

  const rect = { id: "r1", type: "rect", x1: 10, y1: 10, x2: 110, y2: 60, width: 4 };
  const movedRect = translateAnnotation(rect, -10, 20);
  assert.equal(movedRect.x1, 0);
  assert.equal(movedRect.y1, 30);
  assert.equal(movedRect.x2, 100);
  assert.equal(movedRect.y2, 80);

  const stamp = { id: "s1", type: "stamp", stampKind: "check", x: 100, y: 100, size: 60 };
  const movedStamp = translateAnnotation(stamp, 25, -15);
  assert.equal(movedStamp.x, 125);
  assert.equal(movedStamp.y, 85);
});

test("hitTestAnnotation and findTopHitAnnotation detect strokes, shapes, stamps, and text", () => {
  const pen = {
    id: "pen-1",
    type: "pen",
    points: [
      { x: 100, y: 100, p: 0.5 },
      { x: 200, y: 100, p: 0.5 },
    ],
    width: 6,
  };
  const rect = { id: "rect-1", type: "rect", x1: 300, y1: 100, x2: 450, y2: 200, width: 4 };
  const ellipse = { id: "ell-1", type: "ellipse", x1: 500, y1: 100, x2: 600, y2: 200, width: 4 };
  const stamp = { id: "stamp-1", type: "stamp", stampKind: "check", x: 150, y: 100, size: 60 };
  const text = { id: "text-1", type: "text", text: "这里计算有误\n请订正", x: 100, y: 300, fontSize: 28 };

  assert.equal(distanceToSegment(150, 105, 100, 100, 200, 100), 5);
  assert.equal(hitTestAnnotation(pen, 150, 105, 10), true);
  assert.equal(hitTestAnnotation(pen, 150, 140, 10), false);

  // Rect edge hit vs far interior miss
  assert.equal(hitTestAnnotation(rect, 300, 150, 10), true);
  assert.equal(hitTestAnnotation(rect, 375, 150, 10), false);

  // Ellipse rim hit vs center miss
  assert.equal(hitTestAnnotation(ellipse, 550, 100, 10), true);
  assert.equal(hitTestAnnotation(ellipse, 550, 150, 10), false);

  // Text metrics and bounds hit
  const metrics = estimateTextMetrics(text.text, text.fontSize);
  assert.equal(metrics.lines.length, 2);
  assert.ok(metrics.width > 80);
  assert.equal(hitTestAnnotation(text, 120, 320, 8), true);
  assert.equal(hitTestAnnotation(text, 500, 500, 8), false);

  // Stamp overlaps pen at (150, 100) and is later in array => topmost wins
  const hit = findTopHitAnnotation([pen, stamp], 150, 100, 10);
  assert.equal(hit?.id, "stamp-1");

  const scoreBounds = getAnnotationBounds({
    id: "score-1",
    type: "stamp",
    stampKind: "score",
    label: "98分",
    x: 200,
    y: 200,
    size: 64,
  });
  assert.ok(scoreBounds.width > 64);
  assert.ok(scoreBounds.height > 40);
});

test("countGradingStamps, shouldAppendStrokePoint, and computeImageScale behave predictably", () => {
  const counts = countGradingStamps([
    { id: "1", type: "stamp", stampKind: "check" },
    { id: "2", type: "stamp", stampKind: "check" },
    { id: "3", type: "stamp", stampKind: "cross" },
    { id: "4", type: "stamp", stampKind: "half-check" },
    { id: "5", type: "stamp", stampKind: "star" },
    { id: "6", type: "pen", points: [] },
  ]);
  assert.deepEqual(counts, { total: 6, check: 2, cross: 1, halfCheck: 1, star: 1 });

  assert.equal(shouldAppendStrokePoint([], { x: 1, y: 1 }, 2), true);
  assert.equal(shouldAppendStrokePoint([{ x: 0, y: 0 }], { x: 1, y: 0.5 }, 2), false);
  assert.equal(shouldAppendStrokePoint([{ x: 0, y: 0 }], { x: 3, y: 0 }, 2), true);

  assert.equal(computeImageScale(1200, 900), 1);
  assert.ok(computeImageScale(4000, 3000) > 3);
  assert.ok(computeImageScale(400, 300) >= 0.65);
});

test("image-markup is registered in catalog with valid bilingual SEO and faqSchema: false", () => {
  const tool = TOOL_BY_ID["image-markup"];
  assert.ok(tool, "image-markup should exist in TOOL_BY_ID");
  assert.equal(tool.slug, "image-markup");
  assert.equal(tool.categoryId, "image-canvas");
  assert.equal(tool.rendererId, "image-markup");
  assert.equal(IMAGE_MARKUP_SEO["image-markup"].zh.faqSchema, false);
  assert.equal(IMAGE_MARKUP_SEO["image-markup"].en.faqSchema, false);
  for (const id of tool.seo.zh.relatedToolIds) {
    assert.ok(TOOL_BY_ID[id], `related tool ${id} must exist`);
  }
});
