// Pointer gestures (Pan, Pinch-to-zoom), Keyboard shortcuts, and Toolbar wiring

import { refs, byId } from "./dom.js";
import { state, clamp, PRESETS, FONTS } from "./state.js";
import { stagePointer, fitStage, centerStage, zoomBy, applyRatio, applyCanvasSize, setRatioButtons } from "./viewport.js";
import { selectNode, deselect, isTransformerChrome, nudgeSelectionZOrder, scheduleZOrderChips, onTransformerPointerUp } from "./transformer.js";
import { startDraw, moveDraw, endDraw, cancelDraw, setActiveColor, setActiveOpacity, setBrushStyle } from "./drawing.js";
import { handleBucketClick, handleEyedropperClick, activateEyedropper } from "./bucket.js";
import { addTextTool, makeEditableText, startTextEdit, entryText, layoutPill, selectedTextEntry, syncFontFamilySelect, showTextToolbar, applyTextStyle, enablePill, disablePill } from "./typography.js";
import { addShape, applyShapeStyle } from "./shapes.js";
import { applyImageEffects, selectedImageEntry } from "./effects.js";
import { selectedVideoEntry, showVideoToolbar, openVideoModePrompt, closeVideoModePrompt, commitVideoMode } from "./video.js";
import { applyLayerClipMask } from "./clipping.js";
import { addSticker, addImageFromFile, babaVault, loadBabaVault, switchBabaTab, closeStickerForgeModal, bakeToSticker } from "./baba.js";
import { clearCanvas, removeEntry, nodeIdFor, mergeDown } from "./layers.js";
import { undo, redo, pushHistory, scheduleAutosave, copySelectedNode, pasteClipboard, duplicateSelectedNode, saveProject } from "./history.js";
import { exportJson, exportPng, exportAnimatedLoop, openNip94Modal, closeNip94Modal, copyNip94Json, openExportModal, closeExportModal, dispatchExportFile, showExportBadge, hideExportBadge, handleShareLink } from "./export.js";
import { setTool, toggleShapesPanel, closeShapesPanel, toggleBabaPanel, closeBabaPanel, toggleLayersPanel, dismissDrawers } from "./contextual_shelf.js";
import { toggleStoryMode, isStoryMode, isDockCollapsed, suppressDockDismiss, evaluateMobileStoryPosture } from "./story_mode.js";

export function updateCursor() {
  const ws = refs.workspace;
  const stageContainer = state.stage ? state.stage.container() : null;
  if (state.isPanning) {
    if (ws) ws.style.cursor = "grabbing";
    if (stageContainer) stageContainer.style.cursor = "grabbing";
  } else if (state.isSpaceDown) {
    if (ws) ws.style.cursor = "grab";
    if (stageContainer) stageContainer.style.cursor = "grab";
  } else {
    if (ws) ws.style.cursor = "";
    if (stageContainer) stageContainer.style.cursor = "";
  }
}

export function onStageClick() {
  if (state.drawerJustDismissed) {
    state.drawerJustDismissed = false;
    return;
  }
  if (state.gestureJustFinished) {
    state.gestureJustFinished = false;
    return;
  }
  if (state.gestureState !== "idle") return;

  if (state.tool === "bucket") {
    handleBucketClick();
    return;
  }
  if (state.tool === "eyedropper") {
    handleEyedropperClick();
    return;
  }
  if (state.tool !== "select") return;
  const rawPos = state.stage.getPointerPosition();
  const shape = rawPos ? state.stage.getIntersection(rawPos) : null;

  if (isTransformerChrome(shape)) return;

  if (shape && shape !== state.transformer && shape !== state.backgroundNode) {
    const id = nodeIdFor(shape);
    if (id) selectNode(id);
  } else {
    deselect();
  }
}

export function onStageDblClick() {
  const rawPos = state.stage.getPointerPosition();
  const shape = rawPos ? state.stage.getIntersection(rawPos) : null;

  if (isTransformerChrome(shape)) return;

  if (shape) {
    const id = nodeIdFor(shape);
    const entry = id && state.layerMap.get(id);
    if (entry && !entry.locked && entry.type === "text") {
      selectNode(id);
      startTextEdit(entry);
      return;
    }
  }
  if (!shape || shape === state.backgroundNode) {
    fitStage();
    centerStage();
    return;
  }
  if (state.tool === "select") {
    const pos = stagePointer();
    if (pos) makeEditableText("New text", pos.x, pos.y);
  }
}

export function bindStageEvents() {
  const stage = state.stage;
  if (!stage) return;

  stage.on("pointerdown", (e) => {
    const rawPos = stage.getPointerPosition();
    if (!rawPos) return;

    let didDismiss = false;
    if (refs.babaPanel && (refs.babaPanel.classList.contains("open") || (!refs.babaPanel.hidden && !refs.babaPanel.classList.contains("hidden")))) {
      closeBabaPanel();
      didDismiss = true;
    }
    if (refs.shapesPanel && (refs.shapesPanel.classList.contains("open") || (!refs.shapesPanel.hidden && !refs.shapesPanel.classList.contains("hidden")))) {
      closeShapesPanel();
      didDismiss = true;
    }

    if (didDismiss) {
      state.drawerJustDismissed = true;
      if (e.evt && e.evt.preventDefault) e.evt.preventDefault();
      if (e.evt && e.evt.stopPropagation) e.evt.stopPropagation();
      return;
    }

    if (state.isSpaceDown || (e.evt && e.evt.button === 1) || state.touchState.active) {
      return;
    }

    const activeTool = state.tool;
    const pos = stagePointer(rawPos);
    if (!pos) return;

    if (activeTool === 'brush' || activeTool === 'eraser') {
      if (e.evt && e.evt.preventDefault) {
        e.evt.preventDefault();
      }
      startDraw(pos);
      return;
    }

    if (activeTool === 'select') {
      const bgRect = state.backgroundNode;
      const shape = stage.getIntersection(rawPos);

      if (isTransformerChrome(shape)) return;

      if (!shape || shape === stage || shape === bgRect) {
        deselect();
        return;
      }
      let targetNode = shape;
      while (targetNode && targetNode.parent && targetNode.parent !== state.layer) {
        targetNode = targetNode.parent;
      }
      if (targetNode) {
        const foundEntry = state.layers.find((l) => l.node === targetNode || l.id === (typeof targetNode.id === 'function' ? targetNode.id() : null));
        if (foundEntry && !foundEntry.locked) {
          selectNode(foundEntry.id);
          if (typeof foundEntry.node.draggable === 'function') foundEntry.node.draggable(true);
        }
      }
    }
  });

  stage.on("pointermove", () => {
    if (state.tool === "brush" || state.tool === "eraser") moveDraw();
  });

  stage.on("pointerup", (e) => {
    if (state.tool === "brush" || state.tool === "eraser") endDraw();
    onTransformerPointerUp(e);
  });

  window.addEventListener("pointerup", () => {
    if (state.drawing) endDraw();
  });

  window.addEventListener("pointercancel", () => {
    if (state.drawing) endDraw();
  });

  window.addEventListener("mouseup", () => {
    if (state.drawing) endDraw();
  });

  stage.on("click tap", onStageClick);
  stage.on("dblclick dbltap", onStageDblClick);

  stage.on("dragend", scheduleAutosave);
  stage.on("transformend", scheduleAutosave);
  stage.on("dragmove dragend transformend", suppressDockDismiss);
  stage.on("dragmove transform", scheduleZOrderChips);
}

function touchDistance(t0, t1) {
  return Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
}

function touchMidpoint(t0, t1) {
  return { x: (t0.clientX + t1.clientX) / 2, y: (t0.clientY + t1.clientY) / 2 };
}

export function bindWorkspaceGestures() {
  const ws = refs.workspace;
  if (!ws) return;

  ws.addEventListener("scroll", scheduleZOrderChips);

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.key === " ") {
      const activeEl = document.activeElement;
      if (activeEl) {
        const tag = activeEl.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || activeEl.isContentEditable) {
          return;
        }
      }
      if (!state.isSpaceDown) {
        state.isSpaceDown = true;
        updateCursor();
      }
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.key === " ") {
      state.isSpaceDown = false;
      updateCursor();
    }
  });

  ws.addEventListener("mousedown", (e) => {
    if (state.isSpaceDown || e.button === 1) {
      e.preventDefault();
      state.isPanning = true;
      state.gestureState = "panning";
      state.panStartX = e.clientX;
      state.panStartY = e.clientY;
      updateCursor();
    }
  });

  window.addEventListener("mousemove", (e) => {
    if (state.isPanning) {
      suppressDockDismiss();
      const dx = e.clientX - state.panStartX;
      const dy = e.clientY - state.panStartY;
      ws.scrollLeft -= dx;
      ws.scrollTop -= dy;
      state.panStartX = e.clientX;
      state.panStartY = e.clientY;
    }
  });

  window.addEventListener("mouseup", () => {
    if (state.isPanning) {
      state.isPanning = false;
      state.gestureJustFinished = true;
      state.gestureState = "idle";
      updateCursor();
    }
  });

  ws.addEventListener("touchstart", (e) => {
    if (e.touches.length >= 2) {
      state.touchState.active = true;
      state.gestureState = "pinching";
      cancelDraw();
      try {
        if (window.Konva && window.Konva.DD && window.Konva.DD.isDragging) {
          window.Konva.DD._endDragBefore(e);
        }
        if (state.transformer && typeof state.transformer.stopDrag === 'function') {
          state.transformer.stopDrag();
        }
      } catch (err) {}
      e.preventDefault();

      const dist = touchDistance(e.touches[0], e.touches[1]);
      const mid = touchMidpoint(e.touches[0], e.touches[1]);
      state.touchState.dist = dist;
      state.touchState.center = mid;
      state.touchState.midX = mid.x;
      state.touchState.midY = mid.y;
    } else {
      state.touchState.active = false;
    }
  }, { passive: false });

  ws.addEventListener("touchmove", (e) => {
    if (e.touches.length >= 2) {
      e.preventDefault();
      state.gestureState = "pinching";
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const newDist = touchDistance(t0, t1);
      const newMid = touchMidpoint(t0, t1);
      const newMidX = newMid.x;
      const newMidY = newMid.y;

      const dx = newMidX - state.touchState.midX;
      const dy = newMidY - state.touchState.midY;
      ws.scrollLeft -= dx;
      ws.scrollTop -= dy;

      if (state.touchState.dist > 0 && newDist > 0) {
        const factor = newDist / state.touchState.dist;
        if (Math.abs(factor - 1) > 0.005) {
          zoomBy(factor, { clientX: newMidX, clientY: newMidY });
        }
      }

      state.touchState.dist = newDist;
      state.touchState.center = newMid;
      state.touchState.midX = newMidX;
      state.touchState.midY = newMidY;
    }
  }, { passive: false });

  let lastWorkspaceTapTime = 0;
  ws.addEventListener("touchend", (e) => {
    if (e.touches && e.touches.length === 0) {
      const now = Date.now();
      if (now - lastWorkspaceTapTime < 300) {
        const rawPos = state.stage ? state.stage.getPointerPosition() : null;
        const shape = rawPos ? state.stage.getIntersection(rawPos) : null;
        const stageContainer = state.stage ? state.stage.container() : null;
        const isTargetEmpty = !shape || shape === state.backgroundNode || e.target === ws || e.target === refs.host || e.target === stageContainer;
        if (isTargetEmpty) {
          fitStage();
          centerStage();
        }
      }
      lastWorkspaceTapTime = now;
    }
    if (e.touches.length < 2) {
      if (state.touchState.active) {
        state.gestureJustFinished = true;
        state.gestureState = "idle";
      }
      state.touchState.active = false;
    }
  });

  ws.addEventListener("dblclick", (e) => {
    const stageContainer = state.stage ? state.stage.container() : null;
    if (e.target === ws || e.target === refs.host || e.target === stageContainer) {
      fitStage();
      centerStage();
    }
  });

  ws.addEventListener("touchcancel", () => {
    state.touchState.active = false;
    state.gestureState = "idle";
  });

  ws.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    zoomBy(factor, { clientX: e.clientX, clientY: e.clientY });
  }, { passive: false });

  ws.addEventListener("dragover", (e) => {
    e.preventDefault();
    ws.classList.add("dragging");
  });

  ws.addEventListener("dragleave", (e) => {
    if (!ws.contains(e.relatedTarget)) ws.classList.remove("dragging");
  });

  ws.addEventListener("drop", (e) => {
    e.preventDefault();
    ws.classList.remove("dragging");
    const stickerJson = e.dataTransfer.getData("application/json");
    if (stickerJson) {
      try {
        const stickerData = JSON.parse(stickerJson);
        if (stickerData && (stickerData.src || stickerData.fallbackSrc || stickerData.dataUrl)) {
          const hr = refs.host.getBoundingClientRect();
          const pos = {
            x: (e.clientX - hr.left - state.stage.x()) / state.stage.scaleX(),
            y: (e.clientY - hr.top - state.stage.y()) / state.stage.scaleY(),
          };
          window.spawnSticker(stickerData, pos);
          return;
        }
      } catch (err) {}
    }
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (file.type.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name || "")) {
      openVideoModePrompt(file);
      return;
    }
    if (!file.type.startsWith("image/")) return;
    const hr = refs.host.getBoundingClientRect();
    const pos = {
      x: (e.clientX - hr.left - state.stage.x()) / state.stage.scaleX(),
      y: (e.clientY - hr.top - state.stage.y()) / state.stage.scaleY(),
    };
    addImageFromFile(file, pos);
  });
}

export function bindStudioToolbar() {
  const r = refs;

  const btnZoomIn = byId("zoom-in") || byId("btn-zoom-in");
  if (btnZoomIn) btnZoomIn.addEventListener("click", () => { zoomBy(1.2); });
  const btnZoomOut = byId("zoom-out") || byId("btn-zoom-out");
  if (btnZoomOut) btnZoomOut.addEventListener("click", () => { zoomBy(1 / 1.2); });
  const btnZoomFit = byId("zoom-fit") || byId("btn-zoom-fit") || byId("btn-fit");
  if (btnZoomFit) btnZoomFit.addEventListener("click", fitStage);

  if (r.undoBtn) r.undoBtn.addEventListener("click", undo);
  if (r.redoBtn) r.redoBtn.addEventListener("click", redo);

  if (r.textFontFamily) {
    r.textFontFamily.addEventListener("change", () => {
      const selectedFont = r.textFontFamily.value;
      state.appState.activeFontFamily = selectedFont;
      const entry = selectedTextEntry();
      if (entry) {
        const node = entryText(entry);
        if (node && typeof node.fontFamily === "function") node.fontFamily(selectedFont);
        if (entry.node && typeof entry.node.fontFamily === "function") entry.node.fontFamily(selectedFont);
        if (entry.node && entry.node.pillRect) layoutPill(entry.node);
        state.stage.batchDraw();
        state.layer.batchDraw();
        pushHistory();
      }
    });
  } else if (r.ttFont) {
    r.ttFont.addEventListener("change", () => {
      const selectedFont = FONTS[r.ttFont.value] || r.ttFont.value || FONTS.sans;
      state.appState.activeFontFamily = selectedFont;
      syncFontFamilySelect(selectedFont);
      const entry = selectedTextEntry();
      if (entry) {
        const node = entryText(entry);
        if (node && typeof node.fontFamily === "function") node.fontFamily(selectedFont);
        if (entry.node && typeof entry.node.fontFamily === "function") entry.node.fontFamily(selectedFont);
        if (entry.node && entry.node.pillRect) layoutPill(entry.node);
        state.stage.batchDraw();
        state.layer.batchDraw();
        pushHistory();
      }
    });
  }

  if (r.ttSizeRange) {
    r.ttSizeRange.addEventListener("input", () => {
      if (r.ttSizeNum) r.ttSizeNum.value = r.ttSizeRange.value;
      applyTextStyle({ fontSize: parseInt(r.ttSizeRange.value, 10) || 64 });
    });
    r.ttSizeRange.addEventListener("change", () => {
      const v = parseInt(r.ttSizeRange.value, 10) || 64;
      if (r.ttSizeNum) r.ttSizeNum.value = v;
      pushHistory();
    });
  }
  if (r.ttSizeNum) {
    r.ttSizeNum.addEventListener("change", () => {
      const v = clamp(parseInt(r.ttSizeNum.value, 10) || 64, 8, 600);
      if (r.ttSizeRange) r.ttSizeRange.value = v;
      r.ttSizeNum.value = v;
      applyTextStyle({ fontSize: v });
      pushHistory();
    });
  }

  if (r.ttFill) {
    r.ttFill.addEventListener("input", () => { applyTextStyle({ fill: r.ttFill.value }); });
    r.ttFill.addEventListener("change", () => { pushHistory(); });
  }

  if (r.ttStroke) {
    r.ttStroke.addEventListener("input", () => { applyTextStyle({ stroke: r.ttStroke.value }); });
    r.ttStroke.addEventListener("change", () => { pushHistory(); });
  }

  if (r.ttStrokeWidth) {
    r.ttStrokeWidth.addEventListener("change", () => {
      const v = clamp(parseInt(r.ttStrokeWidth.value, 10) || 0, 0, 30);
      r.ttStrokeWidth.value = v;
      applyTextStyle({ strokeWidth: v });
      pushHistory();
    });
  }

  if (r.ttPill) {
    r.ttPill.addEventListener("change", () => {
      const entry = selectedTextEntry();
      if (!entry) return;
      if (r.ttPill.checked) {
        enablePill(entry);
        if (r.ttPillColor && r.ttPillColor.value) applyTextStyle({ bgFill: r.ttPillColor.value });
      } else {
        disablePill(entry);
      }
      showTextToolbar(entry);
      pushHistory();
    });
  }

  if (r.ttPillColor) {
    r.ttPillColor.addEventListener("input", () => { applyTextStyle({ bgFill: r.ttPillColor.value }); });
    r.ttPillColor.addEventListener("change", () => { pushHistory(); });
  }

  if (r.ttShadow) {
    r.ttShadow.addEventListener("change", () => {
      if (r.ttShadowControls) r.ttShadowControls.hidden = !r.ttShadow.checked;
      const entry = selectedTextEntry();
      if (!entry) return;
      if (r.ttShadow.checked) {
        applyTextStyle({
          shadowColor: r.ttShadowColor ? r.ttShadowColor.value : "#000000",
          shadowOffsetX: parseInt(r.ttShadowX ? r.ttShadowX.value : 0, 10) || 0,
          shadowOffsetY: parseInt(r.ttShadowY ? r.ttShadowY.value : 0, 10) || 0,
          shadowBlur: parseInt(r.ttShadowBlur ? r.ttShadowBlur.value : 0, 10) || 0
        });
      } else {
        applyTextStyle({ shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0 });
      }
      pushHistory();
    });
  }

  if (r.ttShadowX) r.ttShadowX.addEventListener("change", () => { applyTextStyle({ shadowOffsetX: parseInt(r.ttShadowX.value, 10) || 0 }); pushHistory(); });
  if (r.ttShadowY) r.ttShadowY.addEventListener("change", () => { applyTextStyle({ shadowOffsetY: parseInt(r.ttShadowY.value, 10) || 0 }); pushHistory(); });
  if (r.ttShadowBlur) r.ttShadowBlur.addEventListener("change", () => { applyTextStyle({ shadowBlur: parseInt(r.ttShadowBlur.value, 10) || 0 }); pushHistory(); });
  if (r.ttShadowColor) {
    r.ttShadowColor.addEventListener("input", () => { applyTextStyle({ shadowColor: r.ttShadowColor.value }); });
    r.ttShadowColor.addEventListener("change", () => { pushHistory(); });
  }

  if (r.shapeToolbar) {
    if (r.stFill) {
      r.stFill.addEventListener("input", () => { applyShapeStyle({ fill: r.stFill.value }); });
      r.stFill.addEventListener("change", () => { pushHistory(); });
    }
    if (r.stStroke) {
      r.stStroke.addEventListener("input", () => { applyShapeStyle({ stroke: r.stStroke.value }); });
      r.stStroke.addEventListener("change", () => { pushHistory(); });
    }
    if (r.stStrokeWidth) {
      r.stStrokeWidth.addEventListener("change", () => {
        const v = clamp(parseInt(r.stStrokeWidth.value, 10) || 0, 0, 30);
        r.stStrokeWidth.value = v;
        applyShapeStyle({ strokeWidth: v });
        pushHistory();
      });
    }
  }

  if (r.effectsToolbar) {
    if (r.efBrightness) {
      r.efBrightness.addEventListener("input", () => {
        if (r.efBrightnessLabel) r.efBrightnessLabel.textContent = r.efBrightness.value;
        applyImageEffects();
      });
      r.efBrightness.addEventListener("change", () => { pushHistory(); });
    }
    if (r.efContrast) {
      r.efContrast.addEventListener("input", () => {
        if (r.efContrastLabel) r.efContrastLabel.textContent = r.efContrast.value;
        applyImageEffects();
      });
      r.efContrast.addEventListener("change", () => { pushHistory(); });
    }
    if (r.efBlur) {
      r.efBlur.addEventListener("input", () => {
        if (r.efBlurLabel) r.efBlurLabel.textContent = r.efBlur.value;
        applyImageEffects();
      });
      r.efBlur.addEventListener("change", () => { pushHistory(); });
    }
    if (r.efGrayscale) {
      r.efGrayscale.addEventListener("change", () => {
        applyImageEffects();
        pushHistory();
      });
    }
    if (r.efBlend) {
      r.efBlend.addEventListener("change", () => {
        const entry = selectedImageEntry();
        if (!entry) return;
        entry.node.globalCompositeOperation(r.efBlend.value || "source-over");
        state.layer.batchDraw();
        pushHistory();
      });
    }
  }

  if (r.videoToolbar) {
    if (r.vtPlay) {
      r.vtPlay.addEventListener("click", () => {
        const entry = selectedVideoEntry();
        if (!entry || !entry.video) return;
        if (entry.video.paused || entry.video.ended) {
          entry.video.play().catch(() => {});
        } else {
          entry.video.pause();
        }
        showVideoToolbar(entry);
      });
    }
    if (r.vtMute) {
      r.vtMute.addEventListener("click", () => {
        const entry = selectedVideoEntry();
        if (!entry || !entry.video) return;
        entry.video.muted = !entry.video.muted;
        entry.muted = entry.video.muted;
        showVideoToolbar(entry);
        pushHistory();
      });
    }
    if (r.vtReplace) {
      r.vtReplace.addEventListener("click", () => {
        const entry = selectedVideoEntry();
        if (!entry || !r.videoFileInput) return;
        r.videoFileInput.dataset.replaceId = entry.id;
        r.videoFileInput.click();
      });
    }
  }

  if (r.mediaMaskToolbar) {
    r.mediaMaskToolbar.querySelectorAll(".mask-opt-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = state.selectedId ? state.layerMap.get(state.selectedId) : null;
        if (!entry) return;
        const maskType = btn.dataset.mask || "none";
        applyLayerClipMask(entry, maskType);
        r.mediaMaskToolbar.querySelectorAll(".mask-opt-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        pushHistory();
      });
    });
  }

  const btnClear = byId("btn-clear");
  if (btnClear) {
    btnClear.addEventListener("click", () => {
      if (state.layers.length && window.confirm("Clear the entire canvas?")) clearCanvas();
    });
  }

  const btnSave = byId("btn-save");
  if (btnSave) btnSave.addEventListener("click", saveProject);
  const btnExportJson = byId("btn-export-json");
  if (btnExportJson) btnExportJson.addEventListener("click", exportJson);
  const btnExportPng = byId("btn-export-png");
  if (btnExportPng) btnExportPng.addEventListener("click", exportPng);
  const btnExportWebm = byId("btn-export-webm");
  if (btnExportWebm) {
    btnExportWebm.addEventListener("click", () => {
      exportAnimatedLoop(r.exportDurationSelect ? r.exportDurationSelect.value : "auto");
    });
  }

  if (r.btnOpenExport) r.btnOpenExport.addEventListener("click", openExportModal);
  if (r.btnCloseExport) r.btnCloseExport.addEventListener("click", closeExportModal);
  if (r.exportModal) {
    r.exportModal.addEventListener("click", (e) => {
      if (e.target === r.exportModal) closeExportModal();
    });
  }

  if (r.btnShareLink) r.btnShareLink.addEventListener("click", handleShareLink);

  if (r.btnNip94) r.btnNip94.addEventListener("click", openNip94Modal);
  if (r.nip94Close) r.nip94Close.addEventListener("click", closeNip94Modal);
  if (r.nip94Copy) r.nip94Copy.addEventListener("click", copyNip94Json);
  if (r.nip94Modal) {
    r.nip94Modal.addEventListener("click", (e) => {
      if (e.target === r.nip94Modal) closeNip94Modal();
    });
  }

  if (r.toolSelect) r.toolSelect.addEventListener("click", () => { setTool("select"); });
  if (r.toolBrush) r.toolBrush.addEventListener("click", () => { setTool("brush"); });
  if (r.toolEraser) r.toolEraser.addEventListener("click", () => { setTool("eraser"); });
  if (r.toolBucket) r.toolBucket.addEventListener("click", () => { setTool("bucket"); });
  if (r.toolEyedropper) r.toolEyedropper.addEventListener("click", activateEyedropper);

  if (r.toolText) {
    r.toolText.onclick = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      setTool("select");
      addTextTool();
    };
  }

  if (r.toolShapes) {
    r.toolShapes.onclick = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      toggleShapesPanel(true);
    };
  }

  if (r.shapesPanel) {
    r.shapesPanel.addEventListener("click", (e) => {
      const shapeBtn = e.target.closest("[data-shape]");
      if (shapeBtn) {
        addShape(shapeBtn.dataset.shape);
        toggleShapesPanel(false);
        return;
      }
      const stickerBtn = e.target.closest("[data-sticker]");
      if (stickerBtn) {
        addSticker(stickerBtn.dataset.sticker);
        toggleShapesPanel(false);
      }
    });

    document.addEventListener("click", (e) => {
      if (r.shapesPanel.hidden || r.shapesPanel.classList.contains("hidden")) return;
      if (e.target === r.toolShapes || (r.toolShapes && r.toolShapes.contains(e.target))) return;
      if (r.shapesCloseBtn && (e.target === r.shapesCloseBtn || r.shapesCloseBtn.contains(e.target))) return;
      if (!r.shapesPanel.contains(e.target)) closeShapesPanel();
    });

    if (r.shapesCloseBtn) {
      r.shapesCloseBtn.onclick = (e) => {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        closeShapesPanel();
      };
    }
  }

  if (r.toolStickers) {
    r.toolStickers.onclick = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      toggleBabaPanel(true);
    };
  }

  if (r.babaCloseBtn) {
    r.babaCloseBtn.onclick = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      closeBabaPanel();
    };
  }

  if (r.babaPanel) {
    document.addEventListener("click", (e) => {
      if (r.babaPanel.hidden || r.babaPanel.classList.contains("hidden")) return;
      if (e.target === r.toolStickers || (r.toolStickers && r.toolStickers.contains(e.target))) return;
      if (r.babaCloseBtn && (e.target === r.babaCloseBtn || r.babaCloseBtn.contains(e.target))) return;
      if (!r.babaPanel.contains(e.target)) closeBabaPanel();
    });

    const tabEssentials = byId("baba-tab-essentials");
    const tabVolumes = byId("baba-tab-volumes");
    const tabDrawer = byId("baba-tab-drawer");
    const tabVault = byId("baba-tab-vault");
    if (tabEssentials) tabEssentials.addEventListener("click", () => { switchBabaTab("essentials"); });
    if (tabVolumes) tabVolumes.addEventListener("click", () => { switchBabaTab("volumes"); });
    if (tabDrawer) tabDrawer.addEventListener("click", () => { switchBabaTab("drawer"); });
    if (tabVault) tabVault.addEventListener("click", () => { switchBabaTab("vault"); });
  }

  if (r.babaFileInput) {
    r.babaFileInput.addEventListener("change", () => {
      const file = r.babaFileInput.files[0];
      r.babaFileInput.value = "";
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function (evt) {
        const dataUrl = evt.target.result;
        const isGif = file.type === "image/gif";
        const isAnimated = isGif;
        const img = new Image();
        img.onload = function () {
          const item = {
            id: "custom_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
            name: file.name.replace(/\.[^/.]+$/, ""),
            dataUrl: dataUrl,
            width: img.naturalWidth || 200,
            height: img.naturalHeight || 200,
            mime: file.type || "image/png",
            isAnimated: isAnimated,
            createdAt: Date.now()
          };
          babaVault.put(item).then(() => {
            loadBabaVault();
          }).catch((err) => {
            console.error("Failed to store custom sticker in vault:", err);
          });
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  if (r.toolUpload && r.fileInput) {
    r.toolUpload.addEventListener("click", () => { r.fileInput.click(); });
  }

  if (r.toolVideo && r.videoFileInput) {
    r.toolVideo.addEventListener("click", () => { r.videoFileInput.click(); });
  }

  document.querySelectorAll(".quick-palette").forEach((palette) => {
    palette.addEventListener("click", (e) => {
      const sw = e.target.closest(".swatch");
      if (!sw) return;
      setActiveColor(sw.dataset.color);
      const sel = state.selectedId && state.layerMap.get(state.selectedId);
      if (sel && (sel.type === "text" || sel.type === "shape")) pushHistory();
    });
  });

  if (r.brushSizeInput) {
    r.brushSizeInput.addEventListener("input", () => {
      state.activeBrushSize = parseInt(r.brushSizeInput.value, 10) || 5;
      state.appState.brushSize = state.activeBrushSize;
      state.appState.activeBrushSize = state.activeBrushSize;
      if (r.brushSizeLabel) r.brushSizeLabel.textContent = String(state.activeBrushSize);
    });
  }

  document.querySelectorAll(".btn-brush-style").forEach((btn) => {
    btn.addEventListener("click", () => {
      setBrushStyle(btn.dataset.mode);
      if (state.tool !== "brush") {
        setTool("brush");
      }
    });
  });

  if (r.opacityInput) {
    r.opacityInput.addEventListener("input", () => {
      setActiveOpacity(parseInt(r.opacityInput.value, 10) / 100);
    });
    r.opacityInput.addEventListener("change", () => {
      const sel = state.selectedId && state.layerMap.get(state.selectedId);
      if (sel && (sel.type === "text" || sel.type === "shape" || sel.type === "line" || sel.type === "sticker" || sel.type === "image" || sel.type === "rainbow")) pushHistory();
    });
  }

  if (r.eraserSizeInput) {
    r.eraserSizeInput.addEventListener("input", () => {
      state.activeEraserSize = clamp(parseInt(r.eraserSizeInput.value, 10) || 24, 4, 100);
      if (r.eraserSizeLabel) r.eraserSizeLabel.textContent = String(state.activeEraserSize);
    });
  }

  if (r.eraserOpacityInput) {
    r.eraserOpacityInput.addEventListener("input", () => {
      state.activeEraserOpacity = clamp(parseInt(r.eraserOpacityInput.value, 10) / 100, 0.1, 1);
      if (r.eraserOpacityLabel) {
        r.eraserOpacityLabel.textContent = Math.round(state.activeEraserOpacity * 100) + "%";
      }
    });
  }

  if (r.fileInput) {
    r.fileInput.addEventListener("change", () => {
      const file = r.fileInput.files[0];
      if (file) addImageFromFile(file, null);
      r.fileInput.value = "";
    });
  }

  if (r.aspectSelect) {
    r.aspectSelect.addEventListener("change", () => {
      const val = r.aspectSelect.value;
      if (val === "custom") {
        if (r.customW) r.customW.value = state.canvasW;
        if (r.customH) r.customH.value = state.canvasH;
        state.aspectRatio = "custom";
        setRatioButtons();
        return;
      }
      const dims = PRESETS[val];
      if (dims) {
        applyRatio(val, dims[0], dims[1]);
      }
    });
  }

  if (r.ratioGroup) {
    r.ratioGroup.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-ratio");
      if (!btn) return;
      const ratio = btn.dataset.ratio;
      if (ratio === "custom") {
        if (r.customW) r.customW.value = state.canvasW;
        if (r.customH) r.customH.value = state.canvasH;
        state.aspectRatio = "custom";
        setRatioButtons();
        return;
      }
      const dims = PRESETS[ratio];
      if (dims) {
        applyRatio(ratio, dims[0], dims[1]);
      }
    });
  }

  const applyCustomBtn = byId("apply-custom");
  if (applyCustomBtn) {
    applyCustomBtn.addEventListener("click", () => {
      const w = clamp(parseInt(r.customW.value, 10) || 1080, 16, 8192);
      const h = clamp(parseInt(r.customH.value, 10) || 1080, 16, 8192);
      state.aspectRatio = "custom";
      applyCanvasSize(w, h);
      setRatioButtons();
      pushHistory();
    });
  }

  if (r.btnToggleLayers) {
    r.btnToggleLayers.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleLayersPanel();
    });
  }

  if (r.btnCloseLayers) {
    r.btnCloseLayers.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleLayersPanel(false);
    });
  }

  if (r.layersScrim) {
    r.layersScrim.addEventListener("click", dismissDrawers);
    r.layersScrim.addEventListener("pointerdown", dismissDrawers);
  }

  if (r.layersPanel) {
    document.addEventListener("click", (e) => {
      if (!r.layersPanel.classList.contains("open")) return;
      if (e.target === r.btnToggleLayers || (r.btnToggleLayers && r.btnToggleLayers.contains(e.target))) return;
      if (!r.layersPanel.contains(e.target)) toggleLayersPanel(false);
    });
  }

  // Z-order chips actions
  if (r.btnZOrderUp) {
    r.btnZOrderUp.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      nudgeSelectionZOrder("up");
    });
  }
  if (r.btnZOrderDown) {
    r.btnZOrderDown.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      nudgeSelectionZOrder("down");
    });
  }
  if (r.btnNodeLockRatio) {
    r.btnNodeLockRatio.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!state.selectedId) return;
      const entry = state.layerMap.get(state.selectedId) || state.layers.find((l) => l.id === state.selectedId);
      if (!entry) return;
      pushHistory();
      const wasLocked = (entry.lockAspectRatio !== false);
      entry.lockAspectRatio = !wasLocked;
      selectNode(entry.id);
      if (state.layer) state.layer.batchDraw();
      pushHistory();
    });
  }
  if (r.btnNodeMerge) {
    r.btnNodeMerge.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      mergeDown(state.selectedId);
    });
  }
  if (r.btnNodeBakeSticker) {
    r.btnNodeBakeSticker.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      bakeToSticker(state.selectedId);
    });
  }
  if (r.btnNodeDelete) {
    r.btnNodeDelete.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      if (state.selectedId) {
        const id = state.selectedId;
        removeEntry(id);
        deselect();
        if (state.layer) state.layer.batchDraw();
        pushHistory();
      }
    });
  }

  // Sticker Forge Modal
  if (r.btnCloseForgeModal) {
    r.btnCloseForgeModal.addEventListener("click", closeStickerForgeModal);
  }
  if (r.stickerForgeModal) {
    r.stickerForgeModal.addEventListener("click", (e) => {
      if (e.target === r.stickerForgeModal) closeStickerForgeModal();
    });
  }
  if (r.btnForgeDownload) {
    r.btnForgeDownload.addEventListener("click", (e) => {
      e.preventDefault();
      if (!state.currentForgeData) return;
      const title = (r.forgeStickerName && r.forgeStickerName.value.trim()) || "baba_sticker";
      const safeName = title.toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
      const fileName = "baba_sticker_" + safeName + "_" + Date.now() + ".png";
      dispatchExportFile(state.currentForgeData.blob, fileName, "image/png");
      showExportBadge("Sticker downloaded!");
      setTimeout(hideExportBadge, 3000);
    });
  }
  if (r.btnForgeVault) {
    r.btnForgeVault.addEventListener("click", (e) => {
      e.preventDefault();
      if (!state.currentForgeData) return;
      const title = (r.forgeStickerName && r.forgeStickerName.value.trim()) || "My Custom Sticker";
      const item = {
        id: "custom_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
        name: title,
        dataUrl: state.currentForgeData.dataUrl,
        width: state.currentForgeData.width,
        height: state.currentForgeData.height,
        mime: "image/png",
        isAnimated: false,
        createdAt: Date.now()
      };
      babaVault.put(item).then(() => {
        loadBabaVault();
        showExportBadge("Sticker saved to Baba Vault!");
        setTimeout(hideExportBadge, 3000);
        closeStickerForgeModal();
      }).catch((err) => {
        console.error("Failed to save to Baba vault:", err);
        showExportBadge("Failed to save to vault", true);
        setTimeout(hideExportBadge, 3000);
      });
    });
  }

  // Video Mode Modal
  if (r.videoModeModal) {
    r.videoModeModal.addEventListener("click", (e) => {
      if (e.target === r.videoModeModal) closeVideoModePrompt();
    });
  }
  if (r.btnCloseVideoMode) {
    r.btnCloseVideoMode.addEventListener("click", closeVideoModePrompt);
  }
  if (r.btnVideoBackground) {
    r.btnVideoBackground.addEventListener("click", () => { commitVideoMode(true); });
  }
  if (r.btnVideoFloating) {
    r.btnVideoFloating.addEventListener("click", () => { commitVideoMode(false); });
  }

  // Story Mode HUD buttons
  const btnStoryMode = byId("btn-story-mode");
  if (btnStoryMode) {
    btnStoryMode.addEventListener("click", () => {
      try { sessionStorage.removeItem("draw_story_mode_dismissed"); } catch (e) {}
      toggleStoryMode(true);
    });
  }
  const btnExit = byId("btn-exit-story-mode");
  if (btnExit) {
    const onExit = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      try { sessionStorage.setItem("draw_story_mode_dismissed", "true"); } catch (err) {}
      toggleStoryMode(false);
    };
    btnExit.onclick = onExit;
    btnExit.addEventListener("touchend", onExit, { passive: false });
  }
  const btnStoryUndo = byId("btn-story-undo");
  if (btnStoryUndo) {
    const onUndo = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } undo(); };
    btnStoryUndo.onclick = onUndo;
    btnStoryUndo.addEventListener("touchend", onUndo, { passive: false });
  }
  const btnStoryRedo = byId("btn-story-redo");
  if (btnStoryRedo) {
    const onRedo = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } redo(); };
    btnStoryRedo.onclick = onRedo;
    btnStoryRedo.addEventListener("touchend", onRedo, { passive: false });
  }
  const btnStorySave = byId("btn-story-save");
  if (btnStorySave) {
    const onSave = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } saveProject(); };
    btnStorySave.onclick = onSave;
    btnStorySave.addEventListener("touchend", onSave, { passive: false });
  }
  const btnStoryExport = byId("btn-story-export");
  if (btnStoryExport) {
    const onExport = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } openExportModal(); };
    btnStoryExport.onclick = onExport;
    btnStoryExport.addEventListener("touchend", onExport, { passive: false });
  }

  // Window resize & orientation change
  window.addEventListener("resize", scheduleZOrderChips);
  window.addEventListener("resize", () => {
    if (state.resizeRaf) cancelAnimationFrame(state.resizeRaf);
    state.resizeRaf = requestAnimationFrame(() => {
      handleResizeAndOrientation();
      fitStage();
    });
  });
  window.addEventListener("orientationchange", () => {
    handleResizeAndOrientation();
    fitStage();
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (isStoryMode()) {
        try { sessionStorage.setItem("draw_story_mode_dismissed", "true"); } catch (err) {}
        toggleStoryMode(false);
        return;
      }
      if (r.exportModal && !r.exportModal.hidden) {
        closeExportModal();
        return;
      }
      if (r.nip94Modal && !r.nip94Modal.hidden) {
        closeNip94Modal();
        return;
      }
      if (r.layersPanel && r.layersPanel.classList.contains("open")) {
        toggleLayersPanel(false);
        return;
      }
      if (r.babaPanel && (!r.babaPanel.hidden || r.babaPanel.classList.contains("open"))) {
        closeBabaPanel();
        return;
      }
      if (r.shapesPanel && (!r.shapesPanel.hidden || r.shapesPanel.classList.contains("open"))) {
        closeShapesPanel();
        return;
      }
      if (r.videoModeModal && !r.videoModeModal.hidden) {
        closeVideoModePrompt();
        return;
      }
    }
    if ((r.exportModal && !r.exportModal.hidden) || (r.nip94Modal && !r.nip94Modal.hidden)) return;
    const activeEl = document.activeElement;
    if (activeEl) {
      const tag = activeEl.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || activeEl.isContentEditable) return;
    }
    if (byId("canvas-text-editor")) return;

    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();

    if (mod && k === "s") {
      e.preventDefault();
      saveProject();
      return;
    }
    if (mod && k === "z") {
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
      return;
    }
    if (mod && k === "y") {
      e.preventDefault();
      redo();
      return;
    }
    if (mod && k === "c") {
      if (state.selectedId) copySelectedNode();
      return;
    }
    if (mod && k === "v") {
      if (state.clipboardNode) {
        e.preventDefault();
        pasteClipboard();
      }
      return;
    }
    if (mod && k === "d") {
      e.preventDefault();
      if (state.selectedId) duplicateSelectedNode();
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && state.selectedId && state.tool === "select") {
      e.preventDefault();
      pushHistory();
      removeEntry(state.selectedId);
      return;
    }
    if (!mod && !e.altKey) {
      if (k === "v") {
        setTool("select");
      } else if (k === "b") {
        setTool(state.tool === "brush" ? "select" : "brush");
      } else if (k === "e") {
        setTool(state.tool === "eraser" ? "select" : "eraser");
      } else if (k === "t") {
        setTool("select");
        addTextTool();
      } else if (k === "s") {
        toggleShapesPanel();
      } else if (k === "g") {
        setTool(state.tool === "bucket" ? "select" : "bucket");
      } else if (k === "i") {
        activateEyedropper();
      }
    }
  });
}

let lastWasLandscape = window.innerWidth > window.innerHeight;

export function handleResizeAndOrientation() {
  const isMobile = window.innerWidth <= 768;
  const isPortrait = window.innerHeight > window.innerWidth;
  const flippedToPortrait = lastWasLandscape && isPortrait;
  lastWasLandscape = !isPortrait;

  if (isMobile && (isPortrait || flippedToPortrait)) {
    let isDismissed = false;
    try {
      isDismissed = sessionStorage.getItem("draw_story_mode_dismissed") === "true";
    } catch (err) {}
    if (!isDismissed) {
      const isActivelyDrawing = state.drawing;
      const isActivelyEditingText = !!byId("canvas-text-editor");
      if (!isActivelyDrawing && !isActivelyEditingText) {
        evaluateMobileStoryPosture();
      }
    }
  }
}
