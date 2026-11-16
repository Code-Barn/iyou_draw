// Konva Transformer setup, selection lifecycle, and contextual Z-order chips

import { refs, byId } from "./dom.js";
import { state, clamp } from "./state.js";
import { hostRect } from "./viewport.js";
import { renderLayers, moveLayer, reapplyZOrder, nodeIdFor } from "./layers.js";
import { entryText, layoutPill, showTextToolbar, hideTextToolbar } from "./typography.js";
import { showShapeToolbar, hideShapeToolbar } from "./shapes.js";
import { showEffectsToolbar, hideEffectsToolbar } from "./effects.js";
import { showVideoToolbar, hideVideoToolbar } from "./video.js";
import { showMediaMaskToolbar, hideMediaMaskToolbar } from "./clipping.js";
import { syncColorFromSelection, syncOpacityFromSelection } from "./drawing.js";
import { updateContextualShelf } from "./contextual_shelf.js";
import { pushHistory } from "./history.js";

let layerToastTimer = null;
let layerToastFadeTimer = null;

export function showLayerCycleToast(name, index, total) {
  let toast = refs.layerCycleToast || byId("layer-cycle-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "layer-cycle-toast";
    toast.className = "layer-cycle-toast";
    toast.hidden = true;
    const ws = refs.workspace || document.body;
    ws.appendChild(toast);
  }

  if (layerToastTimer) clearTimeout(layerToastTimer);
  if (layerToastFadeTimer) clearTimeout(layerToastFadeTimer);

  toast.textContent = `Layer: ${name || "Unnamed"} (${index}/${total})`;
  toast.classList.remove("fading");
  toast.hidden = false;

  layerToastFadeTimer = setTimeout(() => {
    toast.classList.add("fading");
    layerToastTimer = setTimeout(() => {
      toast.hidden = true;
      toast.classList.remove("fading");
    }, 220);
  }, 1200);
}

export function cycleLayerSelection(rawPos) {
  if (!state.stage || !state.selectedId) return false;
  const pos = rawPos || state.stage.getPointerPosition();
  if (!pos) return false;

  const currentEntry = state.layerMap.get(state.selectedId);
  if (!currentEntry) return false;

  let hits = [];
  if (typeof state.stage.getAllIntersections === "function") {
    try {
      hits = state.stage.getAllIntersections(pos) || [];
    } catch (_) {
      hits = [];
    }
  }
  if (!hits.length && typeof state.stage.getIntersection === "function") {
    const single = state.stage.getIntersection(pos);
    if (single) hits = [single];
  }

  const hitIds = new Set();
  for (let i = 0; i < hits.length; i++) {
    const shape = hits[i];
    if (!shape) continue;
    if (isTransformerChrome(shape)) continue;
    if (shape === state.backgroundNode || shape === state.stage) continue;
    const id = nodeIdFor(shape);
    if (id) hitIds.add(id);
  }

  // Also check bounding boxes of unlocked visible layers in case of vector strokes or transparency
  for (let i = 0; i < state.layers.length; i++) {
    const entry = state.layers[i];
    if (entry.locked || entry.visible === false || !entry.node) continue;
    if (hitIds.has(entry.id)) continue;
    try {
      if (typeof entry.node.getClientRect === "function") {
        const box = entry.node.getClientRect({ relativeTo: state.stage });
        if (box && pos.x >= box.x && pos.x <= box.x + box.width &&
            pos.y >= box.y && pos.y <= box.y + box.height) {
          hitIds.add(entry.id);
        }
      }
    } catch (_) {}
  }

  // Ensure current selection is included if unlocked and visible
  if (!currentEntry.locked && currentEntry.visible !== false) {
    hitIds.add(currentEntry.id);
  }

  // Map hits to unlocked layer entries in z-order (top-to-bottom)
  // state.layers is already stored top-to-bottom (index 0 is top-most)
  const hitEntries = state.layers.filter((entry) =>
    !entry.locked && entry.visible !== false && hitIds.has(entry.id)
  );

  if (hitEntries.length < 2) return false;

  const currentIdx = hitEntries.findIndex((e) => e.id === state.selectedId);
  const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % hitEntries.length : 0;
  const nextEntry = hitEntries[nextIdx];

  selectNode(nextEntry.id);
  showLayerCycleToast(nextEntry.name, nextIdx + 1, hitEntries.length);
  return true;
}

export function onTransformerPointerUp(e) {
  if (!state.transformerDownPos || !state.selectedId || state.tool !== "select") {
    state.transformerDownPos = null;
    state.transformerDownStagePos = null;
    return;
  }
  if (state.drawerJustDismissed || state.touchState.active || state.gestureState !== "idle") {
    state.transformerDownPos = null;
    state.transformerDownStagePos = null;
    return;
  }

  const evt = (e && e.evt) ? e.evt : e;
  const clientX = (evt && evt.clientX != null)
    ? evt.clientX
    : (evt && evt.changedTouches && evt.changedTouches[0] ? evt.changedTouches[0].clientX : null);
  const clientY = (evt && evt.clientY != null)
    ? evt.clientY
    : (evt && evt.changedTouches && evt.changedTouches[0] ? evt.changedTouches[0].clientY : null);

  let upPos = null;
  if (clientX != null && clientY != null) {
    upPos = { x: clientX, y: clientY };
  } else if (state.stage) {
    const p = state.stage.getPointerPosition();
    if (p) upPos = { x: p.x, y: p.y };
  }

  const downPos = state.transformerDownPos;
  const downStagePos = state.transformerDownStagePos;
  state.transformerDownPos = null;
  state.transformerDownStagePos = null;

  if (upPos && downPos) {
    const dist = Math.hypot(upPos.x - downPos.x, upPos.y - downPos.y);
    if (dist < 4) {
      const rawPos = (state.stage && state.stage.getPointerPosition()) || downStagePos;
      cycleLayerSelection(rawPos);
    }
  }
}

export function toggleSelectionMoreActions() {
  const moreActions = refs.selectionMoreActions || byId("selection-more-actions");
  const btnMore = refs.btnNodeMore || byId("btn-node-more");
  if (!moreActions) return;
  const isOpen = moreActions.classList.toggle("open");
  if (btnMore) btnMore.classList.toggle("active", isOpen);
  positionZOrderChips();
}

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

  state.transformer.on("pointerdown", function (e) {
    if (state.tool !== "select" || !state.selectedId) {
      state.transformerDownPos = null;
      state.transformerDownStagePos = null;
      return;
    }
    const shape = e.target;
    const raw = (typeof shape.name === "function") ? shape.name() : (shape.name || "");
    if (raw === "back") {
      const evt = e.evt;
      const clientX = (evt && evt.clientX != null)
        ? evt.clientX
        : (evt && evt.touches && evt.touches[0] ? evt.touches[0].clientX : null);
      const clientY = (evt && evt.clientY != null)
        ? evt.clientY
        : (evt && evt.touches && evt.touches[0] ? evt.touches[0].clientY : null);
      if (clientX != null && clientY != null) {
        state.transformerDownPos = { x: clientX, y: clientY };
      } else if (state.stage) {
        const p = state.stage.getPointerPosition();
        if (p) state.transformerDownPos = { x: p.x, y: p.y };
      }
      state.transformerDownStagePos = state.stage ? state.stage.getPointerPosition() : null;
    } else {
      state.transformerDownPos = null;
      state.transformerDownStagePos = null;
    }
  });

  state.transformer.on("transformstart dragstart", function () {
    state.transformerDownPos = null;
    state.transformerDownStagePos = null;
  });

  state.transformer.on("pointerup", onTransformerPointerUp);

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

  const btnMore = refs.btnNodeMore || byId("btn-node-more");
  if (btnMore) {
    btnMore.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleSelectionMoreActions();
    });
  }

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

  const chipRect = zOrderChips.getBoundingClientRect();
  const chipW = (chipRect && chipRect.width > 0) ? chipRect.width : (zOrderChips.offsetWidth || 208);
  const chipH = (chipRect && chipRect.height > 0) ? chipRect.height : (zOrderChips.offsetHeight || 36);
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
  const moreActions = refs.selectionMoreActions || byId("selection-more-actions");
  if (moreActions) moreActions.classList.remove("open");
  const btnMore = refs.btnNodeMore || byId("btn-node-more");
  if (btnMore) btnMore.classList.remove("active");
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
