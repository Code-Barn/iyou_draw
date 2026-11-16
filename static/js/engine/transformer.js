// Konva Transformer setup, selection lifecycle, and contextual Z-order chips

import { refs, byId } from "./dom.js";
import { state, clamp } from "./state.js";
import { hostRect } from "./viewport.js";
import { renderLayers, moveLayer, reapplyZOrder } from "./layers.js";
import { entryText, layoutPill, showTextToolbar, hideTextToolbar } from "./typography.js";
import { showShapeToolbar, hideShapeToolbar } from "./shapes.js";
import { showEffectsToolbar, hideEffectsToolbar } from "./effects.js";
import { showVideoToolbar, hideVideoToolbar } from "./video.js";
import { showMediaMaskToolbar, hideMediaMaskToolbar } from "./clipping.js";
import { syncColorFromSelection, syncOpacityFromSelection } from "./drawing.js";
import { updateContextualShelf } from "./contextual_shelf.js";
import { pushHistory } from "./history.js";

export function initTransformer(layer) {
  const targetLayer = layer || state.layer;
  state.transformer = new window.Konva.Transformer({
    rotateEnabled: true,
    shouldOverdrawWholeArea: true,
    enabledAnchors: [
      "top-left", "top-center", "top-right",
      "middle-left", "middle-right",
      "bottom-left", "bottom-center", "bottom-right",
    ],
    boundBoxFunc: function (oldBox, newBox) {
      if (newBox.width < 8 || newBox.height < 8) return oldBox;
      return newBox;
    },
  });
  targetLayer.add(state.transformer);

  state.transformer.on("transformend", function () {
    const entry = state.selectedId && state.layerMap.get(state.selectedId);
    if (entry && entry.type === "text") {
      const selectedNode = entryText(entry);
      const scaleX = selectedNode.scaleX();
      const currentSize = selectedNode.fontSize() || 64;
      const newSize = Math.max(8, Math.round(currentSize * scaleX));
      selectedNode.fontSize(newSize);
      selectedNode.scaleX(1);
      selectedNode.scaleY(1);
      if (entry.node && entry.node.pillRect) {
        layoutPill(entry.node);
      }
      showTextToolbar(entry);
      state.layer.batchDraw();
    }
  });

  return state.transformer;
}

export function isTransformerChrome(node) {
  if (!node || !state.transformer) return false;
  if (node === state.transformer) return true;
  if (node.getParent && node.getParent() === state.transformer) return true;
  const raw = (typeof node.name === "function") ? node.name() : (node.name || "");
  return raw === "back" ||
    raw.indexOf("_anchor") !== -1 ||
    raw.indexOf("rotater") !== -1;
}

export function selectNode(id) {
  const entry = state.layerMap.get(id);
  if (!entry || entry.locked) return;
  deselect(true);
  state.selectedId = id;
  const isLocked = (entry.lockAspectRatio !== false);
  if (!state.videoRecording && state.transformer) {
    if (isLocked) {
      state.transformer.keepRatio(true);
      state.transformer.enabledAnchors(["top-left", "top-right", "bottom-left", "bottom-right"]);
    } else {
      state.transformer.keepRatio(false);
      state.transformer.enabledAnchors([
        "top-left", "top-center", "top-right",
        "middle-right", "bottom-right", "bottom-center",
        "bottom-left", "middle-left"
      ]);
    }
    state.transformer.attachTo(entry.node);
    state.transformer.moveToTop();
    state.transformer.batchDraw();
  }
  const lockBtn = refs.btnNodeLockRatio || byId("btn-node-lock-ratio");
  const lockIcon = refs.lockRatioIcon || byId("lock-ratio-icon");
  if (lockBtn && lockIcon) {
    if (isLocked) {
      lockIcon.textContent = "🔒";
      lockBtn.classList.remove("unlocked");
      lockBtn.title = "Lock Proportions (Active)";
    } else {
      lockIcon.textContent = "🔓";
      lockBtn.classList.add("unlocked");
      lockBtn.title = "Freeform Stretch (Active)";
    }
  }
  state.layers.forEach((e) => {
    if (e.node && typeof e.node.draggable === "function") {
      e.node.draggable(e.id === id && !e.locked);
    }
  });
  if (entry.type === "text") {
    showTextToolbar(entry);
    hideShapeToolbar();
    if (refs.brushToolbar) refs.brushToolbar.hidden = true;
  } else if (entry.type === "shape") {
    showShapeToolbar(entry);
    hideTextToolbar();
    if (refs.brushToolbar) refs.brushToolbar.hidden = true;
  } else {
    hideTextToolbar();
    hideShapeToolbar();
  }
  showEffectsToolbar(entry);
  showVideoToolbar(entry);
  showMediaMaskToolbar(entry);
  syncColorFromSelection();
  syncOpacityFromSelection();
  if (state.layer) state.layer.batchDraw();
  renderLayers();
  updateContextualShelf();
  syncZOrderChips();
}

export function deselect(skipRender) {
  if (state.selectedId) {
    if (state.transformer) {
      state.transformer.keepRatio(false);
      state.transformer.detach();
    }
    state.selectedId = null;
    if (!skipRender) renderLayers();
  }
  state.layers.forEach((e) => {
    if (e.node && typeof e.node.draggable === "function") {
      e.node.draggable(false);
    }
  });
  hideZOrderChips();
  hideTextToolbar();
  hideShapeToolbar();
  hideEffectsToolbar();
  hideVideoToolbar();
  hideMediaMaskToolbar();
  if (state.layer) state.layer.batchDraw();
  updateContextualShelf();
}

export function selectionScreenRect() {
  const entry = state.selectedId ? state.layerMap.get(state.selectedId) : null;
  if (!entry || !entry.node) return null;
  const hostBox = hostRect();
  const box = entry.node.getClientRect();
  const left = hostBox.left + box.x;
  const top = hostBox.top + box.y;
  const width = box.width;
  const height = box.height;
  return {
    left: left,
    top: top,
    right: left + width,
    bottom: top + height,
    width: width,
    height: height,
  };
}

export function syncZOrderChipStates() {
  const zOrderChips = refs.zOrderChips;
  if (!zOrderChips) return;
  const idx = state.selectedId
    ? state.layers.findIndex((entry) => entry.id === state.selectedId)
    : -1;
  const hasSelection = idx >= 0;
  if (refs.btnZOrderUp) refs.btnZOrderUp.disabled = !hasSelection || idx <= 0;
  if (refs.btnZOrderDown) {
    refs.btnZOrderDown.disabled = !hasSelection || idx >= state.layers.length - 1;
  }
  const canMerge = hasSelection && idx < state.layers.length - 1 &&
    !state.layers[idx].locked && !state.layers[idx].isBackground &&
    !state.layers[idx + 1].locked && !state.layers[idx + 1].isBackground;
  const mergeBtn = refs.btnNodeMerge || byId("btn-node-merge");
  if (mergeBtn) {
    mergeBtn.disabled = !canMerge;
  }
  const bakeBtn = refs.btnNodeBakeSticker || byId("btn-node-bake-sticker");
  if (bakeBtn) {
    bakeBtn.disabled = !hasSelection;
  }
  const entry = state.selectedId ? state.layerMap.get(state.selectedId) : null;
  const lockBtn = refs.btnNodeLockRatio || byId("btn-node-lock-ratio");
  const lockIcon = refs.lockRatioIcon || byId("lock-ratio-icon");
  if (lockBtn && lockIcon && entry) {
    const isLocked = (entry.lockAspectRatio !== false);
    if (isLocked) {
      lockIcon.textContent = "🔒";
      lockBtn.classList.remove("unlocked");
      lockBtn.title = "Lock Proportions (Active)";
    } else {
      lockIcon.textContent = "🔓";
      lockBtn.classList.add("unlocked");
      lockBtn.title = "Freeform Stretch (Active)";
    }
  }
}

export function positionZOrderChips() {
  const zOrderChips = refs.zOrderChips;
  if (!zOrderChips || !zOrderChips.classList.contains("visible")) return;

  const vw = window.innerWidth || document.documentElement.clientWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const hud = byId("story-mode-hud");
  let hudBox = null;
  if (hud && window.getComputedStyle(hud).display !== "none") {
    const r = hud.getBoundingClientRect();
    if (r.height > 0) hudBox = r;
  }
  const header = document.querySelector(".studio-header") || document.querySelector(".topbar");
  const headerBox = header ? header.getBoundingClientRect() : null;
  let hudBottom = hudBox ? hudBox.bottom + 12 : (headerBox ? headerBox.bottom + 12 : 56);
  hudBottom = Math.max(hudBottom, 70);

  const chipW = zOrderChips.offsetWidth || 208;
  const chipH = zOrderChips.offsetHeight || 36;
  const halfW = chipW / 2;
  const box = selectionScreenRect();

  let centerX = vw / 2;
  let top = hudBottom;

  if (box && box.width > 1 && box.height > 1) {
    const onScreen = box.bottom > 0 && box.top < vh && box.right > 0 && box.left < vw;
    if (onScreen) {
      centerX = box.left + box.width / 2;
      const above = box.top - 14 - chipH;
      const below = box.bottom + 14;

      if (above >= 70 && above >= hudBottom) {
        top = above;
      } else if (below + chipH <= vh - 12) {
        top = below;
      } else {
        top = Math.max(70, hudBottom);
      }
    }
  }

  const rail = byId("toolbar");
  const railRect = (rail && window.getComputedStyle(rail).display !== "none" && !document.body.classList.contains("dock-collapsed")) ? rail.getBoundingClientRect() : null;
  const isDockLeft = document.body.classList.contains("dock-left") || (railRect && railRect.left < vw / 2 && railRect.height > railRect.width);
  const isDockRight = document.body.classList.contains("dock-right") || (railRect && railRect.right > vw / 2 && railRect.height > railRect.width);
  const railW = railRect ? railRect.width + 12 : 64;
  const minX = isDockLeft ? (railW + halfW + 6) : (halfW + 12);
  const maxX = isDockRight ? (vw - railW - halfW - 6) : (vw - halfW - 12);
  const clampedMaxX = Math.max(minX, maxX);
  const minY = Math.min(hudBottom, Math.max(12, vh - chipH - 12));
  const maxY = Math.max(12, vh - chipH - 12);

  const targetLeft = clamp(centerX - halfW, minX, clampedMaxX);
  zOrderChips.style.left = Math.round(targetLeft) + "px";
  zOrderChips.style.top = Math.round(clamp(top, minY, maxY)) + "px";
}

export function scheduleZOrderChips() {
  const zOrderChips = refs.zOrderChips;
  if (!zOrderChips || state.zOrderRafId !== null) return;
  const raf = window.requestAnimationFrame || function (cb) { return window.setTimeout(cb, 16); };
  state.zOrderRafId = raf(function () {
    state.zOrderRafId = null;
    positionZOrderChips();
  });
}

export function showZOrderChips() {
  const zOrderChips = refs.zOrderChips;
  if (!zOrderChips) return;
  zOrderChips.classList.remove("hidden");
  zOrderChips.classList.add("visible");
  syncZOrderChipStates();
  positionZOrderChips();
}

export function hideZOrderChips() {
  const zOrderChips = refs.zOrderChips;
  if (!zOrderChips) return;
  zOrderChips.classList.remove("visible");
  zOrderChips.classList.add("hidden");
}

export function syncZOrderChips() {
  if (state.selectedId) showZOrderChips();
  else hideZOrderChips();
}

export function nudgeSelectionZOrder(dir) {
  if (!state.selectedId) return;
  const idx = state.layers.findIndex((entry) => entry.id === state.selectedId);
  if (idx < 0) return;
  const delta = dir === "up" ? -1 : 1;
  if (idx + delta < 0 || idx + delta >= state.layers.length) return;
  moveLayer(state.selectedId, delta);
  reapplyZOrder();
  if (state.layer) state.layer.batchDraw();
  syncZOrderChipStates();
  positionZOrderChips();
  pushHistory();
}
