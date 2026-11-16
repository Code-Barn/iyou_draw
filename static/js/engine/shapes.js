// Vector shapes generation, styling, and shape toolbar

import { refs } from "./dom.js";
import { state, SHAPE_NAMES, SHAPE_STYLES, BUBBLE_PATH } from "./state.js";
import { addEntry } from "./layers.js";
import { selectNode } from "./transformer.js";
import { setTool } from "./contextual_shelf.js";
import { normalizeColor } from "./typography.js";

export function createShapeNode(type) {
  const w = 220;
  const h = 140;
  const cx = state.canvasW / 2;
  const cy = state.canvasH / 2;
  const x = (state.canvasW - w) / 2;
  const y = (state.canvasH - h) / 2;
  const s = SHAPE_STYLES;
  let node;

  switch (type) {
    case "circle":
      node = new window.Konva.Circle({
        x: cx,
        y: cy,
        radius: Math.min(w, h) / 2,
        fill: state.appState.activeColor,
        stroke: s.stroke,
        strokeWidth: s.strokeWidth,
        shadowColor: s.shadowColor,
        shadowOpacity: s.shadowOpacity,
        shadowBlur: s.shadowBlur,
        shadowOffsetX: s.shadowOffsetX,
        shadowOffsetY: s.shadowOffsetY,
      });
      break;
    case "star":
      node = new window.Konva.Star({
        x: cx,
        y: cy,
        numPoints: 5,
        innerRadius: 42,
        outerRadius: 100,
        fill: state.appState.activeColor,
        stroke: s.stroke,
        strokeWidth: s.strokeWidth,
        shadowColor: s.shadowColor,
        shadowOpacity: s.shadowOpacity,
        shadowBlur: s.shadowBlur,
        shadowOffsetX: s.shadowOffsetX,
        shadowOffsetY: s.shadowOffsetY,
      });
      break;
    case "arrow":
      node = new window.Konva.Arrow({
        x: cx - 80,
        y: cy,
        points: [0, 0, 160, 0],
        pointerLength: 12,
        pointerWidth: 12,
        fill: state.appState.activeColor,
        stroke: state.appState.activeColor,
        strokeWidth: state.appState.brushSize || 4,
        draggable: true,
      });
      break;
    case "line":
      node = new window.Konva.Line({
        x: cx - 80,
        y: cy,
        points: [0, 0, 160, 0],
        stroke: state.appState.activeColor,
        strokeWidth: state.appState.brushSize || 4,
        lineCap: "round",
        lineJoin: "round",
        draggable: true,
      });
      break;
    case "bubble":
      node = new window.Konva.Path({
        x: x + 30,
        y: y - 10,
        data: BUBBLE_PATH,
        fill: state.appState.activeColor,
        stroke: s.stroke,
        strokeWidth: s.strokeWidth,
        shadowColor: s.shadowColor,
        shadowOpacity: s.shadowOpacity,
        shadowBlur: s.shadowBlur,
        shadowOffsetX: s.shadowOffsetX,
        shadowOffsetY: s.shadowOffsetY,
      });
      break;
    default:
      node = new window.Konva.Rect({
        x: x,
        y: y,
        width: w,
        height: h,
        cornerRadius: 12,
        fill: state.appState.activeColor,
        stroke: s.stroke,
        strokeWidth: s.strokeWidth,
        shadowColor: s.shadowColor,
        shadowOpacity: s.shadowOpacity,
        shadowBlur: s.shadowBlur,
        shadowOffsetX: s.shadowOffsetX,
        shadowOffsetY: s.shadowOffsetY,
      });
      break;
  }

  node.draggable(true);
  return node;
}

export function addShape(type) {
  setTool("select");
  const node = createShapeNode(type);
  if (!node) return null;
  state.layer.add(node);
  const entry = addEntry("shape", SHAPE_NAMES[type] || "Shape", node, { shapeType: type });
  entry.lockAspectRatio = (type === "circle" || type === "star");
  selectNode(entry.id);
  return entry;
}

export function hideShapeToolbar() {
  if (refs.shapeToolbar) refs.shapeToolbar.hidden = true;
}

export function showShapeToolbar(entry) {
  if (!refs.shapeToolbar) return;
  if (!entry || entry.type !== "shape") {
    hideShapeToolbar();
    return;
  }
  const node = entry.node;
  refs.stFill.value = normalizeColor(node.fill(), SHAPE_STYLES.fill);
  refs.stStroke.value = normalizeColor(node.stroke(), SHAPE_STYLES.stroke);
  refs.stStrokeWidth.value = node.strokeWidth() || 0;
  refs.shapeToolbar.hidden = false;
}

export function applyShapeStyle(changes) {
  const entry = state.selectedId && state.layerMap.get(state.selectedId);
  if (!entry || entry.type !== "shape") return;
  const node = entry.node;
  if ("fill" in changes) node.fill(changes.fill);
  if (entry.shapeType === "arrow" || entry.shapeType === "line") {
    if ("fill" in changes) node.stroke(changes.fill);
    if ("strokeWidth" in changes && changes.strokeWidth > 0) node.strokeWidth(changes.strokeWidth);
  } else {
    if ("stroke" in changes) node.stroke(changes.stroke);
    if ("strokeWidth" in changes) node.strokeWidth(changes.strokeWidth);
  }
  if (state.layer) state.layer.batchDraw();
}
