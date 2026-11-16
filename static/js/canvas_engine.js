// iyou_draw Canvas Engine — Native ES Module Orchestrator

import { refs } from "./engine/dom.js";
import { state, initStudioStateFromDOM, AUTOSAVE_KEY } from "./engine/state.js";
import { initStage, applyCanvasSize, setRatioButtons, fitStage } from "./engine/viewport.js";
import { initTransformer, hideZOrderChips } from "./engine/transformer.js";
import { setActiveColor, setActiveOpacity, setBrushStyle, renderRecentColors } from "./engine/drawing.js";
import { initBabaDrawerTab, addStickerNode, bakeToSticker } from "./engine/baba.js";
import { updateExportDurationHint } from "./engine/export.js";
import { evaluateMobileStoryPosture, setDockSide, setDockCollapsed, readStoredDockSide, initDockGestures } from "./engine/story_mode.js";
import { updateContextualShelf } from "./engine/contextual_shelf.js";
import { loadProject, restoreAutosaveDraft, seedHistory, writeAutosaveDraft, copySelectedNode, pasteClipboard, duplicateSelectedNode } from "./engine/history.js";
import { mergeDown } from "./engine/layers.js";
import { applyLayerClipMask } from "./engine/clipping.js";
import { bindStageEvents, bindWorkspaceGestures, bindStudioToolbar } from "./engine/gestures.js";
import { initAudioUI } from "./engine/audio.js";
import { initEffectsToolbar } from "./engine/effects.js";

// Preserve Global Hooks for tests, console access, and backwards compatibility
window.PROJECT_ID = state.projectId;
window.spawnSticker = addStickerNode;
window.__canvasClipboard = () => state.clipboardNode;
window.__copySelectedNode = copySelectedNode;
window.__pasteClipboard = pasteClipboard;
window.__duplicateSelectedNode = duplicateSelectedNode;
window.__mergeDown = mergeDown;
window.__bakeToSticker = bakeToSticker;
window.__applyLayerClipMask = applyLayerClipMask;
window.applyLayerClipMask = applyLayerClipMask;

export function boot() {
  initStudioStateFromDOM();
  window.PROJECT_ID = state.projectId;

  initStage();
  initTransformer();

  bindStageEvents();
  bindWorkspaceGestures();
  bindStudioToolbar();
  initDockGestures();

  applyCanvasSize(state.canvasW, state.canvasH);
  setRatioButtons();
  evaluateMobileStoryPosture();
  fitStage();
  updateContextualShelf();
  setDockSide(readStoredDockSide(), false);
  setDockCollapsed(false);
  hideZOrderChips();
  updateExportDurationHint();

  if (refs.brushSizeLabel) refs.brushSizeLabel.textContent = String(state.activeBrushSize);
  setActiveColor(state.activeColor);
  setActiveOpacity(state.activeOpacity);
  setBrushStyle("standard");
  renderRecentColors();
  initBabaDrawerTab();
  initAudioUI();
  initEffectsToolbar();

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("new") === "true") {
    try { localStorage.removeItem(AUTOSAVE_KEY); } catch (e) {}
  }
  if (state.projectId) {
    loadProject();
  } else {
    restoreAutosaveDraft();
  }
  seedHistory();

  window.addEventListener("beforeunload", writeAutosaveDraft);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
