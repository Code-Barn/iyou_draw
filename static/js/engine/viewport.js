// Viewport scaling, canvas geometry, zooming, and pan positioning

import { refs } from "./dom.js";
import { state, clamp, ratioLabel } from "./state.js";
import { scheduleZOrderChips } from "./transformer.js";
import { pushHistory } from "./history.js";

export function initStage(container) {
  const hostEl = container || refs.host;
  state.stage = new window.Konva.Stage({
    container: hostEl,
    width: state.canvasW,
    height: state.canvasH
  });
  state.layer = new window.Konva.Layer();
  state.stage.add(state.layer);
  return { stage: state.stage, layer: state.layer };
}

export function hostRect() {
  return refs.host ? refs.host.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
}

export function workspaceRect() {
  return refs.workspace ? refs.workspace.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
}

export function updateStageDimensions(scale) {
  if (!state.stage || !refs.host) return;
  const scaledW = Math.round(state.canvasW * scale);
  const scaledH = Math.round(state.canvasH * scale);
  refs.host.style.width = scaledW + "px";
  refs.host.style.height = scaledH + "px";
  state.stage.width(scaledW);
  state.stage.height(scaledH);
  state.stage.scale({ x: scale, y: scale });
  state.stage.position({ x: 0, y: 0 });
  state.stage.batchDraw();
  updateZoomLabel();
  scheduleZOrderChips();
}

export function applyCanvasSize(w, h) {
  state.canvasW = w;
  state.canvasH = h;
  if (state.backgroundNode) {
    state.backgroundNode.width(w);
    state.backgroundNode.height(h);
  }
  state.aspectRatio = ratioLabel(w, h);
  fitStage();
}

export function fitStage() {
  const ws = workspaceRect();
  const isStory = document.body && document.body.classList.contains("story-mode");
  const pad = isStory ? 0 : 96;
  const scale = clamp(
    Math.min((ws.width - pad) / state.canvasW, (ws.height - pad) / state.canvasH),
    0.05,
    3
  );
  updateStageDimensions(scale);
  requestAnimationFrame(() => {
    centerStage();
  });
}

export function centerStage() {
  const ws = refs.workspace;
  if (!ws) return;

  const maxScrollX = ws.scrollWidth - ws.clientWidth;
  if (maxScrollX > 0) {
    ws.scrollLeft = Math.round(maxScrollX / 2);
  }

  const maxScrollY = ws.scrollHeight - ws.clientHeight;
  if (maxScrollY > 0) {
    ws.scrollTop = Math.round(maxScrollY / 2);
  }
}

export function zoomBy(factor, point) {
  if (!state.stage || !refs.workspace) return;
  const oldScale = state.stage.scaleX();
  const newScale = clamp(oldScale * factor, 0.05, 8);
  if (Math.abs(newScale - oldScale) < 0.0001) return;

  if (point) {
    const clientX = point.clientX !== undefined ? point.clientX : (hostRect().left + (point.x || 0));
    const clientY = point.clientY !== undefined ? point.clientY : (hostRect().top + (point.y || 0));

    const hr = hostRect();
    const hostRelX = (clientX - hr.left) / oldScale;
    const hostRelY = (clientY - hr.top) / oldScale;

    updateStageDimensions(newScale);

    const hrNew = hostRect();
    const newTargetScreenX = hrNew.left + hostRelX * newScale;
    const newTargetScreenY = hrNew.top + hostRelY * newScale;
    refs.workspace.scrollLeft += Math.round(newTargetScreenX - clientX);
    refs.workspace.scrollTop += Math.round(newTargetScreenY - clientY);
  } else {
    updateStageDimensions(newScale);
    refs.workspace.scrollLeft = (refs.workspace.scrollWidth - refs.workspace.clientWidth) / 2;
    refs.workspace.scrollTop = (refs.workspace.scrollHeight - refs.workspace.clientHeight) / 2;
  }
}

export function updateZoomLabel() {
  if (refs.zoomLabel && state.stage) {
    refs.zoomLabel.textContent = Math.round(state.stage.scaleX() * 100) + "%";
  }
}

export function stagePointer(p) {
  if (!state.stage) return null;
  const pos = p || state.stage.getPointerPosition();
  if (!pos) return null;
  return state.stage.getAbsoluteTransform().copy().invert().point(pos);
}

export function setRatioButtons() {
  if (refs.ratioGroup) {
    refs.ratioGroup.querySelectorAll(".btn-ratio").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ratio === state.aspectRatio);
    });
    refs.ratioGroup.classList.toggle("show-custom", state.aspectRatio === "custom");
  }
  if (refs.aspectSelect) {
    refs.aspectSelect.value = state.aspectRatio;
  }
  const customWrap = document.getElementById("custom-size-wrap");
  if (customWrap) {
    customWrap.hidden = (state.aspectRatio !== "custom");
  }
}

export function applyRatio(ratio, w, h) {
  state.aspectRatio = ratio;
  applyCanvasSize(w, h);
  setRatioButtons();
  pushHistory();
}

export function getVisibleViewportCenter() {
  const ws = refs.workspace;
  if (!ws || !state.stage) return { x: state.canvasW / 2, y: state.canvasH / 2 };
  const wsR = ws.getBoundingClientRect();
  const screenX = wsR.left + wsR.width / 2;
  const screenY = wsR.top + wsR.height / 2;
  const hr = hostRect();
  const scale = state.stage.scaleX() || 1;
  const x = (screenX - hr.left - state.stage.x()) / scale;
  const y = (screenY - hr.top - state.stage.y()) / scale;
  if (isNaN(x) || isNaN(y)) return { x: state.canvasW / 2, y: state.canvasH / 2 };
  return {
    x: Math.round(Math.max(0, Math.min(state.canvasW, x))),
    y: Math.round(Math.max(0, Math.min(state.canvasH, y))),
  };
}
