// History undo/redo stack, manifest serialization/deserialization, autosave, and clipboard

import { refs, byId } from "./dom.js";
import { state, uid, HISTORY_DEPTH, AUTOSAVE_KEY, TEXT_ATTRS, BUBBLE_PATH } from "./state.js";
import { applyCanvasSize } from "./viewport.js";
import { setBackground } from "./bucket.js";
import { reapplyZOrder, renderLayers, wireHistoryEvents, purgeAllNodes } from "./layers.js";
import { selectNode } from "./transformer.js";
import { entryText, createTextNode, layoutPill } from "./typography.js";
import { hasFilter, applyImageEffectAttrs } from "./effects.js";
import { applyLayerClipMask } from "./clipping.js";
import { pendingBlossomReady, loadImage, parseGif, tick } from "./baba.js";
import { showVideoToolbar } from "./video.js";
import { setTool } from "./contextual_shelf.js";
import { serializeAudioBed, restoreAudioBed } from "./audio.js";

export function snapshotState() {
  return JSON.stringify(buildManifest());
}

export function seedHistory() {
  state.historyStates = [snapshotState()];
  state.historyIndex = 0;
  updateHistoryButtons();
}

export function pushHistory() {
  if (!state.recording) return;
  const s = snapshotState();
  if (state.historyStates[state.historyIndex] === s) return;
  state.historyStates = state.historyStates.slice(0, state.historyIndex + 1);
  state.historyStates.push(s);
  if (state.historyStates.length > HISTORY_DEPTH) state.historyStates.shift();
  state.historyIndex = state.historyStates.length - 1;
  updateHistoryButtons();
  scheduleAutosave();
}

export function applyHistoryState(serialized) {
  const prevSelected = state.selectedId;
  state.recording = false;
  purgeAllNodes();
  try {
    restoreManifest(JSON.parse(serialized));
    if (prevSelected && state.layerMap.has(prevSelected)) {
      selectNode(prevSelected);
    }
  } catch (e) {}
  state.recording = true;
  updateHistoryButtons();
}

export function undo() {
  if (state.historyIndex <= 0) return;
  state.historyIndex--;
  applyHistoryState(state.historyStates[state.historyIndex]);
}

export function redo() {
  if (state.historyIndex >= state.historyStates.length - 1) return;
  state.historyIndex++;
  applyHistoryState(state.historyStates[state.historyIndex]);
}

export function updateHistoryButtons() {
  if (refs.undoBtn) refs.undoBtn.disabled = state.historyIndex <= 0;
  if (refs.redoBtn) refs.redoBtn.disabled = state.historyIndex >= state.historyStates.length - 1;
}

export function baseAttrs(node, keys) {
  const a = {};
  keys.forEach((k) => {
    if (node[k] && node[k]() !== undefined) a[k] = node[k]();
  });
  return a;
}

export function serializeEntry(entry) {
  if (!entry) return null;
  const node = entry.node;
  const a = {
    id: entry.id,
    type: entry.type,
    name: entry.name,
    visible: entry.visible,
    locked: entry.locked,
    lockAspectRatio: Boolean(entry.lockAspectRatio),
    clipMask: entry.clipMask || "none",
    filterPreset: entry.filterPreset || "none",
  };
  const base = ["x", "y", "width", "height", "rotation", "scaleX", "scaleY", "opacity"];

  if (entry.type === "text") {
    const text = entryText(entry);
    Object.assign(a, baseAttrs(text, TEXT_ATTRS));
    if (entry.node.pillRect) {
      const root = entry.node;
      base.forEach((k) => {
        if (root[k] && root[k]() !== undefined) a[k] = root[k]();
      });
      a.background = Object.assign({}, entry.background || { fill: "#4f8cff" });
    } else {
      base.forEach((k) => {
        if (text[k] && text[k]() !== undefined) a[k] = text[k]();
      });
      a.background = null;
    }
  } else if (entry.type === "shape") {
    const shapeBase = base.concat([
      "fill", "stroke", "strokeWidth",
      "shadowColor", "shadowOpacity", "shadowBlur", "shadowOffsetX", "shadowOffsetY",
    ]);
    a.shapeType = entry.shapeType || "rect";
    if (a.shapeType === "circle") {
      Object.assign(a, baseAttrs(node, shapeBase.concat(["radius"])));
    } else if (a.shapeType === "star") {
      Object.assign(a, baseAttrs(node, shapeBase.concat(["numPoints", "innerRadius", "outerRadius"])));
    } else if (a.shapeType === "arrow") {
      Object.assign(a, baseAttrs(node, shapeBase.concat(["points", "pointerLength", "pointerWidth"])));
    } else if (a.shapeType === "line") {
      Object.assign(a, baseAttrs(node, shapeBase.concat(["points", "lineCap", "lineJoin"])));
    } else if (a.shapeType === "bubble") {
      Object.assign(a, baseAttrs(node, shapeBase.concat(["data"])));
    } else {
      Object.assign(a, baseAttrs(node, shapeBase.concat(["cornerRadius"])));
    }
  } else if (entry.type === "line") {
    Object.assign(a, baseAttrs(node, base.concat([
      "stroke", "strokeWidth", "lineCap", "lineJoin",
      "globalCompositeOperation", "shadowColor", "shadowBlur", "shadowOpacity", "shadowOffsetX", "shadowOffsetY"
    ])));
    a.points = node.points();
    if (entry.brushStyle) a.brushStyle = entry.brushStyle;
    else if (node.brushStyle) a.brushStyle = node.brushStyle;
  } else if (entry.type === "rainbow" || entry.brushStyle === "rainbow") {
    Object.assign(a, baseAttrs(node, base));
    a.type = "rainbow";
    a.brushStyle = "rainbow";
    a.brushSize = entry.brushSize || (node.getChildren && node.getChildren()[0] ? node.getChildren()[0].strokeWidth() : 5);
    const segments = [];
    if (node && node.getChildren) {
      node.getChildren().forEach((child) => {
        if (typeof child.points === "function") {
          segments.push({
            points: child.points(),
            stroke: child.stroke(),
            strokeWidth: child.strokeWidth(),
            lineCap: child.lineCap ? child.lineCap() : "round",
            lineJoin: child.lineJoin ? child.lineJoin() : "round"
          });
        }
      });
    }
    a.segments = segments;
  } else if (entry.type === "image") {
    Object.assign(a, baseAttrs(node, base));
    const img = node.image();
    a.src = entry.bucket && entry.bucketSrc ? entry.bucketSrc
      : (entry.blossom && entry.blossom.url ? entry.blossom.url : (entry.src || (img && img.src ? img.src : null)));
    a.mime = entry.mime || null;
    a.sha256 = entry.blossom ? entry.blossom.sha256 : null;
    a.naturalW = entry.naturalW || null;
    a.naturalH = entry.naturalH || null;
    a.bucket = !!entry.bucket;
    a.brightness = node.brightness() === undefined ? 0 : node.brightness();
    a.contrast = node.contrast() === undefined ? 0 : node.contrast();
    a.blurRadius = node.blurRadius() === undefined ? 0 : node.blurRadius();
    a.grayscale = window.Konva && window.Konva.Filters && hasFilter(node, window.Konva.Filters.Grayscale);
    a.globalCompositeOperation = node.globalCompositeOperation() || "source-over";
  } else if (entry.type === "gif") {
    Object.assign(a, baseAttrs(node, base));
    const rt = state.gifs.get(entry.id);
    a.mime = entry.mime || "image/gif";
    a.sha256 = entry.blossom ? entry.blossom.sha256 : null;
    a.naturalW = entry.naturalW || null;
    a.naturalH = entry.naturalH || null;
    if (entry.blossom && entry.blossom.url) {
      a.src = entry.blossom.url;
      a.frames = [];
      a.delays = [];
    } else {
      a.src = null;
      a.frames = rt && rt.frames ? rt.frames.map((f) => f.dataUrl || "") : [];
      a.delays = rt && rt.frames ? rt.frames.map((f) => f.delay) : [];
    }
    a.gifW = rt && rt.canvas ? rt.canvas.width : a.width;
    a.gifH = rt && rt.canvas ? rt.canvas.height : a.height;
  } else if (entry.type === "video") {
    Object.assign(a, baseAttrs(node, base));
    a.src = entry.blossom && entry.blossom.url ? entry.blossom.url : entry.src;
    a.mime = entry.mime || null;
    a.sha256 = entry.blossom ? entry.blossom.sha256 : null;
    a.naturalW = entry.naturalW || null;
    a.naturalH = entry.naturalH || null;
    a.muted = !!(entry.video && entry.video.muted);
    a.volume = entry.video ? entry.video.volume : 1;
    a.isBackground = entry.isBackground !== false;
  } else if (entry.type === "sticker") {
    Object.assign(a, baseAttrs(node, base));
    const img = node.image();
    a.babaSlug = entry.babaSlug || null;
    a.babaId = entry.babaId || null;
    a.src = entry.stickerSrc || (img && img.src ? img.src : null);
    a.mime = entry.mime || "image/png";
    a.sha256 = entry.sha256 || null;
    a.naturalW = entry.naturalW || null;
    a.naturalH = entry.naturalH || null;
    a.frameCount = entry.frameCount || null;
    a.fps = entry.fps === undefined ? null : entry.fps;
    a.fallbackSrc = entry.fallbackSrc || null;
    a.isAnimated = !!entry.isAnimated;
    if (entry.isAnimated) {
      const rt = state.gifs.get(entry.id);
      if (entry.sha256 && entry.stickerSrc && /^https?:/i.test(entry.stickerSrc)) {
        a.frames = [];
        a.delays = [];
      } else {
        a.frames = rt && rt.frames ? rt.frames.map((f) => f.dataUrl || "") : [];
        a.delays = rt && rt.frames ? rt.frames.map((f) => f.delay) : [];
      }
      a.gifW = rt && rt.canvas ? rt.canvas.width : a.width;
      a.gifH = rt && rt.canvas ? rt.canvas.height : a.height;
    }
  }
  a.clipMask = entry.clipMask || "none";
  return a;
}

export function buildManifest() {
  const manifestLayers = state.layers.map(serializeEntry);
  const canvasMeta = { width: state.canvasW, height: state.canvasH, aspectRatio: state.aspectRatio };
  if (state.backgroundFill) canvasMeta.backgroundColor = state.backgroundFill;

  const manifest = {
    version: 1,
    canvas: canvasMeta,
    layers: manifestLayers,
  };
  const audioBed = serializeAudioBed();
  if (audioBed && audioBed.mode && audioBed.mode !== "none") {
    manifest.audioBed = audioBed;
  }
  return manifest;
}

export function csrfToken() {
  const m = document.cookie.match(/csrftoken=([^;]+)/);
  if (m) return m[1];
  const meta = document.querySelector('meta[name="csrf-token"]');
  if (meta) return meta.getAttribute('content') || "";
  const input = document.querySelector('input[name="csrfmiddlewaretoken"]');
  if (input) return input.value || "";
  return "";
}

export function generateThumbnailDataUrl(maxDim) {
  maxDim = maxDim || 640;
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

    let ratio = 1;
    const larger = Math.max(state.canvasW, state.canvasH);
    if (larger > maxDim) {
      ratio = maxDim / larger;
    }

    const snapCanvas = state.layer.toCanvas({
      pixelRatio: ratio,
      x: 0,
      y: 0,
      width: state.canvasW,
      height: state.canvasH,
    });
    return snapCanvas.toDataURL("image/png");
  } catch (e) {
    console.warn("Failed to generate thumbnail:", e);
    return "";
  } finally {
    if (state.transformer) state.transformer.visible(prevTransVis);
    state.stage.scale(savedScale);
    state.stage.position(savedPos);
    state.stage.width(savedW);
    state.stage.height(savedH);
    if (state.layer) state.layer.batchDraw();
  }
}

export function saveProject() {
  state.projectTitle = (refs.titleInput && refs.titleInput.value.trim()) || "Untitled Collage";
  return pendingBlossomReady(8000).then(() => {
    const manifest = buildManifest();
    const thumb = generateThumbnailDataUrl(640);
    const payload = {
      id: state.projectId,
      title: state.projectTitle,
      width: state.canvasW,
      height: state.canvasH,
      aspect_ratio: state.aspectRatio,
      manifest_data: manifest,
      thumbnail: thumb,
    };

    if (refs.saveStatus) refs.saveStatus.textContent = "saving…";
    return fetch("/canvas/api/projects/save/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": csrfToken(),
      },
      body: JSON.stringify(payload),
    })
      .then((r) => {
        if (!r.ok) throw new Error("save failed");
        return r.json();
      })
      .then((data) => {
        state.projectId = data.project_id;
        window.PROJECT_ID = state.projectId;
        if (refs.saveStatus) {
          refs.saveStatus.textContent = "✓ saved";
          setTimeout(() => { refs.saveStatus.textContent = ""; }, 2000);
        }
        const targetPath = "/canvas/studio/" + data.project_id + "/";
        if (window.location.pathname !== targetPath) {
          window.history.replaceState({ projectId: data.project_id }, "", targetPath);
        }
        return data;
      })
      .catch((err) => {
        if (refs.saveStatus) {
          refs.saveStatus.textContent = "✕ error";
          setTimeout(() => { refs.saveStatus.textContent = ""; }, 2000);
        }
        throw err;
      });
  });
}

let autosaveTimer = null;

export function scheduleAutosave(delay) {
  if (autosaveTimer) clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(writeAutosaveDraft, delay || 800);
}

export function writeAutosaveDraft() {
  if (autosaveTimer) { clearTimeout(autosaveTimer); autosaveTimer = null; }
  try {
    const draft = {
      savedAt: Date.now(),
      id: state.projectId,
      title: (refs.titleInput && refs.titleInput.value.trim()) || "Untitled Collage",
      manifest: buildManifest()
    };
    window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(draft));
  } catch (e) {}
}

export function readAutosaveDraft() {
  if (typeof window.localStorage === "undefined") return null;
  let raw = null;
  try { raw = window.localStorage.getItem(AUTOSAVE_KEY); } catch (e) { return null; }
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (data && data.manifest && data.manifest.canvas) return data;
  } catch (e) {}
  return null;
}

export function restoreAutosaveDraft() {
  const draft = readAutosaveDraft();
  if (!draft) return;
  state.projectId = draft.id || null;
  window.PROJECT_ID = state.projectId;
  state.projectTitle = draft.title || "Untitled Collage";
  if (refs.titleInput) refs.titleInput.value = state.projectTitle;
  restoreManifest(draft.manifest);
}

export function restoreManifest(manifest) {
  if (!manifest || !manifest.canvas) return;
  applyCanvasSize(manifest.canvas.width || 1080, manifest.canvas.height || 1920);
  setBackground(manifest.canvas.backgroundColor || null);
  (manifest.layers || []).slice().reverse().forEach(createNodeFromAttrs);
  reapplyZOrder();
  renderLayers();
  if (manifest.audioBed) {
    restoreAudioBed(manifest.audioBed);
  } else {
    restoreAudioBed(null);
  }
}

export function hydrateStickerPoster(node, a) {
  if (!node || !a || !a.fallbackSrc) return;
  loadImage(a.fallbackSrc).then((img) => {
    node.image(img);
    if (state.layer) state.layer.batchDraw();
  }, () => {
    console.warn("Sticker poster fallback failed:", a.babaSlug || a.id);
  });
}

export function createNodeFromAttrs(a) {
  const id = a.id || uid();
  let node;

  if (a.type === "text") {
    node = createTextNode(a);
  } else if (a.type === "shape") {
    const s = {
      fill: a.fill, stroke: a.stroke, strokeWidth: a.strokeWidth,
      shadowColor: a.shadowColor, shadowOpacity: a.shadowOpacity,
      shadowBlur: a.shadowBlur, shadowOffsetX: a.shadowOffsetX, shadowOffsetY: a.shadowOffsetY,
      draggable: !a.locked,
    };
    switch (a.shapeType) {
      case "circle":
        node = new window.Konva.Circle(Object.assign({ x: a.x, y: a.y, radius: a.radius || 70 }, s));
        break;
      case "star":
        node = new window.Konva.Star(Object.assign({
          x: a.x, y: a.y, numPoints: a.numPoints || 5,
          innerRadius: a.innerRadius || 42, outerRadius: a.outerRadius || 100
        }, s));
        break;
      case "arrow":
        node = new window.Konva.Arrow(Object.assign({
          x: a.x || 0,
          y: a.y || 0,
          points: a.points || [a.x || 0, a.y || 0, (a.x || 0) + 220, a.y || 0],
          pointerLength: a.pointerLength || 30,
          pointerWidth: a.pointerWidth || 26,
          stroke: a.fill || a.stroke
        }, s));
        break;
      case "line":
        node = new window.Konva.Line(Object.assign({
          x: a.x || 0,
          y: a.y || 0,
          points: a.points || [a.x || 0, a.y || 0, (a.x || 0) + 220, a.y || 0],
          stroke: a.fill || a.stroke,
          strokeWidth: a.strokeWidth || s.strokeWidth,
          lineCap: a.lineCap || "round",
          lineJoin: a.lineJoin || "round"
        }, s));
        break;
      case "bubble":
        node = new window.Konva.Path(Object.assign({ x: a.x, y: a.y, data: a.data || BUBBLE_PATH }, s));
        break;
      default:
        node = new window.Konva.Rect(Object.assign({
          x: a.x, y: a.y, width: a.width, height: a.height,
          cornerRadius: a.cornerRadius || 0
        }, s));
        break;
    }
  } else if (a.type === "line") {
    const lineOpts = {
      x: a.x || 0,
      y: a.y || 0,
      points: a.points || [],
      stroke: a.stroke,
      strokeWidth: a.strokeWidth,
      lineCap: a.lineCap || "round",
      lineJoin: a.lineJoin || "round",
      globalCompositeOperation: a.globalCompositeOperation || "source-over",
      draggable: !a.locked,
    };
    if (a.brushStyle === "glow" || a.shadowBlur) {
      lineOpts.shadowColor = a.shadowColor || a.stroke;
      lineOpts.shadowBlur = a.shadowBlur || Math.max(12, (a.strokeWidth || 5) * 2.2);
      lineOpts.shadowOpacity = a.shadowOpacity !== undefined ? a.shadowOpacity : 0.95;
      lineOpts.shadowOffset = { x: a.shadowOffsetX || 0, y: a.shadowOffsetY || 0 };
    }
    node = new window.Konva.Line(lineOpts);
    if (a.brushStyle === "glow") {
      node.brushStyle = "glow";
    }
  } else if (a.type === "rainbow" || a.brushStyle === "rainbow") {
    node = new window.Konva.Group({
      x: a.x || 0,
      y: a.y || 0,
      name: "rainbow-stroke",
      draggable: !a.locked,
      opacity: a.opacity === undefined ? 1 : a.opacity
    });
    if (Array.isArray(a.segments)) {
      a.segments.forEach((seg) => {
        const sLine = new window.Konva.Line({
          points: seg.points || [],
          stroke: seg.stroke,
          strokeWidth: seg.strokeWidth || 5,
          lineCap: seg.lineCap || "round",
          lineJoin: seg.lineJoin || "round",
          listening: true
        });
        node.add(sLine);
      });
    }
  } else if (a.type === "image") {
    if (!a.src && !a._sourceImage) return;
    node = new window.Konva.Image({
      x: a.x, y: a.y, width: a.width, height: a.height,
      draggable: a.bucket ? false : !a.locked,
      listening: a.bucket ? false : true,
    });
    if (a._sourceImage) {
      node.image(a._sourceImage);
      applyImageEffectAttrs(node, a);
    } else if (a.src) {
      loadImage(a.src).then((img) => {
        node.image(img);
        applyImageEffectAttrs(node, a);
        if (state.layer) state.layer.batchDraw();
      });
    }
  } else if (a.type === "gif") {
    const canvas = document.createElement("canvas");
    canvas.width = a.gifW || a.width || 100;
    canvas.height = a.gifH || a.height || 100;
    const ctx = canvas.getContext("2d");
    node = new window.Konva.Image({
      x: a.x, y: a.y, width: a.width, height: a.height, image: canvas, draggable: !a.locked,
    });
    const runtime = {
      frames: [],
      index: 0,
      lastUpdate: performance.now(),
      canvas: canvas,
      ctx: ctx,
      node: node,
      parsed: false,
    };
    const loadFrameImages = (framesList, delaysList) => {
      Promise.all((framesList || []).map(loadImage)).then((imgs) => {
        imgs.forEach((img, i) => {
          const fc = document.createElement("canvas");
          fc.width = img.width;
          fc.height = img.height;
          const fctx = fc.getContext("2d");
          fctx.drawImage(img, 0, 0);
          runtime.frames.push({
            imgData: fctx.getImageData(0, 0, fc.width, fc.height),
            delay: (delaysList && delaysList[i]) || 100,
            dataUrl: (framesList && framesList[i]) || "",
          });
        });
        runtime.parsed = true;
        if (runtime.frames.length) {
          ctx.putImageData(runtime.frames[0].imgData, 0, 0);
        }
        if (state.layer) state.layer.batchDraw();
      });
    };
    const hasEmbeddedFrames = a.frames && a.frames.length;
    if (a.src && !hasEmbeddedFrames) {
      fetch(a.src).then((r) => {
        if (!r.ok) throw new Error("gif fetch " + r.status);
        return r.arrayBuffer();
      }).then((buffer) => {
        const parsed = parseGif(buffer);
        if (!parsed || !parsed.frames.length) throw new Error("gif parse");
        parsed.frames.forEach((f) => {
          runtime.frames.push({ imgData: f.imgData, delay: f.delay, dataUrl: f.dataUrl });
        });
        runtime.parsed = true;
        ctx.putImageData(runtime.frames[0].imgData, 0, 0);
        if (state.layer) state.layer.batchDraw();
      }).catch(() => {
        if (hasEmbeddedFrames) loadFrameImages(a.frames, a.delays);
      });
    } else {
      loadFrameImages(a.frames, a.delays);
    }
    state.gifs.set(id, runtime);
    if (state.rafId === null) state.rafId = requestAnimationFrame(tick);
  } else if (a.type === "video") {
    if (!a.src) return;
    const vEl = document.createElement("video");
    vEl.loop = true;
    vEl.muted = a.muted !== false;
    vEl.playsInline = true;
    vEl.crossOrigin = "anonymous";
    vEl.volume = a.volume === undefined ? 1 : a.volume;
    vEl.src = a.src;
    vEl.load();
    const vIsBg = a.isBackground !== false;
    node = new window.Konva.Image({
      x: a.x || 0,
      y: a.y || 0,
      width: a.width || state.canvasW,
      height: a.height || state.canvasH,
      image: vEl,
      draggable: !vIsBg,
      listening: !vIsBg,
    });
    vEl.addEventListener("play", () => {
      if (state.rafId === null) state.rafId = requestAnimationFrame(tick);
      const e = state.layerMap.get(id);
      if (e && state.selectedId === id) showVideoToolbar(e);
    });
    vEl.addEventListener("pause", () => {
      const e = state.layerMap.get(id);
      if (e && state.selectedId === id) showVideoToolbar(e);
    });
    vEl.addEventListener("loadeddata", () => {
      const e = state.layerMap.get(id);
      if (e) {
        e.naturalW = vEl.videoWidth;
        e.naturalH = vEl.videoHeight;
      }
      vEl.play().catch(() => {});
      if (state.layer) state.layer.batchDraw();
    });
  } else if (a.type === "sticker") {
    if (!a.src && !a._sourceImage) return;
    if (a.isAnimated) {
      const canvas = document.createElement("canvas");
      canvas.width = a.gifW || a.width || 100;
      canvas.height = a.gifH || a.height || 100;
      const ctx = canvas.getContext("2d");
      node = new window.Konva.Image({
        x: a.x, y: a.y, width: a.width, height: a.height, image: canvas, draggable: !a.locked,
      });
      const runtime = {
        frames: [],
        index: 0,
        lastUpdate: performance.now(),
        canvas: canvas,
        ctx: ctx,
        node: node,
        parsed: false,
      };
      const loadFrameImages = (framesList, delaysList) => {
        Promise.all((framesList || []).map(loadImage)).then((imgs) => {
          imgs.forEach((img, i) => {
            const fc = document.createElement("canvas");
            fc.width = img.width;
            fc.height = img.height;
            const fctx = fc.getContext("2d");
            fctx.drawImage(img, 0, 0);
            runtime.frames.push({
              imgData: fctx.getImageData(0, 0, fc.width, fc.height),
              delay: (delaysList && delaysList[i]) || 100,
              dataUrl: (framesList && framesList[i]) || "",
            });
          });
          runtime.parsed = true;
          if (runtime.frames.length) {
            ctx.putImageData(runtime.frames[0].imgData, 0, 0);
          }
          if (state.layer) state.layer.batchDraw();
        });
      };
      const hasEmbeddedFrames = a.frames && a.frames.length;
      if (a.src && !hasEmbeddedFrames) {
        fetch(a.src).then((r) => {
          if (!r.ok) throw new Error("sticker gif fetch " + r.status);
          return r.arrayBuffer();
        }).then((buffer) => {
          const parsed = parseGif(buffer);
          if (!parsed || !parsed.frames.length) throw new Error("gif parse");
          parsed.frames.forEach((f) => {
            runtime.frames.push({ imgData: f.imgData, delay: f.delay, dataUrl: f.dataUrl });
          });
          runtime.parsed = true;
          ctx.putImageData(runtime.frames[0].imgData, 0, 0);
          if (state.layer) state.layer.batchDraw();
        }).catch(() => {
          if (hasEmbeddedFrames) loadFrameImages(a.frames, a.delays);
          else hydrateStickerPoster(node, a);
        });
      } else {
        loadFrameImages(a.frames, a.delays);
      }
      state.gifs.set(id, runtime);
      if (state.rafId === null) state.rafId = requestAnimationFrame(tick);
    } else {
      node = new window.Konva.Image({
        x: a.x, y: a.y, width: a.width, height: a.height,
        draggable: !a.locked,
      });
      if (a._sourceImage) {
        node.image(a._sourceImage);
      } else if (a.src) {
        loadImage(a.src).then((img) => {
          node.image(img);
          if (state.layer) state.layer.batchDraw();
        }, () => {
          hydrateStickerPoster(node, a);
        });
      }
    }
  } else {
    return null;
  }

  node.id(id);
  node.visible(a.visible !== false);
  node.draggable(!a.locked);
  node.opacity(a.opacity === undefined ? 1 : a.opacity);
  node.rotation(a.rotation || 0);
  node.scaleX(a.scaleX === undefined ? 1 : a.scaleX);
  node.scaleY(a.scaleY === undefined ? 1 : a.scaleY);
  state.layer.add(node);
  wireHistoryEvents(node);
  layoutPill(node);
  const extra = {};
  if (a.clipMask) extra.clipMask = a.clipMask;
  if (a.filterPreset) extra.filterPreset = a.filterPreset;
  if (a.type === "text") {
    extra.textNode = node.textNode || node;
    extra.background = a.background || null;
  } else if (a.type === "shape") {
    extra.shapeType = a.shapeType || "rect";
  } else if (a.type === "line") {
    if (a.brushStyle) extra.brushStyle = a.brushStyle;
  } else if (a.type === "rainbow" || a.brushStyle === "rainbow") {
    extra.brushStyle = "rainbow";
    if (a.brushSize) extra.brushSize = a.brushSize;
  } else if (a.type === "video") {
    extra.video = node.image();
    extra.src = a.src;
    extra.muted = a.muted !== false;
    extra.mime = a.mime || null;
    extra.naturalW = a.naturalW || null;
    extra.naturalH = a.naturalH || null;
    extra.isBackground = a.isBackground !== false;
    if (a.sha256) {
      extra.blossom = { url: a.src, sha256: a.sha256, mime: a.mime };
    }
  } else if (a.type === "sticker") {
    extra.babaSlug = a.babaSlug || null;
    extra.babaId = a.babaId || null;
    extra.sha256 = a.sha256 || null;
    extra.stickerSrc = a.src || (a._sourceImage ? a._sourceImage.src : null);
    extra.mime = a.mime || "image/png";
    extra.naturalW = a.naturalW || null;
    extra.naturalH = a.naturalH || null;
    extra.frameCount = a.frameCount || null;
    extra.fps = a.fps === undefined ? null : a.fps;
    extra.fallbackSrc = a.fallbackSrc || null;
    extra.isAnimated = !!a.isAnimated;
    if (a.sha256 && extra.stickerSrc) {
      extra.blossom = { url: extra.stickerSrc, sha256: a.sha256, mime: a.mime };
    }
  } else if (a.type === "image" || a.type === "gif") {
    extra.mime = a.mime || null;
    extra.naturalW = a.naturalW || null;
    extra.naturalH = a.naturalH || null;
    extra.bucket = !!a.bucket;
    if (a.sha256) {
      extra.blossom = { url: a.src, sha256: a.sha256, mime: a.mime };
    }
  }
  const entry = Object.assign({
    id: id,
    type: (a.type === "rainbow" || a.brushStyle === "rainbow") ? "rainbow" : a.type,
    name: a.name || ((a.type === "rainbow" || a.brushStyle === "rainbow") ? "Rainbow Stroke" : (a.brushStyle === "glow" ? "Neon Glow" : "Brush")),
    visible: a.visible !== false,
    locked: !!a.locked,
    lockAspectRatio: (a.lockAspectRatio !== undefined)
      ? (a.lockAspectRatio !== false)
      : (a.type === "image" || a.type === "sticker" || a.type === "gif" || a.type === "video" || (a.type === "shape" && (a.shapeType === "circle" || a.shapeType === "star"))),
    clipMask: a.clipMask || "none",
    node: node
  }, extra);
  if (extra.isBackground) entry.locked = true;
  applyLayerClipMask(entry, a.clipMask || "none");
  state.layerMap.set(id, entry);
  if (extra.isBackground) state.layers.push(entry);
  else state.layers.unshift(entry);
  return entry;
}

export function copySelectedNode() {
  if (!state.selectedId) return null;
  const entry = state.layerMap.get(state.selectedId);
  if (!entry || !entry.node) return null;
  const desc = serializeEntry(entry);
  if (!desc) return null;
  if (entry.node && typeof entry.node.image === "function") {
    const img = entry.node.image();
    if (img && !(img instanceof HTMLVideoElement) && !(img instanceof HTMLCanvasElement)) {
      desc._sourceImage = img;
    }
  }
  state.clipboardNode = desc;
  return state.clipboardNode;
}

export function pasteClipboard() {
  if (!state.clipboardNode) return null;
  const desc = Object.assign({}, state.clipboardNode);
  if (state.clipboardNode.points) desc.points = state.clipboardNode.points.slice();
  if (state.clipboardNode.segments) {
    desc.segments = state.clipboardNode.segments.map((s) => {
      return Object.assign({}, s, { points: (s.points || []).slice() });
    });
  }
  if (state.clipboardNode.frames) desc.frames = state.clipboardNode.frames.slice();
  if (state.clipboardNode.delays) desc.delays = state.clipboardNode.delays.slice();
  if (state.clipboardNode.background) desc.background = Object.assign({}, state.clipboardNode.background);
  if (state.clipboardNode._sourceImage) desc._sourceImage = state.clipboardNode._sourceImage;

  const newId = uid();
  desc.id = newId;
  if (desc.name) {
    desc.name = desc.name + " Copy";
  }
  desc.x = (desc.x || 0) + 24;
  desc.y = (desc.y || 0) + 24;

  state.clipboardNode.x = desc.x;
  state.clipboardNode.y = desc.y;

  setTool("select");
  const newEntry = createNodeFromAttrs(desc);
  if (!newEntry) return null;

  reapplyZOrder();
  renderLayers();
  selectNode(newId);
  if (state.layer) state.layer.batchDraw();
  pushHistory();
  scheduleAutosave();
  return newEntry;
}

export function duplicateSelectedNode() {
  if (!state.selectedId) return null;
  copySelectedNode();
  return pasteClipboard();
}

export function loadProject() {
  const el = byId("project-manifest");
  if (!el || !el.textContent.trim()) return;
  let parsed = null;
  try {
    parsed = JSON.parse(el.textContent);
  } catch (e) {
    return;
  }
  if (!parsed || typeof parsed !== "object" || !parsed.canvas) return;
  state.projectTitle = parsed.canvas.title || state.projectTitle;
  if (state.projectTitle && refs.titleInput) refs.titleInput.value = state.projectTitle;
  restoreManifest(parsed);
}
