// Baba sticker catalog, Official Volumes, My Drawer, IndexedDB vault, and Sticker Forge

import { refs, byId } from "./dom.js";
import { state, STICKERS, clamp } from "./state.js";
import { addEntry } from "./layers.js";
import { selectNode, deselect } from "./transformer.js";
import { setTool, toggleBabaPanel } from "./contextual_shelf.js";
import { getVisibleViewportCenter } from "./viewport.js";
import { dataUrlToBlob } from "./export.js";

export const babaVault = {
  db: null,
  init: function () {
    const self = this;
    return new Promise((resolve) => {
      if (!window.indexedDB) {
        resolve(null);
        return;
      }
      const req = indexedDB.open("iyou_draw_stickers", 1);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("baba_custom_vault")) {
          db.createObjectStore("baba_custom_vault", { keyPath: "id" });
        }
      };
      req.onsuccess = function (e) {
        self.db = e.target.result;
        resolve(self.db);
      };
      req.onerror = function () {
        resolve(null);
      };
    });
  },
  getAll: function () {
    const self = this;
    return new Promise((resolve) => {
      if (!self.db) {
        self.init().then((db) => {
          if (!db) return resolve([]);
          self.getAll().then(resolve);
        });
        return;
      }
      try {
        const tx = self.db.transaction("baba_custom_vault", "readonly");
        const store = tx.objectStore("baba_custom_vault");
        const req = store.getAll();
        req.onsuccess = function () {
          resolve(req.result || []);
        };
        req.onerror = function () {
          resolve([]);
        };
      } catch (e) {
        resolve([]);
      }
    });
  },
  put: function (item) {
    const self = this;
    return new Promise((resolve, reject) => {
      if (!self.db) {
        self.init().then((db) => {
          if (!db) return reject(new Error("No IndexedDB"));
          self.put(item).then(resolve).catch(reject);
        });
        return;
      }
      try {
        const tx = self.db.transaction("baba_custom_vault", "readwrite");
        const store = tx.objectStore("baba_custom_vault");
        const req = store.put(item);
        req.onsuccess = function () {
          resolve(item);
        };
        req.onerror = function (e) {
          reject(e);
        };
      } catch (e) {
        reject(e);
      }
    });
  },
  delete: function (id) {
    const self = this;
    return new Promise((resolve, reject) => {
      if (!self.db) {
        self.init().then((db) => {
          if (!db) return resolve(false);
          self.delete(id).then(resolve).catch(reject);
        });
        return;
      }
      try {
        const tx = self.db.transaction("baba_custom_vault", "readwrite");
        const store = tx.objectStore("baba_custom_vault");
        const req = store.delete(id);
        req.onsuccess = function () {
          resolve(true);
        };
        req.onerror = function (e) {
          reject(e);
        };
      } catch (e) {
        reject(e);
      }
    });
  }
};

export function bakeToSticker(nodeId) {
  nodeId = nodeId || state.selectedId;
  if (!nodeId) return null;
  const entry = state.layerMap.get(nodeId);
  if (!entry) return null;

  const targetNode = entry.node;
  const prevSelected = state.selectedId;
  deselect(true);

  const savedScale = state.stage.scale();
  const savedPos = state.stage.position();
  const savedW = state.stage.width();
  const savedH = state.stage.height();
  const prevTransVis = state.transformer ? state.transformer.visible() : false;

  let cropX, cropY, cropW, cropH, dataUrl, snapCanvas;

  try {
    if (state.transformer) state.transformer.visible(false);
    state.stage.scale({ x: 1, y: 1 });
    state.stage.position({ x: 0, y: 0 });
    state.stage.width(state.canvasW);
    state.stage.height(state.canvasH);

    const box = targetNode.getClientRect({ relativeTo: state.stage, skipTransform: false });
    const pad = 8;
    cropX = Math.max(0, Math.floor(box.x - pad));
    cropY = Math.max(0, Math.floor(box.y - pad));
    cropW = Math.min(state.canvasW - cropX, Math.ceil(box.width + pad * 2));
    cropH = Math.min(state.canvasH - cropY, Math.ceil(box.height + pad * 2));
    if (cropW < 4) cropW = 4;
    if (cropH < 4) cropH = 4;

    const visibilityMap = new Map();
    state.layers.forEach((e) => {
      visibilityMap.set(e, e.node.visible());
      if (e !== entry) e.node.visible(false);
      else e.node.visible(true);
    });
    const bgVis = state.backgroundNode ? state.backgroundNode.visible() : false;
    if (state.backgroundNode) state.backgroundNode.visible(false);

    snapCanvas = state.layer.toCanvas({
      pixelRatio: 1,
      x: cropX,
      y: cropY,
      width: cropW,
      height: cropH,
    });

    const forgeCanvas = document.createElement("canvas");
    forgeCanvas.width = cropW;
    forgeCanvas.height = cropH;
    const ctx = forgeCanvas.getContext("2d");
    ctx.drawImage(snapCanvas, 0, 0);

    dataUrl = forgeCanvas.toDataURL("image/png");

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
    if (prevSelected) selectNode(prevSelected);
    if (state.layer) state.layer.batchDraw();
  }

  const defaultName = entry.name ? (entry.name + " Sticker") : "My Custom Sticker";
  state.currentForgeData = {
    dataUrl: dataUrl,
    width: cropW,
    height: cropH,
    blob: dataUrlToBlob(dataUrl),
    name: defaultName,
  };

  openStickerForgeModal(state.currentForgeData);
  return state.currentForgeData;
}

export function openStickerForgeModal(data) {
  if (!refs.stickerForgeModal) return;
  if (refs.forgePreviewImg) refs.forgePreviewImg.src = data.dataUrl;
  if (refs.forgePreviewDims) refs.forgePreviewDims.textContent = data.width + " × " + data.height + " px";
  if (refs.forgeStickerName) refs.forgeStickerName.value = data.name || "My Custom Sticker";
  refs.stickerForgeModal.hidden = false;
}

export function closeStickerForgeModal() {
  if (refs.stickerForgeModal) refs.stickerForgeModal.hidden = true;
}

export function addSticker(key) {
  const s = STICKERS[key];
  if (!s) return null;
  const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s.svg);
  loadImage(src).then((img) => {
    const newEntry = addImageNode(img, src, null, s.name);
    if (newEntry) {
      newEntry.lockAspectRatio = true;
      selectNode(newEntry.id);
      setTool("select");
    }
  });
  return s;
}

export function addStickerNode(sticker, pos) {
  setTool("select");
  const isGif = sticker.isAnimated || (sticker.mime === "image/gif") || /\.gif$/i.test(sticker.src || "");
  if (isGif) {
    const src = sticker.src || sticker.dataUrl;
    if (src && src.indexOf("data:") === 0) {
      try {
        const bin = atob(src.split(",")[1]);
        const buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        addAnimatedSticker(sticker, buf.buffer, pos);
        return;
      } catch (e) {}
    }
    if (src) {
      fetch(src)
        .then((r) => {
          if (!r.ok) throw new Error("gif fetch " + r.status);
          return r.arrayBuffer();
        })
        .then((buffer) => {
          addAnimatedSticker(sticker, buffer, pos);
        })
        .catch(() => {
          addBabaFallbackSticker(sticker, pos);
        });
      return;
    }
  }

  if (sticker.src || sticker.dataUrl) {
    loadImage(sticker.src || sticker.dataUrl).then(
      (img) => { addStaticSticker(sticker, img, pos); },
      () => { addBabaFallbackSticker(sticker, pos); }
    );
    return;
  }
  addBabaFallbackSticker(sticker, pos);
}

export function addBabaFallbackSticker(sticker, pos) {
  if (sticker._fallbackAttempted) return;
  sticker._fallbackAttempted = true;
  if (!sticker.fallbackSrc) {
    console.warn("Sticker could not be loaded and has no inline fallback:", sticker.slug || sticker.id);
    return;
  }
  loadImage(sticker.fallbackSrc).then(
    (img) => {
      addStaticSticker(sticker, img, pos);
    },
    () => {
      console.warn("Sticker inline fallback failed too:", sticker.slug || sticker.id);
    }
  );
}

export function babaProvenance(sticker) {
  return {
    babaSlug: sticker.slug || ("baba-" + (sticker.id || "sticker")),
    babaId: sticker.id || null,
    sha256: sticker.sha256 || null,
    frameCount: sticker.frameCount || 1,
    fps: typeof sticker.fps === "number" ? sticker.fps : null,
    fallbackSrc: sticker.fallbackSrc || sticker.dataUrl || null,
  };
}

export function addStaticSticker(sticker, img, pos) {
  const natW = img.naturalWidth || img.width || sticker.width || 180;
  const natH = img.naturalHeight || img.height || sticker.height || 180;
  const scale = fitToCanvas(natW, natH);
  const w = Math.round(natW * scale);
  const h = Math.round(natH * scale);
  const x = (pos && typeof pos.x === "number") ? Math.round(pos.x - w / 2) : Math.round((state.canvasW - w) / 2);
  const y = (pos && typeof pos.y === "number") ? Math.round(pos.y - h / 2) : Math.round((state.canvasH - h) / 2);

  const imageNode = new window.Konva.Image({
    image: img,
    x: x,
    y: y,
    width: w,
    height: h,
    draggable: true,
  });
  state.layer.add(imageNode);
  const entry = addEntry("sticker", sticker.name || "Sticker", imageNode, Object.assign(
    babaProvenance(sticker),
    {
      stickerSrc: sticker.src || sticker.dataUrl,
      mime: sticker.mime || (sticker.type === "svg" ? "image/svg+xml" : "image/png"),
      naturalW: natW,
      naturalH: natH,
      isAnimated: !!sticker.isAnimated,
      lockAspectRatio: true,
    }
  ));
  entry.lockAspectRatio = true;
  selectNode(entry.id);
  setTool("select");
  if (state.layer) state.layer.batchDraw();
}

export function addAnimatedSticker(sticker, buffer, pos) {
  const parsed = parseGif(buffer);
  if (!parsed) {
    loadImage(sticker.src || sticker.dataUrl).then((img) => {
      addStaticSticker(sticker, img, pos);
    });
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = parsed.width;
  canvas.height = parsed.height;
  const ctx = canvas.getContext("2d");
  ctx.putImageData(parsed.frames[0].imgData, 0, 0);

  const natW = parsed.width;
  const natH = parsed.height;
  const scale = fitToCanvas(natW, natH);
  const w = Math.round(natW * scale);
  const h = Math.round(natH * scale);
  const x = (pos && typeof pos.x === "number") ? Math.round(pos.x - w / 2) : Math.round((state.canvasW - w) / 2);
  const y = (pos && typeof pos.y === "number") ? Math.round(pos.y - h / 2) : Math.round((state.canvasH - h) / 2);

  const imageNode = new window.Konva.Image({
    image: canvas,
    x: x,
    y: y,
    width: w,
    height: h,
    draggable: true,
  });
  state.layer.add(imageNode);
  const entry = addEntry("sticker", sticker.name || "Sticker", imageNode, Object.assign(
    babaProvenance(sticker),
    {
      stickerSrc: sticker.src || sticker.dataUrl,
      mime: "image/gif",
      naturalW: natW,
      naturalH: natH,
      isAnimated: true,
      lockAspectRatio: true,
    }
  ));
  entry.lockAspectRatio = true;

  const runtime = {
    frames: parsed.frames,
    index: 0,
    lastUpdate: performance.now(),
    canvas: canvas,
    ctx: ctx,
    node: imageNode,
    parsed: true,
  };
  state.gifs.set(entry.id, runtime);
  if (state.rafId === null) state.rafId = requestAnimationFrame(tick);
  selectNode(entry.id);
  setTool("select");
  if (state.layer) state.layer.batchDraw();
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:/i.test(src)) img.crossOrigin = "anonymous";
    img.onload = () => { resolve(img); };
    img.onerror = reject;
    img.src = src;
  });
}

export function attachBlossom(entry, file, buffer) {
  if (!entry || !window.BlossomUploader || !crypto || !crypto.subtle) return;
  const mime = file && file.type ? file.type : entry.mime;
  const pending = window.BlossomUploader.upload(buffer, mime, file && file.name)
    .then((meta) => {
      entry.blossom = meta;
      if (!entry.mime) entry.mime = meta.mime;
      return meta;
    })
    .catch(() => {
      entry.blossom = null;
    });
  state.blossomPending.push(pending);
}

export function pendingBlossomReady(timeoutMs) {
  if (!state.blossomPending.length) return Promise.resolve();
  const settle = Promise.allSettled(state.blossomPending.slice());
  const deadline = new Promise((resolve) => {
    setTimeout(resolve, timeoutMs || 8000);
  });
  return Promise.race([settle, deadline]);
}

export function fitToCanvas(imgW, imgH) {
  return clamp(Math.min((state.canvasW * 0.6) / imgW, (state.canvasH * 0.6) / imgH), 0.05, 1);
}

export function addImageFromFile(file, atPointer) {
  const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name);
  if (isGif) {
    const reader = new FileReader();
    reader.onload = function () {
      const dataUrl = reader.result;
      file.arrayBuffer().then((buffer) => {
        addGifNode(dataUrl, buffer, atPointer, file);
      });
    };
    reader.readAsDataURL(file);
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  file.arrayBuffer().then((buffer) => {
    loadImage(objectUrl).then((img) => {
      addImageNode(img, objectUrl, atPointer, null, file, buffer);
    });
  }).catch(() => {
    URL.revokeObjectURL(objectUrl);
  });
}

export function addImageNode(img, src, atPointer, name, file, buffer) {
  const scale = fitToCanvas(img.width, img.height);
  const pos = atPointer || {
    x: (state.canvasW - img.width * scale) / 2,
    y: (state.canvasH - img.height * scale) / 2,
  };
  const imageNode = new window.Konva.Image({
    image: img,
    x: pos.x,
    y: pos.y,
    width: img.width * scale,
    height: img.height * scale,
    draggable: true,
  });
  state.layer.add(imageNode);
  const entry = addEntry("image", name || "Image", imageNode);
  entry.lockAspectRatio = true;
  entry.mime = file && file.type ? file.type : "image/png";
  entry.naturalW = img.naturalWidth || img.width;
  entry.naturalH = img.naturalHeight || img.height;
  if (file && buffer) attachBlossom(entry, file, buffer);
  selectNode(imageNode.id());
  setTool("select");
  if (src && src.startsWith("blob:")) URL.revokeObjectURL(src);
  if (state.layer) state.layer.batchDraw();
  return entry;
}

export function parseGif(buffer) {
  try {
    const GifReader = window.Omggif ? window.Omggif.GifReader : window.GifReader;
    if (!GifReader) return null;
    const reader = new GifReader(new Uint8Array(buffer));
    const w = reader.width;
    const h = reader.height;
    if (w === 0 || h === 0 || reader.numFrames() === 0) return null;
    const pixels = new Uint8ClampedArray(w * h * 4);
    const frames = [];
    for (let i = 0; i < reader.numFrames(); i++) {
      reader.decodeAndBlitFrameRGBA(i, pixels);
      const delay = (reader.frameInfo(i).delay || 10) * 10;
      const tmp = document.createElement("canvas");
      tmp.width = w;
      tmp.height = h;
      const tmpCtx = tmp.getContext("2d");
      const imgData = new ImageData(new Uint8ClampedArray(pixels), w, h);
      tmpCtx.putImageData(imgData, 0, 0);
      frames.push({ imgData: imgData, delay: delay, dataUrl: tmp.toDataURL() });
    }
    return { width: w, height: h, frames: frames };
  } catch (err) {
    return null;
  }
}

export function addGifNode(dataUrl, buffer, atPointer, file) {
  const parsed = parseGif(buffer);
  const source = parsed || null;
  const img = new Image();

  const canvas = document.createElement("canvas");
  if (source) {
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext("2d");
    ctx.putImageData(source.frames[0].imgData, 0, 0);
  }

  img.onload = function () {
    const w = source ? source.width : img.width;
    const h = source ? source.height : img.height;
    if (!source) {
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0);
    }
    const scale = fitToCanvas(w, h);
    const pos = atPointer || {
      x: (state.canvasW - w * scale) / 2,
      y: (state.canvasH - h * scale) / 2,
    };
    const imageNode = new window.Konva.Image({
      image: canvas,
      x: pos.x,
      y: pos.y,
      width: w * scale,
      height: h * scale,
      draggable: true,
    });
    state.layer.add(imageNode);
    const entry = addEntry("gif", "GIF", imageNode);
    entry.lockAspectRatio = true;
    entry.mime = file && file.type ? file.type : "image/gif";
    entry.naturalW = w;
    entry.naturalH = h;
    if (file && buffer) attachBlossom(entry, file, buffer);

    const runtime = {
      frames: source ? source.frames : [
        { imgData: null, delay: 100, dataUrl: dataUrl }
      ],
      index: 0,
      lastUpdate: performance.now(),
      canvas: canvas,
      ctx: canvas.getContext("2d"),
      node: imageNode,
      parsed: !!source,
    };
    state.gifs.set(entry.id, runtime);
    if (state.rafId === null) state.rafId = requestAnimationFrame(tick);
    selectNode(entry.id);
    setTool("select");
    if (state.layer) state.layer.batchDraw();
  };

  img.onerror = function () {
    if (source) {
      const scale = fitToCanvas(source.width, source.height);
      const pos = atPointer || {
        x: (state.canvasW - source.width * scale) / 2,
        y: (state.canvasH - source.height * scale) / 2,
      };
      const imageNode = new window.Konva.Image({
        image: canvas,
        x: pos.x,
        y: pos.y,
        width: source.width * scale,
        height: source.height * scale,
        draggable: true,
      });
      state.layer.add(imageNode);
      const entry = addEntry("gif", "GIF", imageNode);
      entry.lockAspectRatio = true;
      entry.mime = file && file.type ? file.type : "image/gif";
      entry.naturalW = source.width;
      entry.naturalH = source.height;
      if (file && buffer) attachBlossom(entry, file, buffer);
      const runtime = {
        frames: source.frames,
        index: 0,
        lastUpdate: performance.now(),
        canvas: canvas,
        ctx: canvas.getContext("2d"),
        node: imageNode,
        parsed: true,
      };
      state.gifs.set(entry.id, runtime);
      if (state.rafId === null) state.rafId = requestAnimationFrame(tick);
      selectNode(entry.id);
      setTool("select");
      if (state.layer) state.layer.batchDraw();
    }
  };

  img.src = dataUrl;
}

export function tick(t) {
  let dirty = false;
  state.gifs.forEach((g) => {
    if (!g.parsed || !g.frames || !g.frames.length) return;
    let guard = 0;
    while (t - g.lastUpdate >= g.frames[g.index].delay && guard < g.frames.length) {
      g.lastUpdate += g.frames[g.index].delay;
      g.index = (g.index + 1) % g.frames.length;
      guard++;
    }
    if (guard > 0) {
      g.ctx.putImageData(g.frames[g.index].imgData, 0, 0);
      dirty = true;
    }
  });
  if (dirty && state.layer) state.layer.batchDraw();
  state.videos.forEach((v) => {
    if (v.video && !v.video.paused && !v.video.ended) dirty = true;
  });
  if (dirty && state.layer) state.layer.batchDraw();
  state.rafId = requestAnimationFrame(tick);
}

let babaCatalogState = "unloaded";

export function loadBabaCatalog(force) {
  if (!refs.babaCatalogGrid) return;
  if (babaCatalogState === "loaded" && !force) return;
  if (babaCatalogState === "loading") return;
  babaCatalogState = "loading";
  showBabaGridStatus(refs.babaCatalogGrid, "loading", "Loading stickers…");

  fetch("/canvas/api/stickers/baba/")
    .then((r) => {
      if (!r.ok) throw new Error("Catalog fetch " + r.status);
      return r.json();
    })
    .then((data) => {
      babaCatalogState = "loaded";
      renderBabaCatalog((data && data.stickers) || []);
    })
    .catch((err) => {
      console.warn("Could not load /canvas/api/stickers/baba/:", err);
      babaCatalogState = "error";
      showBabaGridStatus(
        refs.babaCatalogGrid,
        "error",
        "Sticker vault unavailable. Check that iyou_baba is running.",
        "Retry",
        () => { loadBabaCatalog(true); }
      );
    });
}

export function showBabaGridStatus(container, status, message, actionLabel, onAction) {
  if (!container) return;
  container.innerHTML = "";
  container.setAttribute("data-load-state", status);
  const note = document.createElement("p");
  note.className = "baba-empty";
  note.textContent = message;
  container.appendChild(note);
  if (actionLabel && onAction) {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "baba-retry-btn";
    retry.textContent = actionLabel;
    retry.addEventListener("click", onAction);
    container.appendChild(retry);
  }
}

export function buildBabaItem(s, onPick) {
  const item = document.createElement("div");
  item.className = "baba-item";
  item.title = s.name || "Sticker";
  item.dataset.slug = s.slug || s.id || "";
  item.draggable = true;
  item.addEventListener("dragstart", (e) => {
    try {
      e.dataTransfer.setData("application/json", JSON.stringify(s));
      e.dataTransfer.setData("text/plain", s.name || "Sticker");
      e.dataTransfer.effectAllowed = "copy";
    } catch (err) {}
  });

  const preview = document.createElement("div");
  preview.className = "baba-preview";
  const img = document.createElement("img");
  img.src = s.src || s.fallbackSrc || "";
  img.alt = s.name || "Sticker";
  img.loading = "lazy";
  if (!s.src && s.fallbackSrc) img.dataset.fallback = "1";
  if (s.src) {
    img.addEventListener("error", () => {
      if (s.fallbackSrc && img.src !== s.fallbackSrc) img.src = s.fallbackSrc;
    });
  }
  preview.appendChild(img);

  if (s.isAnimated) {
    const badge = document.createElement("span");
    badge.className = "baba-anim-badge";
    badge.textContent = "GIF";
    preview.appendChild(badge);
  }

  const label = document.createElement("span");
  label.className = "baba-name";
  label.textContent = s.name || "Sticker";

  item.appendChild(preview);
  item.appendChild(label);
  item.addEventListener("click", () => {
    if (onPick) onPick(s);
  });
  return item;
}

export function renderStickerGrid(container, stickers, emptyMessage) {
  if (!container) return;
  container.innerHTML = "";
  if (!stickers || !stickers.length) {
    showBabaGridStatus(container, "empty", emptyMessage || "No stickers available.");
    return;
  }
  container.removeAttribute("data-load-state");
  stickers.forEach((s) => {
    container.appendChild(
      buildBabaItem(s, (sticker) => {
        const pos = (window.innerWidth <= 768) ? getVisibleViewportCenter() : undefined;
        addStickerNode(sticker, pos);
        toggleBabaPanel(false);
      })
    );
  });
}

export function renderBabaCatalog(stickers) {
  renderStickerGrid(refs.babaCatalogGrid, stickers, "No stickers available.");
}

let babaDrawerLoaded = false;
let babaDrawerLoading = false;

export function loadSubscribedDrawer(force) {
  const loadingEl = byId("baba-drawer-loading");
  const packsEl = byId("baba-drawer-packs");
  if (!packsEl) return;

  if (babaDrawerLoaded && !force) return;
  if (babaDrawerLoading) return;
  babaDrawerLoading = true;

  if (loadingEl) {
    loadingEl.hidden = false;
    loadingEl.classList.remove("hidden");
  }

  fetch("/canvas/api/stickers/drawer/")
    .then((r) => {
      if (!r.ok) throw new Error("Drawer fetch " + r.status);
      return r.json();
    })
    .then((data) => {
      babaDrawerLoading = false;
      babaDrawerLoaded = true;
      if (loadingEl) {
        loadingEl.hidden = true;
        loadingEl.classList.add("hidden");
      }
      renderSubscribedPacks(packsEl, data);
    })
    .catch((err) => {
      babaDrawerLoading = false;
      console.warn("Could not load /canvas/api/stickers/drawer/:", err);
      if (loadingEl) {
        loadingEl.hidden = true;
        loadingEl.classList.add("hidden");
      }
      packsEl.innerHTML = "";
      const errCard = document.createElement("div");
      errCard.className = "rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/40 p-4 text-center text-xs text-rose-700 dark:text-rose-300";
      errCard.innerHTML = '<p class="mb-2">Could not sync your sovereign drawer.</p><button type="button" class="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded font-mono text-xs">Retry</button>';
      errCard.querySelector("button").addEventListener("click", () => {
        loadSubscribedDrawer(true);
      });
      packsEl.appendChild(errCard);
    });
}

export function renderSubscribedPacks(packsEl, data) {
  packsEl.innerHTML = "";

  if (!data || !data.authenticated) {
    const authCard = document.createElement("div");
    authCard.className = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 p-5 text-center shadow-sm";
    authCard.innerHTML =
      '<div class="w-10 h-10 mx-auto mb-3 rounded-full bg-fuchsia-100 dark:bg-fuchsia-950/60 flex items-center justify-center text-fuchsia-600 dark:text-fuchsia-400 text-lg">🔑</div>' +
      '<h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">Sign in with Sovereign Key</h4>' +
      '<p class="text-xs text-slate-600 dark:text-slate-400 mb-4">Sign in with Sovereign Key to access your custom sticker drawer</p>' +
      '<a href="/oidc/authenticate/" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white transition-colors shadow-sm">🔑 Authenticate</a>';
    packsEl.appendChild(authCard);
    return;
  }

  const packs = data.packs || [];
  if (!packs.length) {
    const emptyCard = document.createElement("div");
    emptyCard.className = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 p-5 text-center shadow-sm";
    emptyCard.innerHTML =
      '<div class="w-10 h-10 mx-auto mb-3 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-lg">📦</div>' +
      '<h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">Your drawer is empty</h4>' +
      '<p class="text-xs text-slate-600 dark:text-slate-400 mb-4">Your drawer is empty. Browse baba.iyou.me to subscribe to packs!</p>' +
      '<a href="https://baba.iyou.me" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white transition-colors shadow-sm">Browse baba.iyou.me</a>';
    packsEl.appendChild(emptyCard);
    return;
  }

  packs.forEach((pack) => {
    const packSection = document.createElement("div");
    packSection.className = "pack-section space-y-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0";

    const packHeader = document.createElement("div");
    packHeader.className = "flex items-center justify-between px-1";

    const packTitle = document.createElement("h4");
    packTitle.className = "text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5";

    const icon = document.createElement("span");
    icon.className = "text-fuchsia-500";
    icon.textContent = "📁";
    packTitle.appendChild(icon);

    const titleText = document.createTextNode(" " + (pack.title || "Untitled Pack"));
    packTitle.appendChild(titleText);

    const countSpan = document.createElement("span");
    countSpan.className = "text-[10px] font-normal text-slate-500 dark:text-slate-400 ml-1";
    countSpan.textContent = "(" + (pack.sticker_count || (pack.stickers && pack.stickers.length) || 0) + ")";
    packTitle.appendChild(countSpan);

    packHeader.appendChild(packTitle);
    packSection.appendChild(packHeader);

    const grid = document.createElement("div");
    grid.className = "baba-grid";

    (pack.stickers || []).forEach((sticker) => {
      const item = buildBabaItem(sticker, (s) => {
        const pos = (window.innerWidth <= 768) ? getVisibleViewportCenter() : undefined;
        addStickerNode(s, pos);
        toggleBabaPanel(false);
      });
      grid.appendChild(item);
    });

    packSection.appendChild(grid);
    packsEl.appendChild(packSection);
  });
}

let babaVolumesLoaded = false;
let babaVolumesLoading = false;

export function loadOfficialVolumes(force) {
  const loadingEl = byId("baba-volumes-loading");
  const listEl = byId("baba-volumes-list");
  if (!listEl) return;

  if (babaVolumesLoaded && !force) return;
  if (babaVolumesLoading) return;
  babaVolumesLoading = true;

  if (loadingEl) {
    loadingEl.hidden = false;
    loadingEl.classList.remove("hidden");
  }

  fetch("/canvas/api/stickers/volumes/")
    .then((r) => {
      if (!r.ok) throw new Error("Volumes fetch " + r.status);
      return r.json();
    })
    .then((data) => {
      babaVolumesLoading = false;
      babaVolumesLoaded = true;
      if (loadingEl) {
        loadingEl.hidden = true;
        loadingEl.classList.add("hidden");
      }
      renderOfficialVolumes(listEl, data);
    })
    .catch((err) => {
      babaVolumesLoading = false;
      console.warn("Could not load /canvas/api/stickers/volumes/:", err);
      if (loadingEl) {
        loadingEl.hidden = true;
        loadingEl.classList.add("hidden");
      }
      listEl.innerHTML = "";
      const errCard = document.createElement("div");
      errCard.className = "rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/40 p-4 text-center text-xs text-rose-700 dark:text-rose-300";
      errCard.innerHTML = '<p class="mb-2">Could not load curated volumes.</p><button type="button" class="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded font-mono text-xs">Retry</button>';
      errCard.querySelector("button").addEventListener("click", () => {
        loadOfficialVolumes(true);
      });
      listEl.appendChild(errCard);
    });
}

export function renderOfficialVolumes(listEl, data) {
  listEl.innerHTML = "";
  const volumes = (data && data.volumes) || [];
  if (!volumes.length) {
    const emptyCard = document.createElement("div");
    emptyCard.className = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 p-5 text-center shadow-sm";
    emptyCard.innerHTML =
      '<div class="w-10 h-10 mx-auto mb-3 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-lg">📦</div>' +
      '<h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">No Curated Volumes Found</h4>' +
      '<p class="text-xs text-slate-600 dark:text-slate-400">Official preset volumes are temporarily unavailable.</p>';
    listEl.appendChild(emptyCard);
    return;
  }

  volumes.forEach((vol) => {
    const section = document.createElement("div");
    section.className = "volume-section space-y-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0";

    const header = document.createElement("div");
    header.className = "flex items-center justify-between px-1";

    const titleWrap = document.createElement("div");
    titleWrap.className = "flex items-center gap-1.5";

    const icon = document.createElement("span");
    icon.className = "text-fuchsia-500";
    icon.textContent = "📦";
    titleWrap.appendChild(icon);

    const titleH4 = document.createElement("h4");
    titleH4.className = "text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider";
    titleH4.textContent = vol.title || "Preset Volume";
    titleWrap.appendChild(titleH4);

    const countSpan = document.createElement("span");
    countSpan.className = "text-[10px] font-normal text-slate-500 dark:text-slate-400 ml-1";
    countSpan.textContent = "(" + (vol.sticker_count || (vol.stickers && vol.stickers.length) || 0) + ")";
    titleWrap.appendChild(countSpan);

    header.appendChild(titleWrap);

    if (vol.category) {
      const badge = document.createElement("span");
      badge.className = "px-1.5 py-0.5 text-[10px] font-mono uppercase rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300";
      badge.textContent = vol.category;
      header.appendChild(badge);
    }

    section.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "baba-grid";

    (vol.stickers || []).forEach((sticker) => {
      const item = buildBabaItem(sticker, (s) => {
        const pos = (window.innerWidth <= 768) ? getVisibleViewportCenter() : undefined;
        addStickerNode(s, pos);
        toggleBabaPanel(false);
      });
      grid.appendChild(item);
    });

    section.appendChild(grid);
    listEl.appendChild(section);
  });
}

const BABA_TAB_ACTIVE = "baba-subtab px-2.5 py-1 text-xs font-mono font-bold rounded-lg transition-colors bg-fuchsia-600 text-white shrink-0";
const BABA_TAB_INACTIVE = "baba-subtab px-2.5 py-1 text-xs font-mono font-medium rounded-lg transition-colors text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white shrink-0";

export function switchBabaTab(tab) {
  const tabEssentials = byId("baba-tab-essentials");
  const tabVolumes = byId("baba-tab-volumes");
  const tabDrawer = byId("baba-tab-drawer");
  const tabVault = byId("baba-tab-vault");
  const catTab = byId("baba-catalog-tab");
  const essentialsCont = byId("baba-essentials-container");
  const volumesCont = byId("baba-volumes-container");
  const drawerCont = byId("baba-drawer-container");
  const vaultTab = byId("baba-vault-tab");
  const vaultGrid = byId("baba-vault-grid");

  const setVisible = (el, visible) => {
    if (!el) return;
    el.hidden = !visible;
    if (visible) {
      el.classList.remove("hidden");
    } else {
      el.classList.add("hidden");
    }
  };

  if (tab === "essentials" || tab === "catalog") {
    if (tabEssentials) tabEssentials.className = BABA_TAB_ACTIVE;
    if (tabVolumes) tabVolumes.className = BABA_TAB_INACTIVE;
    if (tabDrawer) tabDrawer.className = BABA_TAB_INACTIVE;
    if (tabVault) tabVault.className = BABA_TAB_INACTIVE;
    setVisible(catTab, true);
    setVisible(essentialsCont, true);
    setVisible(volumesCont, false);
    setVisible(drawerCont, false);
    setVisible(vaultTab, false);
    loadBabaCatalog();
  } else if (tab === "volumes") {
    if (tabVolumes) tabVolumes.className = BABA_TAB_ACTIVE;
    if (tabEssentials) tabEssentials.className = BABA_TAB_INACTIVE;
    if (tabDrawer) tabDrawer.className = BABA_TAB_INACTIVE;
    if (tabVault) tabVault.className = BABA_TAB_INACTIVE;
    setVisible(catTab, false);
    setVisible(essentialsCont, false);
    setVisible(volumesCont, true);
    setVisible(drawerCont, false);
    setVisible(vaultTab, false);
    loadOfficialVolumes();
  } else if (tab === "drawer") {
    if (tabDrawer) tabDrawer.className = BABA_TAB_ACTIVE;
    if (tabEssentials) tabEssentials.className = BABA_TAB_INACTIVE;
    if (tabVolumes) tabVolumes.className = BABA_TAB_INACTIVE;
    if (tabVault) tabVault.className = BABA_TAB_INACTIVE;
    setVisible(catTab, false);
    setVisible(essentialsCont, false);
    setVisible(volumesCont, false);
    setVisible(drawerCont, true);
    setVisible(vaultTab, false);
    loadSubscribedDrawer();
  } else if (tab === "vault") {
    if (tabVault) tabVault.className = BABA_TAB_ACTIVE;
    if (tabEssentials) tabEssentials.className = BABA_TAB_INACTIVE;
    if (tabVolumes) tabVolumes.className = BABA_TAB_INACTIVE;
    if (tabDrawer) tabDrawer.className = BABA_TAB_INACTIVE;
    setVisible(catTab, false);
    setVisible(essentialsCont, false);
    setVisible(volumesCont, false);
    setVisible(drawerCont, false);
    setVisible(vaultTab, true);
    setVisible(vaultGrid, true);
    loadBabaVault();
  }
}

export function initBabaDrawerTab() {
  const tabDrawer = byId("baba-tab-drawer");
  if (!tabDrawer) return;
  tabDrawer.hidden = false;
  tabDrawer.classList.remove("hidden");
}

export function loadBabaVault() {
  if (!refs.babaVaultGrid) return;
  babaVault.getAll().then((items) => {
    refs.babaVaultGrid.innerHTML = "";
    if (!items || !items.length) {
      refs.babaVaultGrid.innerHTML = '<p class="baba-empty">No custom stickers yet.<br>Upload one above!</p>';
      return;
    }
    items.forEach((item) => {
      const el = document.createElement("div");
      el.className = "baba-item";
      el.title = item.name;
      el.dataset.id = item.id;
      el.innerHTML =
        '<div class="baba-preview"><img src="' + item.dataUrl + '" alt="' + item.name + '"></div>' +
        '<span class="baba-name">' + item.name + '</span>' +
        '<button class="baba-del-btn" title="Delete custom sticker">✕</button>';

      el.querySelector(".baba-del-btn").addEventListener("click", (e) => {
        e.stopPropagation();
        babaVault.delete(item.id).then(() => {
          loadBabaVault();
        });
      });

      el.addEventListener("click", () => {
        addStickerNode({
          id: item.id,
          slug: "custom-" + item.id,
          name: item.name,
          src: item.dataUrl,
          dataUrl: item.dataUrl,
          width: item.width,
          height: item.height,
          mime: item.mime,
          isAnimated: item.isAnimated,
        });
        toggleBabaPanel(false);
      });

      refs.babaVaultGrid.appendChild(el);
    });
  });
}
