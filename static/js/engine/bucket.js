// Paint bucket flood fill engine and eyedropper color picker

import { state, uid, rgbToHex, hexToRgb } from "./state.js";
import { stagePointer } from "./viewport.js";
import { nodeIdFor, renderLayers, reapplyZOrder } from "./layers.js";
import { selectNode } from "./transformer.js";
import { setActiveColor, addRecentColor } from "./drawing.js";
import { setTool } from "./contextual_shelf.js";
import { entryText } from "./typography.js";
import { pushHistory } from "./history.js";

export const BUCKET_TOLERANCE = 32;

export function samplePixelAt(x, y) {
  try {
    const savedScale = state.stage.scale();
    const savedPos = state.stage.position();
    const savedW = state.stage.width();
    const savedH = state.stage.height();
    const prevTransVis = state.transformer ? state.transformer.visible() : false;
    try {
      if (state.transformer) state.transformer.visible(false);
      state.stage.scale({ x: 1, y: 1 });
      state.stage.position({ x: 0, y: 0 });
      state.stage.width(state.canvasW);
      state.stage.height(state.canvasH);
      const snapCanvas = state.layer.toCanvas({
        pixelRatio: 1,
        x: x,
        y: y,
        width: 1,
        height: 1,
      });
      const ctx = snapCanvas.getContext("2d", { willReadFrequently: true });
      const d = ctx.getImageData(0, 0, 1, 1).data;
      if (d[3] < 255) {
        const a = d[3] / 255;
        return rgbToHex(
          d[0] * a + 255 * (1 - a),
          d[1] * a + 255 * (1 - a),
          d[2] * a + 255 * (1 - a)
        );
      }
      return rgbToHex(d[0], d[1], d[2]);
    } finally {
      if (state.transformer) state.transformer.visible(prevTransVis);
      state.stage.scale(savedScale);
      state.stage.position(savedPos);
      state.stage.width(savedW);
      state.stage.height(savedH);
      if (state.layer) state.layer.batchDraw();
    }
  } catch (e) {
    return null;
  }
}

export function applyPickedColor(color) {
  if (!color) return;
  setActiveColor(color);
  addRecentColor(color);
}

export function handleEyedropperClick() {
  const pos = stagePointer();
  if (!pos) return;
  const x = Math.round(pos.x);
  const y = Math.round(pos.y);
  if (x < 0 || y < 0 || x >= state.canvasW || y >= state.canvasH) return;
  if (state.layer) state.layer.batchDraw();
  applyPickedColor(samplePixelAt(x, y));
}

export function activateEyedropper() {
  setTool("eyedropper");
  if (window.EyeDropper) {
    try {
      const ed = new window.EyeDropper();
      ed.open().then((result) => {
        if (result && result.sRGBHex) applyPickedColor(result.sRGBHex.toLowerCase());
      }).catch(() => {
        // native lens cancelled: fallback canvas sampling stays active
      });
    } catch (e) {
      // fallback canvas sampling stays active
    }
  }
}

export function setBackground(color) {
  state.backgroundFill = color || null;
  if (!state.backgroundFill) {
    if (state.backgroundNode) {
      state.backgroundNode.destroy();
      state.backgroundNode = null;
    }
    if (state.layer) state.layer.batchDraw();
    return;
  }
  if (!state.backgroundNode) {
    state.backgroundNode = new window.Konva.Rect({
      x: 0,
      y: 0,
      width: state.canvasW,
      height: state.canvasH,
      fill: state.backgroundFill,
      listening: false,
    });
    state.layer.add(state.backgroundNode);
  } else {
    state.backgroundNode.fill(state.backgroundFill);
  }
  state.backgroundNode.zIndex(0);
  if (state.layer) state.layer.batchDraw();
}

export function layerNativeCanvas() {
  try {
    const c = state.layer.getCanvas();
    return c && c._canvas ? c._canvas : null;
  } catch (e) {
    return null;
  }
}

export function captureCleanSceneImageData() {
  const savedScale = state.stage.scale();
  const savedPos = state.stage.position();
  const savedW = state.stage.width();
  const savedH = state.stage.height();
  const prevTransVis = state.transformer ? state.transformer.visible() : false;
  try {
    if (state.transformer) state.transformer.visible(false);
    state.stage.scale({ x: 1, y: 1 });
    state.stage.position({ x: 0, y: 0 });
    state.stage.width(state.canvasW);
    state.stage.height(state.canvasH);
    const snapCanvas = state.layer.toCanvas({
      pixelRatio: 1,
      x: 0,
      y: 0,
      width: state.canvasW,
      height: state.canvasH,
    });
    const ctx = snapCanvas.getContext("2d", { willReadFrequently: true });
    return ctx.getImageData(0, 0, state.canvasW, state.canvasH);
  } finally {
    if (state.transformer) state.transformer.visible(prevTransVis);
    state.stage.scale(savedScale);
    state.stage.position(savedPos);
    state.stage.width(savedW);
    state.stage.height(savedH);
    if (state.layer) state.layer.batchDraw();
  }
}

export function colorMatches(r1, g1, b1, a1, r2, g2, b2, a2, tol) {
  if (tol === undefined) tol = BUCKET_TOLERANCE;
  const t1 = a1 <= tol;
  const t2 = a2 <= tol;
  if (t1 && t2) return true;
  if (t1 !== t2) return false;
  return Math.abs(r1 - r2) <= tol &&
         Math.abs(g1 - g2) <= tol &&
         Math.abs(b1 - b2) <= tol &&
         Math.abs(a1 - a2) <= tol;
}

export function floodFillImage(src, sx, sy, tolerance) {
  const w = src.width;
  const h = src.height;
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;

  const tol = (tolerance !== undefined) ? tolerance : BUCKET_TOLERANCE;
  const data = src.data;
  const o0 = (sy * w + sx) * 4;
  const tr = data[o0], tg = data[o0 + 1], tb = data[o0 + 2], ta = data[o0 + 3];

  const fillRgb = hexToRgb(state.activeColor);
  if (!fillRgb) return null;
  const fr = fillRgb.r, fg = fillRgb.g, fb = fillRgb.b;

  if (colorMatches(tr, tg, tb, ta, fr, fg, fb, 255, tol)) {
    return null;
  }

  const total = w * h;
  const visited = new Uint8Array(total);
  const stackX = [sx];
  const stackY = [sy];
  let fillCount = 0;
  let minX = sx, maxX = sx, minY = sy, maxY = sy;

  function match(offset) {
    return colorMatches(
      data[offset],
      data[offset + 1],
      data[offset + 2],
      data[offset + 3],
      tr, tg, tb, ta,
      tol
    );
  }

  while (stackX.length > 0) {
    const x = stackX.pop();
    const y = stackY.pop();
    const idx = y * w + x;

    if (visited[idx]) continue;
    const off = idx * 4;
    if (!match(off)) continue;

    let lx = x;
    while (lx > 0) {
      const nIdx = y * w + (lx - 1);
      if (visited[nIdx] || !match(nIdx * 4)) break;
      lx--;
    }

    let rx = x;
    while (rx < w - 1) {
      const nIdx = y * w + (rx + 1);
      if (visited[nIdx] || !match(nIdx * 4)) break;
      rx++;
    }

    if (lx < minX) minX = lx;
    if (rx > maxX) maxX = rx;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    for (let i = lx; i <= rx; i++) {
      const pIdx = y * w + i;
      visited[pIdx] = 1;
      fillCount++;
    }

    if (y > 0) {
      let inSpanAbove = false;
      const rowAbove = (y - 1) * w;
      for (let i = lx; i <= rx; i++) {
        const aIdx = rowAbove + i;
        if (!visited[aIdx] && match(aIdx * 4)) {
          if (!inSpanAbove) {
            stackX.push(i);
            stackY.push(y - 1);
            inSpanAbove = true;
          }
        } else {
          inSpanAbove = false;
        }
      }
    }

    if (y < h - 1) {
      let inSpanBelow = false;
      const rowBelow = (y + 1) * w;
      for (let i = lx; i <= rx; i++) {
        const bIdx = rowBelow + i;
        if (!visited[bIdx] && match(bIdx * 4)) {
          if (!inSpanBelow) {
            stackX.push(i);
            stackY.push(y + 1);
            inSpanBelow = true;
          }
        } else {
          inSpanBelow = false;
        }
      }
    }
  }

  if (fillCount === 0) return null;

  const outData = new Uint8ClampedArray(data.length);
  const bMinX = Math.max(0, minX - 1);
  const bMaxX = Math.min(w - 1, maxX + 1);
  const bMinY = Math.max(0, minY - 1);
  const bMaxY = Math.min(h - 1, maxY + 1);

  for (let py = bMinY; py <= bMaxY; py++) {
    const row = py * w;
    const rowUp = py > 0 ? (py - 1) * w : -1;
    const rowDown = py < h - 1 ? (py + 1) * w : -1;

    for (let px = bMinX; px <= bMaxX; px++) {
      const pIdx = row + px;
      let fillThis = visited[pIdx] === 1;

      if (!fillThis) {
        if ((px > 0 && visited[pIdx - 1] === 1) ||
            (px < w - 1 && visited[pIdx + 1] === 1) ||
            (rowUp !== -1 && visited[rowUp + px] === 1) ||
            (rowDown !== -1 && visited[rowDown + px] === 1)) {
          fillThis = true;
        }
      }

      if (fillThis) {
        const off = pIdx * 4;
        outData[off] = fr;
        outData[off + 1] = fg;
        outData[off + 2] = fb;
        outData[off + 3] = 255;
      }
    }
  }

  return { imageData: new ImageData(outData, w, h), width: w, height: h };
}

export function addBucketFillLayer(filled) {
  const out = document.createElement("canvas");
  out.width = filled.width;
  out.height = filled.height;
  out.getContext("2d").putImageData(filled.imageData, 0, 0);
  const src = out.toDataURL("image/png");
  const node = new window.Konva.Image({
    image: out,
    x: 0,
    y: 0,
    width: filled.width,
    height: filled.height,
    draggable: false,
    listening: false,
  });
  state.layer.add(node);
  const entry = {
    id: uid(),
    type: "image",
    name: "Bucket Fill",
    visible: true,
    locked: false,
    node: node,
    bucket: true,
    bucketSrc: src,
    mime: "image/png",
    naturalW: filled.width,
    naturalH: filled.height,
  };
  state.layerMap.set(entry.id, entry);

  let insertIdx = 0;
  while (insertIdx < state.layers.length && (state.layers[insertIdx].type === "line" || state.layers[insertIdx].type === "rainbow")) {
    insertIdx++;
  }
  state.layers.splice(insertIdx, 0, entry);

  renderLayers();
  reapplyZOrder();
  if (state.layer) state.layer.batchDraw();
}

export function rasterBucketFill(x, y) {
  let src;
  try {
    src = captureCleanSceneImageData();
    if (!src) throw new Error("no canvas");
  } catch (err) {
    console.error("Bucket fill raster capture failed:", err);
    return;
  }
  const filled = floodFillImage(src, x, y);
  if (!filled) return;
  addBucketFillLayer(filled);
  pushHistory();
}

export function handleBucketClick() {
  const rawPos = state.stage.getPointerPosition();
  const pos = stagePointer();
  if (!pos) return;
  const x = Math.round(pos.x);
  const y = Math.round(pos.y);
  if (x < 0 || y < 0 || x >= state.canvasW || y >= state.canvasH) return;

  const shape = rawPos ? state.stage.getIntersection(rawPos) : null;
  const id = shape && shape !== state.transformer ? nodeIdFor(shape) : null;
  const entry = id && state.layerMap.get(id);

  if (entry && !entry.locked && (entry.type === "shape" || entry.type === "text" || entry.type === "line")) {
    if (entry.type === "line") {
      entry.node.stroke(state.activeColor);
      if (entry.brushStyle === "glow") {
        entry.node.shadowColor(state.activeColor);
      }
    } else if (entry.type === "text") {
      entryText(entry).fill(state.activeColor);
    } else {
      entry.node.fill(state.activeColor);
      if (entry.shapeType === "arrow" || entry.shapeType === "line") entry.node.stroke(state.activeColor);
    }
    if (state.layer) state.layer.batchDraw();
    selectNode(entry.id);
    pushHistory();
    return;
  }

  rasterBucketFill(x, y);
}
