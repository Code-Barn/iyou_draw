(function () {
  "use strict";

  var PRESETS = { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] };
  var FONTS = {
    sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    mono: "'SF Mono', SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
    script: "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive"
  };
  var PILL_PAD_X = 18;
  var PILL_PAD_Y = 10;
  var HISTORY_DEPTH = 30;
  var TEXT_ATTRS = [
    "text", "fontSize", "fontFamily", "fontStyle", "fontVariant", "fill",
    "align", "stroke", "strokeWidth", "lineHeight", "letterSpacing",
    "padding", "wrap", "width",
    "shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY"
  ];

  var body = document.body;
  var host = document.getElementById("canvas-host");
  var workspace = document.getElementById("workspace");
  var layerList = document.getElementById("layer-list");
  var layerCount = document.getElementById("layer-count");
  var layersEmpty = document.getElementById("layers-empty");
  var titleInput = document.getElementById("project-title");
  var saveStatus = document.getElementById("save-status");
  var zoomLabel = document.getElementById("zoom-label");
  var fileInput = document.getElementById("file-input");
  var ratioGroup = document.getElementById("ratio-group");
  var customW = document.getElementById("custom-w");
  var customH = document.getElementById("custom-h");
  var undoBtn = document.getElementById("btn-undo");
  var redoBtn = document.getElementById("btn-redo");
  var textToolbar = document.getElementById("text-toolbar");
  var ttFont = document.getElementById("tt-font");
  var ttSizeRange = document.getElementById("tt-size-range");
  var ttSizeNum = document.getElementById("tt-size-num");
  var ttFill = document.getElementById("tt-fill");
  var ttStroke = document.getElementById("tt-stroke");
  var ttStrokeWidth = document.getElementById("tt-stroke-width");
  var ttPill = document.getElementById("tt-pill");
  var ttPillColor = document.getElementById("tt-pill-color");
  var ttShadow = document.getElementById("tt-shadow");
  var ttShadowX = document.getElementById("tt-shadow-x");
  var ttShadowY = document.getElementById("tt-shadow-y");
  var ttShadowBlur = document.getElementById("tt-shadow-blur");
  var ttShadowColor = document.getElementById("tt-shadow-color");
  var ttShadowControls = document.getElementById("tt-shadow-controls");
  var exportBadge = document.getElementById("export-badge");

  var projectId = body.dataset.projectId || null;
  var projectTitle = body.dataset.projectTitle || "Untitled Collage";
  var canvasW = parseInt(body.dataset.projectWidth, 10) || 1080;
  var canvasH = parseInt(body.dataset.projectHeight, 10) || 1920;
  var aspectRatio = body.dataset.projectRatio || "9:16";

  var stage = new Konva.Stage({ container: host, width: canvasW, height: canvasH });
  var layer = new Konva.Layer();
  stage.add(layer);

  var transformer = new Konva.Transformer({
    rotateEnabled: true,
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
  layer.add(transformer);

  var uidCounter = 1;
  var layerMap = new Map();
  var layers = [];
  var selectedId = null;
  var tool = "select";
  var brushColor = "#ffffff";
  var brushSize = 6;
  var drawing = false;
  var drawingLine = null;
  var gifs = new Map();
  var rafId = null;
  var historyStates = [];
  var historyIndex = -1;
  var recording = true;
  var videoRecording = false;

  function uid() {
    return "node-" + uidCounter++;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function ratioLabel(w, h) {
    var gcd = function (a, b) { return b ? gcd(b, a % b) : a; };
    var g = gcd(w, h);
    return (w / g) + ":" + (h / g);
  }

  function hostRect() {
    return host.getBoundingClientRect();
  }

  function workspaceRect() {
    return workspace.getBoundingClientRect();
  }

  function applyCanvasSize(w, h) {
    canvasW = w;
    canvasH = h;
    stage.width(w);
    stage.height(h);
    host.style.width = w + "px";
    host.style.height = h + "px";
    aspectRatio = ratioLabel(w, h);
    fitStage();
  }

  function fitStage() {
    var ws = workspaceRect();
    var pad = 32;
    var scale = clamp(
      Math.min((ws.width - pad) / canvasW, (ws.height - pad) / canvasH),
      0.05,
      3
    );
    stage.scale({ x: scale, y: scale });
    var hr = hostRect();
    stage.position({
      x: (hr.width - canvasW * scale) / 2,
      y: (hr.height - canvasH * scale) / 2,
    });
    updateZoomLabel();
  }

  function zoomBy(factor, point) {
    var oldScale = stage.scaleX();
    var newScale = clamp(oldScale * factor, 0.05, 8);
    var scaleBy = newScale / oldScale;
    var p = point || { x: hostRect().width / 2, y: hostRect().height / 2 };
    stage.scale({ x: newScale, y: newScale });
    stage.position({
      x: p.x - (p.x - stage.x()) * scaleBy,
      y: p.y - (p.y - stage.y()) * scaleBy,
    });
    updateZoomLabel();
  }

  function updateZoomLabel() {
    zoomLabel.textContent = Math.round(stage.scaleX() * 100) + "%";
  }

  function stagePointer() {
    return stage.getPointerPosition() || { x: canvasW / 2, y: canvasH / 2 };
  }

  function setRatioButtons() {
    ratioGroup.querySelectorAll(".btn-ratio").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.ratio === aspectRatio);
    });
    ratioGroup.classList.toggle("show-custom", aspectRatio === "custom");
  }

  function applyRatio(ratio, w, h) {
    aspectRatio = ratio;
    applyCanvasSize(w, h);
    setRatioButtons();
    pushHistory();
  }

  function reapplyZOrder() {
    layers.slice().reverse().forEach(function (entry, i) {
      entry.node.zIndex(i);
    });
    transformer.moveToTop();
  }

  function nodeIdFor(node) {
    var n = node;
    while (n && n !== layer) {
      if (n.id()) return n.id();
      n = n.getParent();
    }
    return null;
  }

  function addEntry(type, name, node, extra) {
    var entry = Object.assign({
      id: node.id() || uid(),
      type: type,
      name: name,
      visible: true,
      locked: false,
      node: node,
    }, extra || {});
    if (!node.id()) node.id(entry.id);
    layerMap.set(entry.id, entry);
    layers.unshift(entry);
    node.moveToTop();
    transformer.moveToTop();
    wireHistoryEvents(node);
    layoutPill(node);
    renderLayers();
    pushHistory();
    return entry;
  }

  function wireHistoryEvents(node) {
    node.on("dragend", function () {
      layer.batchDraw();
      pushHistory();
    });
    node.on("transformend", function () {
      layer.batchDraw();
      pushHistory();
    });
  }

  function removeEntry(id) {
    var entry = layerMap.get(id);
    if (!entry) return;
    if (selectedId === id) deselect();
    if (gifs.has(id)) {
      gifs.delete(id);
      if (gifs.size === 0 && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
    entry.node.destroy();
    layerMap.delete(id);
    layers = layers.filter(function (e) { return e.id !== id; });
    renderLayers();
  }

  function entryText(entry) {
    return entry.textNode || entry.node;
  }

  function createTextNode(a) {
    var text = new Konva.Text({
      x: a.background ? PILL_PAD_X : (a.x || 0),
      y: a.background ? PILL_PAD_Y : (a.y || 0),
      text: a.text || "",
      fontSize: a.fontSize || 64,
      fontFamily: a.fontFamily || FONTS.sans,
      fontStyle: a.fontStyle,
      fontVariant: a.fontVariant,
      fill: a.fill || "#ffffff",
      align: a.align,
      stroke: a.stroke,
      strokeWidth: a.strokeWidth,
      lineHeight: a.lineHeight,
      letterSpacing: a.letterSpacing,
      padding: a.padding,
      wrap: a.wrap,
      width: a.width,
      shadowColor: a.shadowColor,
      shadowBlur: a.shadowBlur,
      shadowOffsetX: a.shadowOffsetX,
      shadowOffsetY: a.shadowOffsetY,
      draggable: true
    });
    text.textNode = text;
    if (!a.background) return text;

    var group = new Konva.Group({
      x: a.x || 0,
      y: a.y || 0,
      rotation: a.rotation,
      scaleX: a.scaleX,
      scaleY: a.scaleY,
      opacity: a.opacity,
      draggable: true
    });
    var rect = new Konva.Rect({
      x: 0,
      y: 0,
      fill: a.background.fill || "#4f8cff",
      cornerRadius: a.background.cornerRadius,
      shadowColor: a.shadowColor,
      shadowBlur: a.shadowBlur,
      shadowOffsetX: a.shadowOffsetX,
      shadowOffsetY: a.shadowOffsetY
    });
    group.add(rect);
    group.add(text);
    group.textNode = text;
    group.pillRect = rect;
    return group;
  }

  function layoutPill(node) {
    if (!node || !node.pillRect) return;
    var text = node.textNode;
    var rect = node.pillRect;
    var m = text.getClientRect();
    var w = m.width || text.width() || 20;
    var h = m.height || (text.fontSize() || 20);
    rect.width(w + PILL_PAD_X * 2);
    rect.height(h + PILL_PAD_Y * 2);
    rect.cornerRadius(Math.min(rect.height() / 2, 32));
  }

  function moveLayer(id, dir) {
    var idx = layers.findIndex(function (e) { return e.id === id; });
    var target = idx + dir;
    if (idx < 0 || target < 0 || target >= layers.length) return;
    var tmp = layers[idx];
    layers[idx] = layers[target];
    layers[target] = tmp;
    reapplyZOrder();
    renderLayers();
    pushHistory();
  }

  function setEntryVisible(id, visible) {
    var entry = layerMap.get(id);
    if (!entry) return;
    entry.visible = visible;
    entry.node.visible(visible);
    layer.batchDraw();
    renderLayers();
  }

  function setEntryLocked(id, locked) {
    var entry = layerMap.get(id);
    if (!entry) return;
    entry.locked = locked;
    entry.node.draggable(!locked);
    renderLayers();
  }

  function layerBtn(label, title, onClick, danger) {
    var b = document.createElement("button");
    b.className = "layer-btn" + (danger ? " danger" : "");
    b.textContent = label;
    b.title = title;
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      onClick();
    });
    return b;
  }

  function renderLayers() {
    layerList.innerHTML = "";
    layerCount.textContent = layers.length;
    layersEmpty.style.display = layers.length ? "none" : "block";

    var icons = { text: "T", shape: "▭", image: "🖼", gif: "🎞", line: "✏️" };

    layers.forEach(function (entry) {
      var li = document.createElement("li");
      li.className = "layer-item";
      if (entry.id === selectedId) li.classList.add("selected");
      if (entry.locked) li.classList.add("locked");
      if (!entry.visible) li.classList.add("hidden");
      li.dataset.id = entry.id;

      var icon = document.createElement("span");
      icon.className = "layer-type";
      icon.textContent = icons[entry.type] || "•";

      var name = document.createElement("span");
      name.className = "layer-name";
      name.textContent = entry.name;

      var controls = document.createElement("span");
      controls.className = "layer-controls";
      controls.appendChild(layerBtn("↑", "Move up", function () { moveLayer(entry.id, -1); }));
      controls.appendChild(layerBtn("↓", "Move down", function () { moveLayer(entry.id, 1); }));
      controls.appendChild(layerBtn(entry.locked ? "🔒" : "🔓", entry.locked ? "Unlock" : "Lock", function () {
        setEntryLocked(entry.id, !entry.locked);
      }));
      controls.appendChild(layerBtn(entry.visible ? "👁" : "🚫", entry.visible ? "Hide" : "Show", function () {
        setEntryVisible(entry.id, !entry.visible);
      }));
      controls.appendChild(layerBtn("✕", "Delete", function () {
        pushHistory();
        removeEntry(entry.id);
      }, true));

      li.appendChild(icon);
      li.appendChild(name);
      li.appendChild(controls);
      li.addEventListener("click", function () {
        if (!entry.locked) selectNode(entry.id);
      });
      layerList.appendChild(li);
    });
  }

  function selectNode(id) {
    var entry = layerMap.get(id);
    if (!entry || entry.locked) return;
    deselect(true);
    selectedId = id;
    if (!videoRecording) {
      transformer.attachTo(entry.node);
      transformer.moveToTop();
    }
    showTextToolbar(entry);
    layer.batchDraw();
    renderLayers();
  }

  function deselect(skipRender) {
    if (selectedId) {
      transformer.detach();
      selectedId = null;
      if (!skipRender) renderLayers();
    }
    hideTextToolbar();
    layer.batchDraw();
  }

  function startTextEdit(entry) {
    var node = entryText(entry);
    var pos = node.getAbsolutePosition();
    var scale = stage.scaleX();
    var hr = hostRect();
    var screenX = hr.left + stage.x() + pos.x * scale;
    var screenY = hr.top + stage.y() + pos.y * scale;
    var textW = node.width() || node.getClientRect().width || 200;

    var textarea = document.createElement("textarea");
    textarea.value = node.text();
    textarea.style.position = "fixed";
    textarea.style.left = screenX + "px";
    textarea.style.top = screenY + "px";
    textarea.style.width = Math.max((textW * scale) + 8, 80) + "px";
    textarea.style.fontSize = (node.fontSize() * scale) + "px";
    textarea.style.fontFamily = node.fontFamily();
    textarea.style.fontStyle = node.fontStyle();
    textarea.style.lineHeight = node.lineHeight();
    textarea.style.color = node.fill() || "#ffffff";
    textarea.style.background = "rgba(0,0,0,0.7)";
    textarea.style.border = "1px solid #4f8cff";
    textarea.style.borderRadius = "4px";
    textarea.style.padding = "4px";
    textarea.style.outline = "none";
    textarea.style.overflow = "hidden";
    textarea.style.resize = "none";
    textarea.style.zIndex = "30";
    document.body.appendChild(textarea);

    textarea.focus();
    textarea.select();

    function updateText() {
      node.text(textarea.value);
      layoutPill(entry.node);
      layer.batchDraw();
    }

    function finish() {
      node.text(textarea.value.replace(/\n$/, ""));
      layoutPill(entry.node);
      textarea.remove();
      layer.batchDraw();
      window.removeEventListener("keydown", onKey);
      pushHistory();
    }

    function onKey(e) {
      if (e.key === "Escape") {
        finish();
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        finish();
      }
    }

    textarea.addEventListener("input", updateText);
    textarea.addEventListener("blur", finish);
    window.addEventListener("keydown", onKey);
  }

  function makeEditableText(initialText, x, y) {
    var node = createTextNode({
      x: x,
      y: y,
      text: initialText,
      fontSize: 64,
      fontFamily: FONTS.sans,
      fill: "#ffffff"
    });
    layer.add(node);
    var entry = addEntry("text", "Text", node, { textNode: node.textNode || node, background: null });
    startTextEdit(entry);
    selectNode(entry.id);
    return entry;
  }

  function addTextTool() {
    var c = stage.getSize();
    makeEditableText("Double-click to edit", c.width / 2 - 180, c.height / 2 - 40);
  }

  function addShapeTool() {
    var w = 220;
    var h = 140;
    var rect = new Konva.Rect({
      x: (canvasW - w) / 2,
      y: (canvasH - h) / 2,
      width: w,
      height: h,
      fill: "#4f8cff",
      stroke: "#ffffff",
      strokeWidth: 2,
      cornerRadius: 8,
      draggable: true,
    });
    layer.add(rect);
    var entry = addEntry("shape", "Shape", rect);
    selectNode(entry.id);
    return entry;
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  function fitToCanvas(imgW, imgH) {
    return clamp(Math.min((canvasW * 0.6) / imgW, (canvasH * 0.6) / imgH), 0.05, 1);
  }

  function addImageFromFile(file, atPointer) {
    var isGif = file.type === "image/gif" || /\.gif$/i.test(file.name);
    if (isGif) {
      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = reader.result;
        file.arrayBuffer().then(function (buffer) {
          addGifNode(dataUrl, buffer, atPointer);
        });
      };
      reader.readAsDataURL(file);
      return;
    }

    var objectUrl = URL.createObjectURL(file);
    loadImage(objectUrl).then(function (img) {
      addImageNode(img, objectUrl, atPointer);
    }).catch(function () {
      URL.revokeObjectURL(objectUrl);
    });
  }

  function addImageNode(img, src, atPointer) {
    var scale = fitToCanvas(img.width, img.height);
    var pos = atPointer || {
      x: (canvasW - img.width * scale) / 2,
      y: (canvasH - img.height * scale) / 2,
    };
    var imageNode = new Konva.Image({
      image: img,
      x: pos.x,
      y: pos.y,
      width: img.width * scale,
      height: img.height * scale,
      draggable: true,
    });
    layer.add(imageNode);
    addEntry("image", "Image", imageNode);
    selectNode(imageNode.id());
    URL.revokeObjectURL(src);
    layer.batchDraw();
  }

  function parseGif(buffer) {
    try {
      var reader = new GifReader(new Uint8Array(buffer));
      var w = reader.width;
      var h = reader.height;
      if (w === 0 || h === 0 || reader.numFrames() === 0) return null;
      var pixels = new Uint8ClampedArray(w * h * 4);
      var frames = [];
      for (var i = 0; i < reader.numFrames(); i++) {
        reader.decodeAndBlitFrameRGBA(i, pixels);
        var delay = (reader.frameInfo(i).delay || 10) * 10;
        var tmp = document.createElement("canvas");
        tmp.width = w;
        tmp.height = h;
        var tmpCtx = tmp.getContext("2d");
        var imgData = new ImageData(new Uint8ClampedArray(pixels), w, h);
        tmpCtx.putImageData(imgData, 0, 0);
        frames.push({ imgData: imgData, delay: delay, dataUrl: tmp.toDataURL() });
      }
      return { width: w, height: h, frames: frames };
    } catch (err) {
      return null;
    }
  }

  function addGifNode(dataUrl, buffer, atPointer) {
    var parsed = parseGif(buffer);
    var source = parsed || null;
    var img = new Image();

    var canvas = document.createElement("canvas");
    if (source) {
      canvas.width = source.width;
      canvas.height = source.height;
      var ctx = canvas.getContext("2d");
      ctx.putImageData(source.frames[0].imgData, 0, 0);
    }

    img.onload = function () {
      var w = source ? source.width : img.width;
      var h = source ? source.height : img.height;
      if (!source) {
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0);
      }
      var scale = fitToCanvas(w, h);
      var pos = atPointer || {
        x: (canvasW - w * scale) / 2,
        y: (canvasH - h * scale) / 2,
      };
      var imageNode = new Konva.Image({
        image: canvas,
        x: pos.x,
        y: pos.y,
        width: w * scale,
        height: h * scale,
        draggable: true,
      });
      layer.add(imageNode);
      var entry = addEntry("gif", "GIF", imageNode);

      var runtime = {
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
      gifs.set(entry.id, runtime);
      if (rafId === null) rafId = requestAnimationFrame(tick);
      selectNode(entry.id);
      layer.batchDraw();
    };

    img.onerror = function () {
      if (source) {
        var scale = fitToCanvas(source.width, source.height);
        var pos = atPointer || {
          x: (canvasW - source.width * scale) / 2,
          y: (canvasH - source.height * scale) / 2,
        };
        var imageNode = new Konva.Image({
          image: canvas,
          x: pos.x,
          y: pos.y,
          width: source.width * scale,
          height: source.height * scale,
          draggable: true,
        });
        layer.add(imageNode);
        var entry = addEntry("gif", "GIF", imageNode);
        var runtime = {
          frames: source.frames,
          index: 0,
          lastUpdate: performance.now(),
          canvas: canvas,
          ctx: canvas.getContext("2d"),
          node: imageNode,
          parsed: true,
        };
        gifs.set(entry.id, runtime);
        if (rafId === null) rafId = requestAnimationFrame(tick);
        selectNode(entry.id);
        layer.batchDraw();
      }
    };

    img.src = dataUrl;
  }

  function tick(t) {
    var dirty = false;
    gifs.forEach(function (g) {
      if (!g.parsed || !g.frames || !g.frames.length) return;
      var guard = 0;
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
    if (dirty) layer.batchDraw();
    rafId = requestAnimationFrame(tick);
  }

  function setTool(next) {
    tool = next;
    document.querySelectorAll(".tool").forEach(function (t) {
      t.classList.toggle("active", t.id === "tool-" + next);
    });
    if (tool !== "select") deselect();
  }

  function startDraw() {
    var pos = stagePointer();
    var isEraser = tool === "eraser";
    drawingLine = new Konva.Line({
      points: [pos.x, pos.y],
      stroke: isEraser ? "#000000" : brushColor,
      strokeWidth: isEraser ? brushSize * 3 : brushSize,
      lineCap: "round",
      lineJoin: "round",
      globalCompositeOperation: isEraser ? "destination-out" : "source-over",
    });
    layer.add(drawingLine);
    drawing = true;
  }

  function moveDraw() {
    if (!drawing) return;
    var pos = stagePointer();
    var pts = drawingLine.points();
    pts.push(pos.x, pos.y);
    drawingLine.points(pts);
    layer.batchDraw();
  }

  function endDraw() {
    if (!drawing || !drawingLine) return;
    drawing = false;
    var pts = drawingLine.points();
    if (pts.length < 4) {
      var p = stagePointer();
      pts.push(p.x, p.y);
      drawingLine.points(pts);
    }
    addEntry("line", tool === "eraser" ? "Eraser" : "Brush", drawingLine);
    drawingLine = null;
    layer.batchDraw();
  }

  function onStageClick() {
    if (tool !== "select") return;
    var shape = stage.getIntersection(stagePointer());
    if (shape && shape !== transformer) {
      var id = nodeIdFor(shape);
      if (id) selectNode(id);
    } else {
      deselect();
    }
  }

  function onStageDblClick() {
    if (tool !== "select") return;
    var shape = stage.getIntersection(stagePointer());
    if (shape && shape.getType && shape.className === "Text") {
      var id = nodeIdFor(shape);
      var entry = id && layerMap.get(id);
      if (entry && !entry.locked) {
        selectNode(id);
        startTextEdit(entry);
        return;
      }
    }
    var pos = stagePointer();
    makeEditableText("New text", pos.x, pos.y);
  }

  function clearCanvas() {
    pushHistory();
    purgeAllNodes();
    renderLayers();
    layer.batchDraw();
  }

  // ---------- history ----------

  function snapshotState() {
    return JSON.stringify(buildManifest());
  }

  function seedHistory() {
    historyStates = [snapshotState()];
    historyIndex = 0;
    updateHistoryButtons();
  }

  function pushHistory() {
    if (!recording) return;
    var s = snapshotState();
    if (historyStates[historyIndex] === s) return;
    historyStates = historyStates.slice(0, historyIndex + 1);
    historyStates.push(s);
    if (historyStates.length > HISTORY_DEPTH) historyStates.shift();
    historyIndex = historyStates.length - 1;
    updateHistoryButtons();
  }

  function applyHistoryState(serialized) {
    recording = false;
    purgeAllNodes();
    try {
      restoreManifest(JSON.parse(serialized));
    } catch (e) {}
    recording = true;
    updateHistoryButtons();
  }

  function undo() {
    if (historyIndex <= 0) return;
    historyIndex--;
    applyHistoryState(historyStates[historyIndex]);
  }

  function redo() {
    if (historyIndex >= historyStates.length - 1) return;
    historyIndex++;
    applyHistoryState(historyStates[historyIndex]);
  }

  function updateHistoryButtons() {
    if (undoBtn) undoBtn.disabled = historyIndex <= 0;
    if (redoBtn) redoBtn.disabled = historyIndex >= historyStates.length - 1;
  }

  function purgeAllNodes() {
    transformer.detach();
    selectedId = null;
    hideTextToolbar();
    layers.forEach(function (entry) { entry.node.destroy(); });
    layerMap.clear();
    layers = [];
    gifs.clear();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    layer.batchDraw();
  }

  // ---------- text toolbar ----------

  function selectedTextEntry() {
    if (!selectedId) return null;
    var e = layerMap.get(selectedId);
    if (!e || e.type !== "text") return null;
    return e;
  }

  function normalizeColor(c, fallback) {
    if (typeof c === "string" && c.charAt(0) === "#" && (c.length === 4 || c.length === 7)) return c;
    return fallback || "#000000";
  }

  function fontKeyFor(family) {
    for (var k in FONTS) {
      if (FONTS[k] === family) return k;
    }
    return "sans";
  }

  function hideTextToolbar() {
    if (textToolbar) textToolbar.hidden = true;
  }

  function showTextToolbar(entry) {
    if (!textToolbar) return;
    if (!entry || entry.type !== "text") {
      hideTextToolbar();
      return;
    }
    var text = entryText(entry);
    var bg = entry.node.pillRect ? (entry.background || {}) : null;
    ttFont.value = fontKeyFor(text.fontFamily());
    ttSizeRange.value = text.fontSize() || 64;
    ttSizeNum.value = text.fontSize() || 64;
    ttFill.value = normalizeColor(text.fill(), "#ffffff");
    ttStroke.value = normalizeColor(text.stroke(), "#000000");
    ttStrokeWidth.value = text.strokeWidth() || 0;
    ttPill.checked = !!bg;
    ttPillColor.value = bg && bg.fill ? normalizeColor(bg.fill, "#4f8cff") : "#4f8cff";
    ttShadow.checked = !!(text.shadowBlur() || text.shadowOffsetX() || text.shadowOffsetY());
    ttShadowX.value = text.shadowOffsetX() || 0;
    ttShadowY.value = text.shadowOffsetY() || 0;
    ttShadowBlur.value = text.shadowBlur() || 0;
    ttShadowColor.value = normalizeColor(text.shadowColor(), "#000000");
    ttShadowControls.hidden = !ttShadow.checked;
    textToolbar.hidden = false;
  }

  function applyTextStyle(changes) {
    var entry = selectedTextEntry();
    if (!entry) return;
    var text = entryText(entry);
    TEXT_ATTRS.forEach(function (k) {
      if (k in changes && text[k]) text[k](changes[k]);
    });
    if (entry.node.pillRect) {
      var bg = entry.background || { fill: "#4f8cff" };
      if ("bgFill" in changes) bg.fill = changes.bgFill;
      ["shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY"].forEach(function (k) {
        if (k in changes && entry.node.pillRect[k]) entry.node.pillRect[k](changes[k]);
      });
      entry.node.pillRect.fill(bg.fill);
      layoutPill(entry.node);
    }
    layer.batchDraw();
  }

  function enablePill(entry) {
    if (!entry || entry.node.pillRect) return;
    var text = entry.node;
    var group = new Konva.Group({
      x: text.x(),
      y: text.y(),
      rotation: text.rotation(),
      scaleX: text.scaleX(),
      scaleY: text.scaleY(),
      opacity: text.opacity(),
      draggable: true
    });
    var bg = { fill: "#4f8cff" };
    var rect = new Konva.Rect({
      x: 0,
      y: 0,
      fill: bg.fill,
      shadowColor: text.shadowColor(),
      shadowBlur: text.shadowBlur(),
      shadowOffsetX: text.shadowOffsetX(),
      shadowOffsetY: text.shadowOffsetY()
    });
    text.remove();
    text.draggable(false);
    text.x(PILL_PAD_X);
    text.y(PILL_PAD_Y);
    group.add(rect);
    group.add(text);
    layer.add(group);
    group.id(entry.id);
    group.textNode = text;
    group.pillRect = rect;
    entry.node = group;
    entry.background = bg;
    layerMap.set(entry.id, entry);
    layers.forEach(function (e) { if (e.id === entry.id) e.node = group; });
    wireHistoryEvents(group);
    layoutPill(group);
    transformer.attachTo(group);
    layer.batchDraw();
    renderLayers();
  }

  function disablePill(entry) {
    if (!entry || !entry.node.pillRect) return;
    var group = entry.node;
    var text = entry.textNode;
    var node = createTextNode({
      x: group.x(),
      y: group.y(),
      text: text.text(),
      fontSize: text.fontSize(),
      fontFamily: text.fontFamily(),
      fontStyle: text.fontStyle(),
      fill: text.fill(),
      stroke: text.stroke(),
      strokeWidth: text.strokeWidth(),
      width: text.width()
    });
    group.remove();
    node.id(entry.id);
    layer.add(node);
    group.destroy();
    entry.node = node;
    entry.textNode = node;
    entry.background = null;
    layerMap.set(entry.id, entry);
    layers.forEach(function (e) { if (e.id === entry.id) e.node = node; });
    wireHistoryEvents(node);
    transformer.attachTo(node);
    layer.batchDraw();
    renderLayers();
  }

  function baseAttrs(node, keys) {
    var a = {};
    keys.forEach(function (k) {
      if (node[k] && node[k]() !== undefined) a[k] = node[k]();
    });
    return a;
  }

  function buildManifest() {
    var manifestLayers = layers.map(function (entry) {
      var node = entry.node;
      var a = {
        id: entry.id,
        type: entry.type,
        name: entry.name,
        visible: entry.visible,
        locked: entry.locked,
      };
      var base = ["x", "y", "width", "height", "rotation", "scaleX", "scaleY", "opacity"];

      if (entry.type === "text") {
        var text = entryText(entry);
        Object.assign(a, baseAttrs(text, TEXT_ATTRS));
        if (entry.node.pillRect) {
          var root = entry.node;
          base.forEach(function (k) {
            if (root[k] && root[k]() !== undefined) a[k] = root[k]();
          });
          a.background = Object.assign({}, entry.background || { fill: "#4f8cff" });
        } else {
          a.background = null;
        }
      } else if (entry.type === "shape") {
        Object.assign(a, baseAttrs(node, base.concat([
          "fill", "stroke", "strokeWidth", "cornerRadius",
          "shadowColor", "shadowOpacity", "shadowBlur", "shadowOffsetX", "shadowOffsetY",
        ])));
      } else if (entry.type === "line") {
        Object.assign(a, baseAttrs(node, base.concat([
          "stroke", "strokeWidth", "lineCap", "lineJoin",
          "globalCompositeOperation", "shadowColor", "shadowBlur",
        ])));
        a.points = node.points();
      } else if (entry.type === "image") {
        Object.assign(a, baseAttrs(node, base));
        var img = node.image();
        a.src = img && img.src ? img.src : null;
      } else if (entry.type === "gif") {
        Object.assign(a, baseAttrs(node, base));
        var rt = gifs.get(entry.id);
        a.frames = rt && rt.frames ? rt.frames.map(function (f) { return f.dataUrl || ""; }) : [];
        a.delays = rt && rt.frames ? rt.frames.map(function (f) { return f.delay; }) : [];
        a.gifW = rt && rt.canvas ? rt.canvas.width : a.width;
        a.gifH = rt && rt.canvas ? rt.canvas.height : a.height;
      }
      return a;
    });

    return {
      version: 1,
      canvas: { width: canvasW, height: canvasH, aspectRatio: aspectRatio },
      layers: manifestLayers,
    };
  }

  function csrfToken() {
    var m = document.cookie.match(/csrftoken=([^;]+)/);
    return m ? m[1] : "";
  }

  function saveProject() {
    projectTitle = titleInput.value.trim() || "Untitled Collage";
    var manifest = buildManifest();
    var payload = {
      id: projectId,
      title: projectTitle,
      width: canvasW,
      height: canvasH,
      aspect_ratio: aspectRatio,
      manifest_data: manifest,
    };

    saveStatus.textContent = "saving…";
    fetch("/canvas/api/projects/save/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": csrfToken(),
      },
      body: JSON.stringify(payload),
    })
      .then(function (r) {
        if (!r.ok) throw new Error("save failed");
        return r.json();
      })
      .then(function (data) {
        projectId = data.id;
        saveStatus.textContent = "✓ saved";
        setTimeout(function () { saveStatus.textContent = ""; }, 2000);
      })
      .catch(function () {
        saveStatus.textContent = "✕ error";
        setTimeout(function () { saveStatus.textContent = ""; }, 2000);
      });
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  function exportJson() {
    var manifest = buildManifest();
    var blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
    downloadBlob(blob, (titleInput.value.trim() || "collage") + ".json");
  }

  function exportPng() {
    layer.batchDraw();
    var dataUrl = stage.toDataURL({
      mimeType: "image/png",
      pixelRatio: 1,
      x: 0,
      y: 0,
      width: canvasW,
      height: canvasH,
    });
    var a = document.createElement("a");
    a.href = dataUrl;
    a.download = (titleInput.value.trim() || "collage") + ".png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  var RECORD_DURATION = 4000;

  function exportTimestamp() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return "" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
      "_" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  function recorderMime() {
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return null;
    var candidates = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    for (var i = 0; i < candidates.length; i++) {
      if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
    }
    return "";
  }

  function showExportBadge(text, isError) {
    if (!exportBadge) return;
    exportBadge.textContent = text;
    exportBadge.hidden = false;
    exportBadge.classList.toggle("error", !!isError);
  }

  function hideExportBadge() {
    if (exportBadge) exportBadge.hidden = true;
  }

  function exportAnimatedLoop() {
    if (videoRecording) return;

    if (typeof MediaRecorder === "undefined" || !window.MediaRecorder) {
      showExportBadge("Animated export isn't supported by this browser", true);
      setTimeout(hideExportBadge, 4000);
      return;
    }

    var contentCanvas = stage.getContent().querySelector("canvas");
    if (!contentCanvas || typeof contentCanvas.captureStream !== "function") {
      showExportBadge("Animated export isn't supported by this browser", true);
      setTimeout(hideExportBadge, 4000);
      return;
    }

    var mime = recorderMime();
    if (mime === null) {
      showExportBadge("Animated export isn't supported by this browser", true);
      setTimeout(hideExportBadge, 4000);
      return;
    }

    var exportCanvas = stage.toCanvas();
    var exportCtx = exportCanvas.getContext("2d");
    var stream = exportCanvas.captureStream(30);

    var recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 10000000,
    });
    var chunks = [];
    var startedAt = performance.now();
    var timer = null;
    var pumpId = null;
    var prevSelected = selectedId;

    videoRecording = true;
    transformer.detach();

    recorder.ondataavailable = function (e) {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    recorder.onerror = function () {
      clearInterval(timer);
      cancelAnimationFrame(pumpId);
      videoRecording = false;
      restoreTransformerAfterRecording(prevSelected);
      showExportBadge("Recording failed", true);
      setTimeout(hideExportBadge, 4000);
      layer.batchDraw();
    };
    recorder.onstop = function () {
      clearInterval(timer);
      cancelAnimationFrame(pumpId);
      videoRecording = false;
      restoreTransformerAfterRecording(prevSelected);
      var type = mime || "video/webm";
      var blob = new Blob(chunks, { type: type });
      if (blob.size > 0) {
        downloadBlob(blob, "iyou_draw_export_" + exportTimestamp() + ".webm");
        showExportBadge("✓ Exported");
        setTimeout(hideExportBadge, 3000);
      } else {
        showExportBadge("Recording produced no frames", true);
        setTimeout(hideExportBadge, 4000);
      }
      layer.batchDraw();
    };

    function pump() {
      stage.draw();
      exportCtx.drawImage(contentCanvas, 0, 0);
      pumpId = requestAnimationFrame(pump);
    }

    try {
      recorder.start();
      pumpId = requestAnimationFrame(pump);
      showExportBadge("Rendering 0%...");
      timer = setInterval(function () {
        var pct = Math.min(99, Math.round(((performance.now() - startedAt) / RECORD_DURATION) * 100));
        showExportBadge("Rendering " + pct + "%...");
      }, 400);
      setTimeout(function () {
        recorder.stop();
      }, RECORD_DURATION);
    } catch (err) {
      clearInterval(timer);
      cancelAnimationFrame(pumpId);
      videoRecording = false;
      restoreTransformerAfterRecording(prevSelected);
      showExportBadge("Couldn't start recording", true);
      setTimeout(hideExportBadge, 4000);
      layer.batchDraw();
    }
  }

  function restoreTransformerAfterRecording(nodeId) {
    var entry = nodeId && layerMap.get(nodeId);
    if (entry) {
      transformer.attachTo(entry.node);
      transformer.moveToTop();
    }
  }

  function restoreManifest(manifest) {
    if (!manifest || !manifest.canvas) return;
    applyCanvasSize(manifest.canvas.width || 1080, manifest.canvas.height || 1920);
    (manifest.layers || []).slice().reverse().forEach(createNodeFromAttrs);
    reapplyZOrder();
    renderLayers();
  }

  function createNodeFromAttrs(a) {
    var id = a.id || uid();
    var node;

    if (a.type === "text") {
      node = createTextNode(a);
    } else if (a.type === "shape") {
      node = new Konva.Rect({
        x: a.x, y: a.y, width: a.width, height: a.height,
        fill: a.fill, stroke: a.stroke, strokeWidth: a.strokeWidth,
        cornerRadius: a.cornerRadius, draggable: !a.locked,
      });
    } else if (a.type === "line") {
      node = new Konva.Line({
        points: a.points || [], stroke: a.stroke, strokeWidth: a.strokeWidth,
        lineCap: a.lineCap, lineJoin: a.lineJoin,
        globalCompositeOperation: a.globalCompositeOperation,
        draggable: !a.locked,
      });
    } else if (a.type === "image") {
      if (!a.src) return;
      node = new Konva.Image({
        x: a.x, y: a.y, width: a.width, height: a.height, draggable: !a.locked,
      });
      loadImage(a.src).then(function (img) {
        node.image(img);
        layer.batchDraw();
      });
    } else if (a.type === "gif") {
      var canvas = document.createElement("canvas");
      canvas.width = a.gifW || a.width || 100;
      canvas.height = a.gifH || a.height || 100;
      var ctx = canvas.getContext("2d");
      node = new Konva.Image({
        x: a.x, y: a.y, width: a.width, height: a.height, image: canvas, draggable: !a.locked,
      });
      var runtime = {
        frames: [],
        index: 0,
        lastUpdate: performance.now(),
        canvas: canvas,
        ctx: ctx,
        node: node,
        parsed: false,
      };
      Promise.all((a.frames || []).map(loadImage)).then(function (imgs) {
        imgs.forEach(function (img, i) {
          var fc = document.createElement("canvas");
          fc.width = img.width;
          fc.height = img.height;
          var fctx = fc.getContext("2d");
          fctx.drawImage(img, 0, 0);
          runtime.frames.push({
            imgData: fctx.getImageData(0, 0, fc.width, fc.height),
            delay: (a.delays && a.delays[i]) || 100,
            dataUrl: (a.frames && a.frames[i]) || "",
          });
        });
        runtime.parsed = true;
        if (runtime.frames.length) {
          ctx.putImageData(runtime.frames[0].imgData, 0, 0);
        }
        layer.batchDraw();
      });
      gifs.set(id, runtime);
      if (rafId === null) rafId = requestAnimationFrame(tick);
    } else {
      return;
    }

    node.id(id);
    node.visible(a.visible !== false);
    node.draggable(!a.locked);
    layer.add(node);
    wireHistoryEvents(node);
    layoutPill(node);
    var extra = {};
    if (a.type === "text") {
      extra.textNode = node.textNode || node;
      extra.background = a.background || null;
    }
    layerMap.set(id, Object.assign({
      id: id,
      type: a.type,
      name: a.name,
      visible: a.visible !== false,
      locked: !!a.locked,
      node: node
    }, extra));
    layers.unshift(Object.assign({
      id: id,
      type: a.type,
      name: a.name,
      visible: a.visible !== false,
      locked: !!a.locked,
      node: node
    }, extra));
  }

  function loadProject() {
    var el = document.getElementById("project-manifest");
    if (!el || !el.textContent.trim()) return;
    var parsed = null;
    try {
      parsed = JSON.parse(el.textContent);
    } catch (e) {
      return;
    }
    if (!parsed || typeof parsed !== "object" || !parsed.canvas) return;
    projectTitle = parsed.canvas.title || projectTitle;
    if (projectTitle) titleInput.value = projectTitle;
    restoreManifest(parsed);
  }

  // ---------- events ----------

  stage.on("mousedown", function (e) {
    if (tool === "brush" || tool === "eraser") {
      e.evt.preventDefault();
      startDraw();
    }
  });

  stage.on("mousemove", function () {
    if (tool === "brush" || tool === "eraser") moveDraw();
  });

  stage.on("mouseup", function () {
    if (tool === "brush" || tool === "eraser") endDraw();
  });

  stage.on("click", onStageClick);
  stage.on("dblclick", onStageDblClick);

  workspace.addEventListener("wheel", function (e) {
    e.preventDefault();
    var hr = hostRect();
    zoomBy(e.deltaY < 0 ? 1.1 : 0.9, {
      x: e.clientX - hr.left,
      y: e.clientY - hr.top,
    });
  }, { passive: false });

  document.getElementById("zoom-in").addEventListener("click", function () { zoomBy(1.2); });
  document.getElementById("zoom-out").addEventListener("click", function () { zoomBy(1 / 1.2); });
  document.getElementById("zoom-fit").addEventListener("click", fitStage);

  if (undoBtn) undoBtn.addEventListener("click", undo);
  if (redoBtn) redoBtn.addEventListener("click", redo);

  function bindToolbar() {
    if (!textToolbar) return;

    ttFont.addEventListener("change", function () {
      applyTextStyle({ fontFamily: FONTS[ttFont.value] || FONTS.sans });
      pushHistory();
    });

    ttSizeRange.addEventListener("input", function () {
      ttSizeNum.value = ttSizeRange.value;
      applyTextStyle({ fontSize: parseInt(ttSizeRange.value, 10) || 64 });
    });
    ttSizeRange.addEventListener("change", function () {
      var v = parseInt(ttSizeRange.value, 10) || 64;
      ttSizeNum.value = v;
      pushHistory();
    });
    ttSizeNum.addEventListener("change", function () {
      var v = clamp(parseInt(ttSizeNum.value, 10) || 64, 8, 600);
      ttSizeRange.value = v;
      ttSizeNum.value = v;
      applyTextStyle({ fontSize: v });
      pushHistory();
    });

    ttFill.addEventListener("input", function () { applyTextStyle({ fill: ttFill.value }); });
    ttFill.addEventListener("change", function () { pushHistory(); });

    ttStroke.addEventListener("input", function () { applyTextStyle({ stroke: ttStroke.value }); });
    ttStroke.addEventListener("change", function () { pushHistory(); });

    ttStrokeWidth.addEventListener("change", function () {
      var v = clamp(parseInt(ttStrokeWidth.value, 10) || 0, 0, 30);
      ttStrokeWidth.value = v;
      applyTextStyle({ strokeWidth: v });
      pushHistory();
    });

    ttPill.addEventListener("change", function () {
      var entry = selectedTextEntry();
      if (!entry) return;
      if (ttPill.checked) {
        enablePill(entry);
        if (ttPillColor.value) applyTextStyle({ bgFill: ttPillColor.value });
      } else {
        disablePill(entry);
      }
      showTextToolbar(entry);
      pushHistory();
    });

    ttPillColor.addEventListener("input", function () { applyTextStyle({ bgFill: ttPillColor.value }); });
    ttPillColor.addEventListener("change", function () { pushHistory(); });

    ttShadow.addEventListener("change", function () {
      ttShadowControls.hidden = !ttShadow.checked;
      var entry = selectedTextEntry();
      if (!entry) return;
      if (ttShadow.checked) {
        applyTextStyle({
          shadowColor: ttShadowColor.value,
          shadowOffsetX: parseInt(ttShadowX.value, 10) || 0,
          shadowOffsetY: parseInt(ttShadowY.value, 10) || 0,
          shadowBlur: parseInt(ttShadowBlur.value, 10) || 0
        });
      } else {
        applyTextStyle({ shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0 });
      }
      pushHistory();
    });

    ttShadowX.addEventListener("change", function () {
      applyTextStyle({ shadowOffsetX: parseInt(ttShadowX.value, 10) || 0 });
      pushHistory();
    });
    ttShadowY.addEventListener("change", function () {
      applyTextStyle({ shadowOffsetY: parseInt(ttShadowY.value, 10) || 0 });
      pushHistory();
    });
    ttShadowBlur.addEventListener("change", function () {
      applyTextStyle({ shadowBlur: parseInt(ttShadowBlur.value, 10) || 0 });
      pushHistory();
    });
    ttShadowColor.addEventListener("input", function () { applyTextStyle({ shadowColor: ttShadowColor.value }); });
    ttShadowColor.addEventListener("change", function () { pushHistory(); });
  }

  bindToolbar();

  document.getElementById("btn-clear").addEventListener("click", function () {
    if (layers.length && window.confirm("Clear the entire canvas?")) clearCanvas();
  });

  document.getElementById("btn-save").addEventListener("click", saveProject);
  document.getElementById("btn-export-json").addEventListener("click", exportJson);
  document.getElementById("btn-export-png").addEventListener("click", exportPng);
  document.getElementById("btn-export-webm").addEventListener("click", exportAnimatedLoop);

  document.getElementById("tool-text").addEventListener("click", function () {
    setTool("select");
    addTextTool();
  });

  document.getElementById("tool-shape").addEventListener("click", function () {
    setTool("select");
    addShapeTool();
  });

  document.getElementById("tool-upload").addEventListener("click", function () {
    fileInput.click();
  });

  document.getElementById("tool-brush").addEventListener("click", function () {
    setTool(tool === "brush" ? "select" : "brush");
  });

  document.getElementById("tool-eraser").addEventListener("click", function () {
    setTool(tool === "eraser" ? "select" : "eraser");
  });

  fileInput.addEventListener("change", function () {
    var file = fileInput.files[0];
    if (file) addImageFromFile(file, null);
    fileInput.value = "";
  });

  ratioGroup.addEventListener("click", function (e) {
    var btn = e.target.closest(".btn-ratio");
    if (!btn) return;
    var ratio = btn.dataset.ratio;
    if (ratio === "custom") {
      customW.value = canvasW;
      customH.value = canvasH;
      aspectRatio = "custom";
      setRatioButtons();
      return;
    }
    var dims = PRESETS[ratio];
    applyRatio(ratio, dims[0], dims[1]);
  });

  document.getElementById("apply-custom").addEventListener("click", function () {
    var w = clamp(parseInt(customW.value, 10) || 1080, 16, 8192);
    var h = clamp(parseInt(customH.value, 10) || 1080, 16, 8192);
    applyCanvasSize(w, h);
    setRatioButtons();
    pushHistory();
  });

  window.addEventListener("keydown", function (e) {
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    var mod = e.ctrlKey || e.metaKey;
    var k = e.key.toLowerCase();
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
    if ((e.key === "Delete" || e.key === "Backspace") && selectedId && tool === "select") {
      e.preventDefault();
      pushHistory();
      removeEntry(selectedId);
    }
  });

  workspace.addEventListener("dragover", function (e) {
    e.preventDefault();
    workspace.classList.add("dragging");
  });

  workspace.addEventListener("dragleave", function (e) {
    if (!workspace.contains(e.relatedTarget)) workspace.classList.remove("dragging");
  });

  workspace.addEventListener("drop", function (e) {
    e.preventDefault();
    workspace.classList.remove("dragging");
    var file = e.dataTransfer.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    var hr = hostRect();
    var pos = {
      x: (e.clientX - hr.left - stage.x()) / stage.scaleX(),
      y: (e.clientY - hr.top - stage.y()) / stage.scaleY(),
    };
    addImageFromFile(file, pos);
  });

  // ---------- boot ----------

  applyCanvasSize(canvasW, canvasH);  setRatioButtons();
  if (projectId) loadProject();
  seedHistory();
})();
