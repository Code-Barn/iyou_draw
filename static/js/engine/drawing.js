// Freehand drawing engine (Brush, Neon Glow, Rainbow Pen, Eraser) and palette controls

import { refs } from "./dom.js";
import { state, clamp } from "./state.js";
import { stagePointer } from "./viewport.js";
import { addEntry } from "./layers.js";
import { scheduleAutosave } from "./history.js";
import { normalizeColor, selectedTextEntry, entryText } from "./typography.js";

export function startDraw(posParam) {
  const pos = posParam || stagePointer();
  if (!pos) return;
  state.drawing = true;
  state.gestureState = "drawing";
  const isEraser = state.tool === "eraser";

  if (!isEraser && state.appState.brushStyle === "rainbow") {
    const currentHue = (state.appState.lastHue || 0);
    const rainbowGroup = new window.Konva.Group({
      name: "rainbow-stroke",
      draggable: true,
      opacity: state.activeOpacity
    });
    state.layer.add(rainbowGroup);
    state.drawingRainbow = {
      group: rainbowGroup,
      lastPt: { x: pos.x, y: pos.y },
      currentHue: currentHue,
      count: 0
    };
    return;
  }

  const isGlow = !isEraser && state.appState.brushStyle === "glow";
  const bSize = isEraser ? state.activeEraserSize : (state.appState.brushSize || state.activeBrushSize);
  const lineOpacity = isEraser ? state.activeEraserOpacity : state.activeOpacity;
  const lineOpts = {
    points: [pos.x, pos.y],
    stroke: isEraser ? "#000000" : (state.appState.activeColor || state.activeColor),
    strokeWidth: bSize,
    lineCap: "round",
    lineJoin: "round",
    opacity: lineOpacity,
    globalCompositeOperation: isEraser ? "destination-out" : "source-over",
    draggable: true
  };

  if (isGlow) {
    lineOpts.shadowColor = state.appState.activeColor || state.activeColor;
    lineOpts.shadowBlur = Math.max(12, bSize * 2.2);
    lineOpts.shadowOpacity = 0.95;
    lineOpts.shadowOffset = { x: 0, y: 0 };
  }

  state.drawingLine = new window.Konva.Line(lineOpts);
  if (isGlow) state.drawingLine.brushStyle = "glow";
  state.layer.add(state.drawingLine);
}

export function moveDraw() {
  if (!state.drawing) return;
  const pos = stagePointer();
  if (!pos) return;
  if (state.drawingRainbow) {
    const dx = pos.x - state.drawingRainbow.lastPt.x;
    const dy = pos.y - state.drawingRainbow.lastPt.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 4) {
      state.drawingRainbow.currentHue = (state.drawingRainbow.currentHue + 6) % 360;
      const seg = new window.Konva.Line({
        points: [state.drawingRainbow.lastPt.x, state.drawingRainbow.lastPt.y, pos.x, pos.y],
        stroke: 'hsl(' + state.drawingRainbow.currentHue + ', 100%, 50%)',
        strokeWidth: state.appState.brushSize || state.activeBrushSize,
        lineCap: 'round',
        lineJoin: 'round',
        listening: false
      });
      state.drawingRainbow.group.add(seg);
      state.drawingRainbow.lastPt = { x: pos.x, y: pos.y };
      state.drawingRainbow.count++;
      if (state.layer) state.layer.batchDraw();
    }
    return;
  }
  if (!state.drawingLine) return;
  const pts = state.drawingLine.points();
  pts.push(pos.x, pos.y);
  state.drawingLine.points(pts);
  if (state.layer) state.layer.batchDraw();
}

export function endDraw() {
  if (!state.drawing) return;
  state.drawing = false;
  state.gestureJustFinished = true;
  state.gestureState = "idle";

  if (state.drawingRainbow) {
    const group = state.drawingRainbow.group;
    state.appState.lastHue = state.drawingRainbow.currentHue;
    if (state.drawingRainbow.count === 0) {
      const p = stagePointer();
      const seg = new window.Konva.Line({
        points: [state.drawingRainbow.lastPt.x, state.drawingRainbow.lastPt.y, p.x, p.y],
        stroke: 'hsl(' + state.drawingRainbow.currentHue + ', 100%, 50%)',
        strokeWidth: state.appState.brushSize || state.activeBrushSize,
        lineCap: 'round',
        lineJoin: 'round',
        listening: true
      });
      group.add(seg);
    } else {
      group.getChildren().forEach((c) => {
        c.listening(true);
      });
    }
    group.draggable(true);
    addEntry("rainbow", "Rainbow Stroke", group, {
      brushStyle: "rainbow",
      brushSize: state.appState.brushSize || state.activeBrushSize
    });
    state.drawingRainbow = null;
    if (state.layer) state.layer.batchDraw();
    scheduleAutosave();
    return;
  }
  if (!state.drawingLine) return;
  const pts = state.drawingLine.points();
  if (pts.length < 4) {
    const p = stagePointer();
    pts.push(p.x, p.y);
    state.drawingLine.points(pts);
  }
  state.drawingLine.draggable(true);
  const isEraser = state.tool === "eraser";
  const isGlow = !isEraser && (state.appState.brushStyle === "glow" || state.drawingLine.brushStyle === "glow");
  const extra = {};
  if (isGlow) extra.brushStyle = "glow";
  const entryName = isEraser ? "Eraser" : (isGlow ? "Neon Glow" : "Brush");
  addEntry("line", entryName, state.drawingLine, extra);
  state.drawingLine = null;
  if (state.layer) state.layer.batchDraw();
  scheduleAutosave();
}

export function cancelDraw() {
  if (!state.drawing) return;
  state.drawing = false;
  state.gestureJustFinished = false;
  state.gestureState = "idle";
  if (state.drawingLine) {
    state.drawingLine.destroy();
    state.drawingLine = null;
  }
  if (state.drawingRainbow) {
    state.drawingRainbow.group.destroy();
    state.drawingRainbow = null;
  }
  if (state.layer) state.layer.batchDraw();
}

export function setActiveColor(color) {
  state.activeColor = color;
  state.appState.activeColor = color;
  if (refs.toolColorPip) refs.toolColorPip.style.backgroundColor = color;
  if (refs.globalNativeColorPicker) refs.globalNativeColorPicker.value = normalizeColor(color, "#d946ef");
  updateSwatchActive(color);
  const textEntry = selectedTextEntry();
  if (textEntry) {
    entryText(textEntry).fill(color);
    if (refs.ttFill) refs.ttFill.value = color;
  }
  const shapeEntry = state.selectedId && state.layerMap.get(state.selectedId);
  if (shapeEntry && shapeEntry.type === "shape") {
    shapeEntry.node.fill(color);
    if (shapeEntry.shapeType === "arrow" || shapeEntry.shapeType === "line") shapeEntry.node.stroke(color);
    if (refs.stFill) refs.stFill.value = color;
  }
  if (state.layer) state.layer.batchDraw();
}

export function updateSwatchActive(color) {
  document.querySelectorAll(".quick-palette .swatch").forEach((sw) => {
    sw.classList.toggle("active", sw.dataset.color === color);
  });
}

export function addRecentColor(color) {
  if (!color) return;
  const i = state.recentColors.indexOf(color);
  if (i > -1) state.recentColors.splice(i, 1);
  state.recentColors.unshift(color);
  if (state.recentColors.length > 8) state.recentColors.pop();
  renderRecentColors();
}

export function renderRecentColors() {
  updateSwatchActive(state.activeColor);
}

export function setActiveOpacity(frac) {
  state.activeOpacity = clamp(frac, 0, 1);
  if (refs.opacityInput) refs.opacityInput.value = String(Math.round(state.activeOpacity * 100));
  if (refs.opacityLabel) refs.opacityLabel.textContent = Math.round(state.activeOpacity * 100) + "%";
  const sel = state.selectedId && state.layerMap.get(state.selectedId);
  if (sel && (sel.type === "text" || sel.type === "shape" || sel.type === "line" || sel.type === "sticker" || sel.type === "image" || sel.type === "rainbow")) {
    sel.node.opacity(state.activeOpacity);
    if (state.layer) state.layer.batchDraw();
  }
}

export function syncOpacityFromSelection() {
  const entry = state.selectedId && state.layerMap.get(state.selectedId);
  if (!entry) return;
  let o = entry.node.opacity();
  if (typeof o !== "number") o = 1;
  setActiveOpacity(clamp(o, 0, 1));
}

export function syncColorFromSelection() {
  const entry = state.selectedId && state.layerMap.get(state.selectedId);
  if (!entry) return;
  let color = null;
  if (entry.type === "text") color = entryText(entry).fill();
  else if (entry.type === "shape") color = entry.node.fill();
  if (color) setActiveColor(color);
}

export function setBrushStyle(mode) {
  state.appState.brushStyle = mode || "standard";
  const buttons = document.querySelectorAll(".btn-brush-style");
  buttons.forEach((btn) => {
    const isCurrent = btn.dataset.mode === state.appState.brushStyle;
    if (isCurrent) {
      btn.classList.add("active-style");
      btn.classList.remove("text-slate-500", "dark:text-slate-400");
      btn.classList.add("text-slate-700", "dark:text-slate-200");
    } else {
      btn.classList.remove("active-style");
      btn.classList.remove("text-slate-700", "dark:text-slate-200");
      btn.classList.add("text-slate-500", "dark:text-slate-400");
    }
  });
}
