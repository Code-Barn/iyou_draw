// Contextual tool shelf visibility, tool switching, and bottom panel drawers

import { refs, byId } from "./dom.js";
import { state } from "./state.js";
import { deselect } from "./transformer.js";
import { loadBabaCatalog, loadBabaVault } from "./baba.js";
import { fitStage } from "./viewport.js";
import { closeAudioPopover } from "./audio.js";

export function updateContextualShelf() {
  const contextualShelf = refs.contextualShelf;
  if (!contextualShelf) return;

  const selectedEntry = state.selectedId ? state.layerMap.get(state.selectedId) : null;
  const isBrush = (state.tool === "brush" || state.tool === "bucket") && !selectedEntry;
  const isEraser = (state.tool === "eraser") && !selectedEntry;

  if (refs.brushToolbar) refs.brushToolbar.hidden = !isBrush;
  if (refs.eraserToolbar) refs.eraserToolbar.hidden = !isEraser;

  const isBucket = (state.tool === "bucket") && !selectedEntry;
  if (refs.brushStyleGroup) refs.brushStyleGroup.hidden = isBucket;
  if (refs.brushSizeWrap) refs.brushSizeWrap.hidden = isBucket;
  if (refs.qpAdjustRow) refs.qpAdjustRow.hidden = false;

  if (selectedEntry) {
    if (selectedEntry.type === "text") {
      if (refs.textToolbar) refs.textToolbar.hidden = false;
      if (refs.shapeToolbar) refs.shapeToolbar.hidden = true;
    } else if (selectedEntry.type === "shape") {
      if (refs.shapeToolbar) refs.shapeToolbar.hidden = false;
      if (refs.textToolbar) refs.textToolbar.hidden = true;
    } else {
      if (refs.textToolbar) refs.textToolbar.hidden = true;
      if (refs.shapeToolbar) refs.shapeToolbar.hidden = true;
    }
  } else {
    if (refs.textToolbar) refs.textToolbar.hidden = true;
    if (refs.shapeToolbar) refs.shapeToolbar.hidden = true;
  }

  const isMedia = selectedEntry && (
    selectedEntry.type === "image" ||
    selectedEntry.type === "gif" ||
    selectedEntry.type === "sticker" ||
    selectedEntry.type === "video"
  );
  if (refs.mediaMaskToolbar) {
    refs.mediaMaskToolbar.hidden = !isMedia;
    if (isMedia) {
      const currentMask = selectedEntry.clipMask || "none";
      refs.mediaMaskToolbar.querySelectorAll(".mask-opt-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mask === currentMask);
      });
    }
  }

  const hasText = refs.textToolbar && !refs.textToolbar.hidden;
  const hasShape = refs.shapeToolbar && !refs.shapeToolbar.hidden;
  const hasEffects = refs.effectsToolbar && !refs.effectsToolbar.hidden;
  const hasVideo = refs.videoToolbar && !refs.videoToolbar.hidden;
  const hasMediaMask = refs.mediaMaskToolbar && !refs.mediaMaskToolbar.hidden;
  const hasBrush = refs.brushToolbar && !refs.brushToolbar.hidden;
  const hasEraser = refs.eraserToolbar && !refs.eraserToolbar.hidden;
  const hasShapeOpen = refs.shapesPanel && !refs.shapesPanel.hidden;

  const hasActiveInspectors = hasBrush || hasEraser || hasText || hasShape || hasEffects || hasVideo || hasMediaMask;
  const shouldShowShelf = hasActiveInspectors || hasShapeOpen;

  contextualShelf.hidden = !shouldShowShelf;
  contextualShelf.classList.toggle("popover-only", !hasActiveInspectors && hasShapeOpen);
}

export function setTool(next) {
  state.tool = next;
  document.querySelectorAll(".tool, .tool-btn").forEach((t) => {
    t.classList.toggle("active", t.id === "tool-" + next || t.dataset.tool === next);
  });
  if (state.tool !== "select") {
    deselect();
    if (refs.shapesPanel && !refs.shapesPanel.hidden) toggleShapesPanel(false);
    if (refs.babaPanel && !refs.babaPanel.hidden) toggleBabaPanel(false);
  }
  updateContextualShelf();
}

let shapesCloseTimer = null;

export function closeShapesPanel() {
  const panel = refs.shapesPanel || byId("shapes-panel");
  const toolBtn = refs.toolShapes || byId("tool-shapes");
  if (panel) {
    panel.classList.remove("open");
    window.clearTimeout(shapesCloseTimer);
    shapesCloseTimer = window.setTimeout(() => {
      panel.classList.add("hidden");
      panel.hidden = true;
      updateContextualShelf();
    }, 260);
  }
  if (toolBtn) toolBtn.classList.remove("active");
}

export function toggleShapesPanel(show) {
  const panel = refs.shapesPanel || byId("shapes-panel");
  if (!panel) return;
  const isCurrentlyOpen = !panel.hidden && !panel.classList.contains("hidden");
  const open = show === undefined ? !isCurrentlyOpen : !!show;
  if (!open) {
    closeShapesPanel();
    return;
  }
  window.clearTimeout(shapesCloseTimer);
  panel.hidden = false;
  panel.classList.remove("hidden");
  requestAnimationFrame(() => {
    panel.classList.add("open");
  });
  if (refs.toolShapes) refs.toolShapes.classList.add("active");
  if (refs.babaPanel && (!refs.babaPanel.hidden || refs.babaPanel.classList.contains("open"))) closeBabaPanel();
  toggleLayersPanel(false);
  updateContextualShelf();
}

export function closeBabaPanel() {
  const panel = refs.babaPanel || byId("baba-panel");
  const scrim = refs.layersScrim || byId("layers-scrim");
  const toolBtn = refs.toolStickers || byId("tool-stickers");
  if (panel) {
    panel.classList.remove("open");
    panel.classList.add("hidden");
    panel.hidden = true;
  }
  if (scrim) {
    scrim.classList.remove("open");
    scrim.classList.add("hidden");
    scrim.hidden = true;
  }
  if (toolBtn) toolBtn.classList.remove("active");
}

export function openShapesPanel() {
  toggleShapesPanel(true);
}

export function openBabaPanel() {
  toggleBabaPanel(true);
}

export function toggleBabaPanel(show) {
  const panel = refs.babaPanel || byId("baba-panel");
  if (!panel) return;
  const isCurrentlyOpen = !panel.hidden && !panel.classList.contains("hidden");
  const open = show === undefined ? !isCurrentlyOpen : !!show;
  if (!open) {
    closeBabaPanel();
    return;
  }
  panel.hidden = false;
  panel.classList.remove("hidden");
  panel.classList.add("open");
  if (refs.toolStickers) refs.toolStickers.classList.add("active");
  if (refs.layersScrim) {
    if (window.innerWidth <= 640) {
      refs.layersScrim.classList.remove("hidden");
      refs.layersScrim.classList.add("open");
      refs.layersScrim.hidden = false;
    }
  }
  if (refs.shapesPanel && (!refs.shapesPanel.hidden || refs.shapesPanel.classList.contains("open"))) closeShapesPanel();
  toggleLayersPanel(false);
  loadBabaCatalog();
  loadBabaVault();
}

export function toggleLayersPanel(show) {
  const panel = refs.layersPanel || byId("layers-panel");
  if (!panel) return;
  const isCurrentlyOpen = panel.classList.contains("open");
  const open = show === undefined ? !isCurrentlyOpen : !!show;
  panel.classList.toggle("open", open);
  if (refs.layersScrim) {
    const isBabaOpenOnMobile = window.innerWidth <= 640 && refs.babaPanel && !refs.babaPanel.hidden;
    const scrimActive = open || isBabaOpenOnMobile;
    refs.layersScrim.classList.toggle("open", scrimActive);
    refs.layersScrim.hidden = !scrimActive;
  }
  if (refs.btnToggleLayers) {
    refs.btnToggleLayers.classList.toggle("active", open);
  }
  if (open) {
    if (refs.shapesPanel && !refs.shapesPanel.hidden) toggleShapesPanel(false);
    if (refs.babaPanel && !refs.babaPanel.hidden) toggleBabaPanel(false);
  }
  setTimeout(fitStage, 50);
}

export function dismissDrawers(e) {
  if (e && e.cancelable) e.preventDefault();
  state.drawerJustDismissed = true;
  toggleLayersPanel(false);
  toggleBabaPanel(false);
  closeShapesPanel();
  closeAudioPopover();
}
