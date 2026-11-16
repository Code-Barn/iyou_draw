// Layer stack CRUD, z-ordering, visibility, locking, and layer list DOM

import { refs } from "./dom.js";
import { state, uid, shapeIcons } from "./state.js";
import { applyLayerClipMask, hideMediaMaskToolbar } from "./clipping.js";
import { layoutPill, hideTextToolbar } from "./typography.js";
import { hideShapeToolbar } from "./shapes.js";
import { showEffectsToolbar, hideEffectsToolbar, applyFilterPreset } from "./effects.js";
import { hideVideoToolbar } from "./video.js";
import { selectNode, deselect, hideZOrderChips, syncZOrderChips } from "./transformer.js";
import { pushHistory } from "./history.js";
import { bakeToSticker } from "./baba.js";
import { showExportBadge, hideExportBadge, updateExportDurationHint } from "./export.js";

export function reapplyZOrder() {
  state.layers.slice().reverse().forEach((entry, i) => {
    entry.node.zIndex(i + 1);
  });
  if (state.backgroundNode) state.backgroundNode.zIndex(0);
  if (state.transformer) state.transformer.moveToTop();
}

export function nodeIdFor(node) {
  let n = node;
  while (n && n !== state.layer) {
    if (typeof n.id === "function" && n.id()) return n.id();
    n = n.getParent();
  }
  return null;
}

export function addEntry(type, name, node, extra, opts) {
  const asBackground = !!(opts && opts.background);
  const defaultLock = (type === "image" || type === "sticker" || type === "gif" || type === "video");
  const entry = Object.assign({
    id: (typeof node.id === "function" && node.id()) || uid(),
    type: type,
    name: name,
    visible: true,
    locked: false,
    lockAspectRatio: defaultLock,
    clipMask: (extra && extra.clipMask) || "none",
    filterPreset: (extra && extra.filterPreset) || "none",
    node: node,
  }, extra || {});

  if (entry.clipMask && entry.clipMask !== "none") {
    applyLayerClipMask(entry, entry.clipMask);
  }
  if (entry.filterPreset && entry.filterPreset !== "none") {
    applyFilterPreset(entry, entry.filterPreset, false);
  }
  if (typeof node.id === "function" && !node.id()) node.id(entry.id);
  state.layerMap.set(entry.id, entry);

  if (asBackground) {
    state.layers.push(entry);
    entry.locked = true;
    entry.isBackground = true;
    node.moveToBottom();
  } else {
    state.layers.unshift(entry);
    node.moveToTop();
  }

  if (typeof node.draggable === "function") {
    node.draggable(false);
  }

  if (state.transformer) state.transformer.moveToTop();
  wireHistoryEvents(node);
  layoutPill(node);
  reapplyZOrder();
  renderLayers();
  pushHistory();
  syncZOrderChips();
  return entry;
}

export function wireHistoryEvents(node) {
  node.on("dragend", () => {
    if (state.layer) state.layer.batchDraw();
    pushHistory();
  });
  node.on("transformend", () => {
    if (state.layer) state.layer.batchDraw();
    pushHistory();
  });
}

export function removeEntry(id) {
  const entry = state.layerMap.get(id);
  if (!entry) return;
  if (state.selectedId === id) deselect();
  if (state.gifs.has(id)) {
    state.gifs.delete(id);
  }
  if (state.videos.has(id)) {
    const v = state.videos.get(id);
    if (v.video) {
      v.video.pause();
      v.video.removeAttribute("src");
      v.video.load();
    }
    state.videos.delete(id);
  }
  if (state.gifs.size === 0 && state.videos.size === 0 && state.rafId !== null) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
  entry.node.destroy();
  state.layerMap.delete(id);
  state.layers = state.layers.filter((e) => e.id !== id);
  hideVideoToolbar();
  reapplyZOrder();
  renderLayers();
  syncZOrderChips();
  updateExportDurationHint();
}

export function moveLayer(id, dir) {
  const idx = state.layers.findIndex((e) => e.id === id);
  const target = idx + dir;
  if (idx < 0 || target < 0 || target >= state.layers.length) return;
  if (state.layers[idx].isBackground || state.layers[target].isBackground) return;
  const tmp = state.layers[idx];
  state.layers[idx] = state.layers[target];
  state.layers[target] = tmp;
  reapplyZOrder();
  renderLayers();
  pushHistory();
}

export function setEntryVisible(id, visible) {
  const entry = state.layerMap.get(id);
  if (!entry) return;
  entry.visible = visible;
  entry.node.visible(visible);
  if (state.layer) state.layer.batchDraw();
  renderLayers();
}

export function setEntryLocked(id, locked) {
  const entry = state.layerMap.get(id);
  if (!entry) return;
  entry.locked = locked;
  if (typeof entry.node.draggable === "function") {
    entry.node.draggable(!locked);
  }
  renderLayers();
}

export function mergeDown(topLayerId) {
  topLayerId = topLayerId || state.selectedId;
  if (!topLayerId) return null;
  const topIdx = state.layers.findIndex((e) => e.id === topLayerId);
  if (topIdx < 0 || topIdx >= state.layers.length - 1) {
    showExportBadge("No layer below to merge with", true);
    setTimeout(hideExportBadge, 3000);
    return null;
  }
  const topEntry = state.layers[topIdx];
  const lowerEntry = state.layers[topIdx + 1];

  if (topEntry.locked || lowerEntry.locked || topEntry.isBackground || lowerEntry.isBackground) {
    showExportBadge("Cannot merge background or locked layers", true);
    setTimeout(hideExportBadge, 3000);
    return null;
  }

  const topNode = topEntry.node;
  const lowerNode = lowerEntry.node;

  deselect(true);

  const savedScale = state.stage.scale();
  const savedPos = state.stage.position();
  const savedW = state.stage.width();
  const savedH = state.stage.height();
  const prevTransVis = state.transformer ? state.transformer.visible() : false;

  let minX, minY, maxX, maxY, width, height, dataUrl, snapCanvas;

  try {
    if (state.transformer) state.transformer.visible(false);
    state.stage.scale({ x: 1, y: 1 });
    state.stage.position({ x: 0, y: 0 });
    state.stage.width(state.canvasW);
    state.stage.height(state.canvasH);

    const topBox = topNode.getClientRect({ relativeTo: state.stage, skipTransform: false });
    const lowerBox = lowerNode.getClientRect({ relativeTo: state.stage, skipTransform: false });

    minX = Math.floor(Math.min(topBox.x, lowerBox.x));
    minY = Math.floor(Math.min(topBox.y, lowerBox.y));
    maxX = Math.ceil(Math.max(topBox.x + topBox.width, lowerBox.x + lowerBox.width));
    maxY = Math.ceil(Math.max(topBox.y + topBox.height, lowerBox.y + lowerBox.height));
    width = Math.max(1, maxX - minX);
    height = Math.max(1, maxY - minY);

    const visibilityMap = new Map();
    state.layers.forEach((e) => {
      visibilityMap.set(e, e.node.visible());
      if (e !== topEntry && e !== lowerEntry) {
        e.node.visible(false);
      } else {
        e.node.visible(true);
      }
    });
    const bgVis = state.backgroundNode ? state.backgroundNode.visible() : false;
    if (state.backgroundNode) state.backgroundNode.visible(false);

    snapCanvas = state.layer.toCanvas({
      pixelRatio: 1,
      x: minX,
      y: minY,
      width: width,
      height: height,
    });

    const mergeCanvas = document.createElement("canvas");
    mergeCanvas.width = Math.ceil(width);
    mergeCanvas.height = Math.ceil(height);
    const ctx = mergeCanvas.getContext("2d");
    ctx.drawImage(snapCanvas, 0, 0);

    dataUrl = mergeCanvas.toDataURL("image/png");

    state.layers.forEach((e) => {
      if (visibilityMap.has(e)) e.node.visible(visibilityMap.get(e));
    });
    if (state.backgroundNode) state.backgroundNode.visible(bgVis);
  } finally {
    if (state.transformer) state.transformer.visible(prevTransVis);
    state.stage.scale(savedScale);
    state.stage.position(savedPos);
    state.stage.width(savedW);
    state.stage.height(savedH);
    if (state.layer) state.layer.batchDraw();
  }

  [topEntry, lowerEntry].forEach((e) => {
    if (state.gifs.has(e.id)) state.gifs.delete(e.id);
    if (state.videos.has(e.id)) {
      const v = state.videos.get(e.id);
      if (v && v.video) {
        v.video.pause();
        v.video.removeAttribute("src");
        v.video.load();
      }
      state.videos.delete(e.id);
    }
    e.node.destroy();
    state.layerMap.delete(e.id);
  });

  const img = new Image();
  const mergedId = uid();
  const mergedNode = new window.Konva.Image({
    image: snapCanvas,
    x: minX,
    y: minY,
    width: width,
    height: height,
    draggable: true,
  });
  img.onload = function () {
    mergedNode.image(img);
    if (state.layer) state.layer.batchDraw();
  };
  img.src = dataUrl;

  state.layer.add(mergedNode);
  mergedNode.id(mergedId);

  const mergedName = "Merged " + (lowerEntry.name || "Layer");
  const mergedEntry = {
    id: mergedId,
    type: "image",
    name: mergedName,
    visible: true,
    locked: false,
    lockAspectRatio: true,
    node: mergedNode,
    mime: "image/png",
    src: dataUrl,
    naturalW: width,
    naturalH: height,
  };
  state.layerMap.set(mergedId, mergedEntry);
  wireHistoryEvents(mergedNode);

  state.layers.splice(topIdx, 2, mergedEntry);

  reapplyZOrder();
  renderLayers();
  selectNode(mergedId);
  if (state.layer) state.layer.batchDraw();
  pushHistory();
  return mergedEntry;
}

export function layerBtn(label, title, onClick, danger) {
  const b = document.createElement("button");
  b.className = "layer-btn" + (danger ? " danger" : "");
  b.textContent = label;
  b.title = title;
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  return b;
}

export function renderLayers() {
  if (!refs.layerList) return;
  refs.layerList.innerHTML = "";
  if (refs.layerCount) refs.layerCount.textContent = state.layers.length;
  if (refs.layerCountDrawer) refs.layerCountDrawer.textContent = state.layers.length;
  document.querySelectorAll(".layer-count").forEach((el) => {
    el.textContent = state.layers.length;
  });
  if (refs.layersEmpty) {
    refs.layersEmpty.style.display = state.layers.length ? "none" : "block";
  }

  const icons = { text: "T", shape: "▭", image: "🖼", gif: "🎞", line: "✏️", video: "🎬", sticker: "🌟", rainbow: "🌈" };

  state.layers.forEach((entry) => {
    const li = document.createElement("li");
    li.className = "layer-item";
    if (entry.id === state.selectedId) li.classList.add("selected");
    if (entry.locked) li.classList.add("locked");
    if (!entry.visible) li.classList.add("hidden");
    li.dataset.id = entry.id;

    const icon = document.createElement("span");
    icon.className = "layer-type";
    icon.textContent = entry.type === "shape"
      ? (shapeIcons[entry.shapeType] || icons.shape)
      : (entry.brushStyle === "glow" ? "✨" : (entry.brushStyle === "rainbow" ? "🌈" : (icons[entry.type] || "•")));

    const name = document.createElement("span");
    name.className = "layer-name";
    name.textContent = entry.name;

    const controls = document.createElement("span");
    controls.className = "layer-controls";
    controls.appendChild(layerBtn("↑", "Move up", () => { moveLayer(entry.id, -1); }));
    controls.appendChild(layerBtn("↓", "Move down", () => { moveLayer(entry.id, 1); }));
    const layerIdx = state.layers.findIndex((l) => l.id === entry.id);
    const canMerge = layerIdx >= 0 && layerIdx < state.layers.length - 1 &&
      !entry.locked && !entry.isBackground &&
      !state.layers[layerIdx + 1].locked && !state.layers[layerIdx + 1].isBackground;
    if (canMerge) {
      controls.appendChild(layerBtn("⤓", "Merge Down", () => {
        mergeDown(entry.id);
      }));
    }
    if (!entry.isBackground) {
      controls.appendChild(layerBtn("⭐", "Bake to Sticker", () => {
        bakeToSticker(entry.id);
      }));
    }
    if (entry.type === "image" || entry.type === "gif" || entry.type === "video" || entry.isBackground || entry.type === "sticker") {
      controls.appendChild(layerBtn("✨", "Filters", (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        if (!entry.locked && !entry.isBackground) {
          selectNode(entry.id);
        }
        showEffectsToolbar(entry);
      }));
    }
    controls.appendChild(layerBtn(entry.locked ? "🔒" : "🔓", entry.locked ? "Unlock" : "Lock", () => {
      setEntryLocked(entry.id, !entry.locked);
    }));
    controls.appendChild(layerBtn(entry.visible ? "👁" : "🚫", entry.visible ? "Hide" : "Show", () => {
      setEntryVisible(entry.id, !entry.visible);
    }));
    controls.appendChild(layerBtn("✕", "Delete", () => {
      pushHistory();
      removeEntry(entry.id);
    }, true));

    li.appendChild(icon);
    li.appendChild(name);
    li.appendChild(controls);
    li.addEventListener("click", () => {
      if (!entry.locked) selectNode(entry.id);
    });
    refs.layerList.appendChild(li);
  });
}

export function clearCanvas() {
  purgeAllNodes();
  if (state.layer) state.layer.batchDraw();
  renderLayers();
  pushHistory();
}

export function purgeAllNodes() {
  if (state.transformer) state.transformer.detach();
  state.selectedId = null;
  hideZOrderChips();
  hideTextToolbar();
  hideShapeToolbar();
  hideEffectsToolbar();
  hideVideoToolbar();
  hideMediaMaskToolbar();
  state.layers.forEach((entry) => { entry.node.destroy(); });
  state.layerMap.clear();
  state.layers = [];
  state.gifs.clear();
  state.videos.forEach((v) => {
    if (v.video) {
      v.video.pause();
      v.video.removeAttribute("src");
      v.video.load();
    }
  });
  state.videos.clear();
  if (state.rafId !== null) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
}
