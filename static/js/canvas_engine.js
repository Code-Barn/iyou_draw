(function () {
  "use strict";

  var PRESETS = { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] };
  var FONTS = {
    sans: "Inter, sans-serif",
    anton: "'Anton', sans-serif",
    comic: "'Comic Neue', cursive",
    caveat: "'Caveat', cursive",
    arcade: "'Press Start 2P', monospace",
    playfair: "'Playfair Display', serif",
    serif: "'Playfair Display', serif",
    mono: "'Press Start 2P', monospace",
    script: "'Caveat', cursive"
  };
  var PILL_PAD_X = 18;
  var PILL_PAD_Y = 10;
  var HISTORY_DEPTH = 30;
  var AUTOSAVE_KEY = "iyou_draw_autosave_draft";
  var TEXT_ATTRS = [
    "text", "fontSize", "fontFamily", "fontStyle", "fontVariant", "fill",
    "align", "stroke", "strokeWidth", "lineHeight", "letterSpacing",
    "padding", "wrap", "width", "opacity",
    "shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY"
  ];

  var SHAPE_STYLES = {
    fill: "#4f8cff",
    stroke: "#ffffff",
    strokeWidth: 2,
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowBlur: 12,
    shadowOffsetX: 0,
    shadowOffsetY: 4,
  };

  var SHAPE_NAMES = {
    rect: "Rectangle",
    circle: "Circle",
    star: "Star",
    line: "Line",
    arrow: "Arrow",
    bubble: "Speech Bubble"
  };

  var shapeIcons = {
    rect: "▭",
    circle: "●",
    star: "★",
    line: "╱",
    arrow: "→",
    bubble: "💬"
  };

  var BUBBLE_PATH =
    "M16 4 L106 4 Q118 4 118 16 L118 56 Q118 68 106 68 L44 68 " +
    "L30 84 L36 68 L16 68 Q4 68 4 56 L4 16 Q4 4 16 4 Z";

  var STICKERS = {
    hex: {
      name: "Hex Core",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">' +
        '<polygon points="80,6 148,43 148,117 80,154 12,117 12,43" fill="#0b0f19"/>' +
        '<polygon points="80,6 148,43 148,117 80,154 12,117 12,43" fill="none" stroke="#22d3ee" stroke-width="5"/>' +
        '<polygon points="80,30 132,57 132,103 80,130 28,103 28,57" fill="none" stroke="#22d3ee" stroke-width="1.5" opacity="0.55"/>' +
        '<circle cx="80" cy="80" r="24" fill="#22d3ee"/>' +
        '<circle cx="80" cy="80" r="9" fill="#eaf6ff"/>' +
        '<path d="M28 57 L54 66 M132 57 L106 66 M28 103 L54 94 M132 103 L106 94" stroke="#22d3ee" stroke-width="2" opacity="0.8"/>' +
        '<path d="M80 30 L80 45 M80 115 L80 130 M57 52 L66 62 M103 52 L94 62" stroke="#22d3ee" stroke-width="2" opacity="0.4"/>' +
        '</svg>'
    },
    caution: {
      name: "Caution",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120">' +
        '<rect width="240" height="120" fill="#14100b"/>' +
        '<rect width="240" height="120" fill="url(#stripep)" opacity="0.9"/>' +
        '<defs><pattern id="stripep" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
        '<rect width="40" height="40" fill="#1a130a"/><rect width="14" height="40" fill="#f5b400"/></pattern></defs>' +
        '<rect x="20" y="34" width="200" height="52" fill="#0d0d0d"/>' +
        '<rect x="20" y="34" width="200" height="52" fill="none" stroke="#f5b400" stroke-width="3"/>' +
        '<text x="120" y="70" font-family="Arial Black, sans-serif" font-size="30" font-weight="900" fill="#f5b400" text-anchor="middle" letter-spacing="3">CAUTION</text>' +
        '<text x="123" y="72" font-family="Arial Black, sans-serif" font-size="30" font-weight="900" fill="#ff4d4d" text-anchor="middle" letter-spacing="3" opacity="0.65">CAUTION</text>' +
        '</svg>'
    },
    signal: {
      name: "Signal Lost",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">' +
        '<rect width="200" height="200" fill="#0b0f19"/>' +
        '<rect width="200" height="200" fill="none" stroke="#7c5cff" stroke-width="4"/>' +
        '<g fill="#7c5cff" opacity="0.7">' +
        '<rect x="12" y="20" width="176" height="5"/><rect x="12" y="34" width="120" height="5"/>' +
        '<rect x="70" y="48" width="118" height="5"/><rect x="24" y="62" width="150" height="5"/>' +
        '<rect x="90" y="76" width="98" height="5"/><rect x="12" y="90" width="76" height="5"/>' +
        '<rect x="40" y="104" width="148" height="5"/><rect x="12" y="118" width="110" height="5"/>' +
        '<rect x="120" y="132" width="68" height="5"/><rect x="24" y="146" width="140" height="5"/>' +
        '<rect x="12" y="160" width="60" height="5"/><rect x="90" y="174" width="98" height="5"/></g>' +
        '<rect x="34" y="82" width="132" height="36" fill="#0b0f19"/>' +
        '<text x="100" y="107" font-family="Arial Black, sans-serif" font-size="22" font-weight="900" fill="#7c5cff" text-anchor="middle" letter-spacing="2">SIGNAL</text>' +
        '<text x="102" y="109" font-family="Arial Black, sans-serif" font-size="22" font-weight="900" fill="#ff4d4d" text-anchor="middle" letter-spacing="2" opacity="0.6">SIGNAL</text>' +
        '</svg>'
    },
    danger: {
      name: "Danger Zone",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">' +
        '<rect width="200" height="200" fill="#0b0f19"/>' +
        '<circle cx="100" cy="96" r="64" fill="none" stroke="#ff4d4d" stroke-width="3"/>' +
        '<circle cx="100" cy="96" r="42" fill="none" stroke="#ff4d4d" stroke-width="2" opacity="0.7"/>' +
        '<circle cx="100" cy="96" r="13" fill="#ff4d4d"/>' +
        '<path d="M100 14 L100 30 M100 162 L100 178 M14 96 L30 96 M170 96 L186 96" stroke="#ff4d4d" stroke-width="3"/>' +
        '<path d="M20 20 L34 34 M180 20 L166 34 M20 172 L34 158 M180 172 L166 158" stroke="#ff4d4d" stroke-width="3" opacity="0.5"/>' +
        '<text x="100" y="184" font-family="Arial Black, sans-serif" font-size="15" font-weight="900" fill="#ff4d4d" text-anchor="middle" letter-spacing="2">DANGER</text>' +
        '</svg>'
    }
  };

  var body = document.body;
  var host = document.getElementById("canvas-host");
  var workspace = document.getElementById("workspace");
  var layerList = document.getElementById("layer-list");
  var layerCount = document.getElementById("layer-count");
  var layerCountDrawer = document.getElementById("layer-count-drawer");
  var layersPanel = document.getElementById("layers-panel");
  var layersScrim = document.getElementById("layers-scrim");
  var btnCloseLayers = document.getElementById("btn-close-layers");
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
  var textFontFamily = document.getElementById("text-font-family") || document.getElementById("tt-font");
  var ttFont = textFontFamily;
  var ttSizeRange = document.getElementById("tt-size-range");
  var ttSizeNum = document.getElementById("tt-size-num");
  var ttFill = document.getElementById("tt-fill");
  var ttStroke = document.getElementById("tt-stroke");
  var ttStrokeWidth = document.getElementById("tt-stroke-width");
  var ttPill = document.getElementById("tt-pill");
  var ttPillColor = document.getElementById("tt-pill-color");
  var shapeToolbar = document.getElementById("shape-toolbar");
  var stFill = document.getElementById("st-fill");
  var stStroke = document.getElementById("st-stroke");
  var stStrokeWidth = document.getElementById("st-stroke-width");
  var shapesPanel = document.getElementById("shapes-panel");
  var toolSelect = document.getElementById("tool-select");
  var toolBrush = document.getElementById("tool-brush");
  var toolEraser = document.getElementById("tool-eraser");
  var toolText = document.getElementById("tool-text");
  var toolShapes = document.getElementById("tool-shapes");
  var toolBucket = document.getElementById("tool-bucket");
  var toolEyedropper = document.getElementById("tool-eyedropper");
  var toolUpload = document.getElementById("tool-upload");
  var toolStickers = document.getElementById("tool-stickers");
  var contextualShelf = document.getElementById("contextual-tool-shelf");
  var brushToolbar = document.getElementById("brush-toolbar");
  var brushSizeInput = document.getElementById("brush-size");
  var brushSizeLabel = document.getElementById("brush-size-label");
  var brushStyleGroup = document.getElementById("brush-style-group");
  var brushSizeWrap = document.getElementById("brush-size-wrap");
  var qpAdjustRow = document.getElementById("qp-adjust-row");
  // Eraser shelf. Deliberately separate from #brush-toolbar: the eraser is not
  // a brush, and collapsing both into one toolbar previously meant selecting
  // the eraser showed style pills and a color grid that had no effect on it.
  var eraserToolbar = document.getElementById("eraser-toolbar");
  var eraserSizeInput = document.getElementById("eraser-size");
  var eraserSizeLabel = document.getElementById("eraser-size-label");
  var eraserOpacityInput = document.getElementById("eraser-opacity");
  var eraserOpacityLabel = document.getElementById("eraser-opacity-label");
  var activeEraserSize = 24;
  var activeEraserOpacity = 1.0;
  var toolColorPip = document.getElementById("tool-color-pip");
  var globalNativeColorPicker = document.getElementById("global-native-color-picker");
  var opacityInput = document.getElementById("opacity");
  var opacityLabel = document.getElementById("opacity-label");
  var babaPanel = document.getElementById("baba-panel");
  var babaCloseBtn = document.getElementById("baba-close") || document.getElementById("btn-close-baba") || document.querySelector(".baba-close-btn");
  var btnCloseBaba = babaCloseBtn;
  var shapesCloseBtn = document.getElementById("shapes-close") || document.querySelector(".shapes-close-btn");
  var babaCatalogGrid = document.getElementById("baba-catalog-grid");
  var babaVaultGrid = document.getElementById("baba-vault-grid");
  var babaDrawerGrid = document.getElementById("baba-drawer-grid");
  var babaDrawerTabBtn = document.getElementById("baba-tab-drawer");
  var babaVolumesTabBtn = document.getElementById("baba-tab-volumes");
  var babaVolumesContainer = document.getElementById("baba-volumes-container");
  var babaVolumesList = document.getElementById("baba-volumes-list");
  var babaFileInput = document.getElementById("baba-file-input");
  var babaCatalogTab = document.getElementById("baba-catalog-tab");
  var babaVaultTab = document.getElementById("baba-vault-tab");
  // Empty for anonymous visitors; the drawer tab stays hidden in that case.
  var SESSION_DID = ((document.body && document.body.dataset.sessionDid) || "").trim();
  var ttShadow = document.getElementById("tt-shadow");
  var ttShadowX = document.getElementById("tt-shadow-x");
  var ttShadowY = document.getElementById("tt-shadow-y");
  var ttShadowBlur = document.getElementById("tt-shadow-blur");
  var ttShadowColor = document.getElementById("tt-shadow-color");
  var ttShadowControls = document.getElementById("tt-shadow-controls");
  var exportBadge = document.getElementById("export-badge");
  var exportModal = document.getElementById("export-modal");
  var btnOpenExport = document.getElementById("btn-open-export");
  var btnCloseExport = document.getElementById("btn-close-export");
  var btnShareLink = document.getElementById("btn-share-link");
  var btnToggleLayers = document.getElementById("btn-toggle-layers");
  var aspectSelect = document.getElementById("aspect-select");
  var btnNip94 = document.getElementById("btn-nip94");
  var nip94Modal = document.getElementById("nip94-modal");
  var nip94Json = document.getElementById("nip94-json");
  var nip94Copy = document.getElementById("nip94-copy");
  var nip94Close = document.getElementById("nip94-close");
  var effectsToolbar = document.getElementById("effects-toolbar");
  var efBrightness = document.getElementById("ef-brightness");
  var efBrightnessLabel = document.getElementById("ef-brightness-label");
  var efContrast = document.getElementById("ef-contrast");
  var efContrastLabel = document.getElementById("ef-contrast-label");
  var efBlur = document.getElementById("ef-blur");
  var efBlurLabel = document.getElementById("ef-blur-label");
  var efGrayscale = document.getElementById("ef-grayscale");
  var efBlend = document.getElementById("ef-blend");
  var videoToolbar = document.getElementById("video-toolbar");
  var vtPlay = document.getElementById("vt-play");
  var vtMute = document.getElementById("vt-mute");
  var vtReplace = document.getElementById("vt-replace");
  var videoFileInput = document.getElementById("video-file-input");
  var toolVideo = document.getElementById("tool-video");
  var mediaMaskToolbar = document.getElementById("media-mask-toolbar");

  // Story Mode tool rail: collapse / edge docking
  var btnDockCollapse = document.getElementById("btn-dock-collapse");
  var btnDockBubble = document.getElementById("btn-dock-bubble");
  var btnDockSide = document.getElementById("btn-dock-side");
  var dockSideIcon = document.getElementById("dock-side-icon");
  var dockCollapseIcon = document.getElementById("dock-collapse-icon");

  // Story Mode contextual z-order nudges
  var zOrderChips = document.getElementById("selection-zorder-chips");
  var btnZOrderUp = document.getElementById("btn-zorder-up");
  var btnZOrderDown = document.getElementById("btn-zorder-down");
  var btnNodeLockRatio = document.getElementById("btn-node-lock-ratio");
  var lockRatioIcon = document.getElementById("lock-ratio-icon");
  var btnNodeMerge = document.getElementById("btn-node-merge");
  var btnNodeBakeSticker = document.getElementById("btn-node-bake-sticker");
  var btnNodeDelete = document.getElementById("btn-node-delete");
  var zOrderRafId = null;

  // Sticker Forge Modal
  var stickerForgeModal = document.getElementById("sticker-forge-modal");
  var btnCloseForgeModal = document.getElementById("btn-close-forge-modal");
  var forgePreviewImg = document.getElementById("forge-preview-img");
  var forgePreviewDims = document.getElementById("forge-preview-dims");
  var forgeStickerName = document.getElementById("forge-sticker-name");
  var btnForgeDownload = document.getElementById("btn-forge-download");
  var btnForgeVault = document.getElementById("btn-forge-vault");
  var currentForgeData = null;

  // Video import mode prompt + animated export duration
  var videoModeModal = document.getElementById("video-mode-modal");
  var btnVideoBackground = document.getElementById("btn-video-background");
  var btnVideoFloating = document.getElementById("btn-video-floating");
  var btnCloseVideoMode = document.getElementById("btn-close-video-mode");
  var exportDurationSelect = document.getElementById("export-duration-select");
  var exportDurationHint = document.getElementById("export-duration-hint");
  var exportProgress = document.getElementById("export-progress");
  var exportProgressFill = document.getElementById("export-progress-fill");
  var pendingVideoFile = null;

  var projectId = body.dataset.projectId || null;
  window.PROJECT_ID = projectId;
  var projectTitle = body.dataset.projectTitle || "Untitled Collage";
  var canvasW = parseInt(body.dataset.projectWidth, 10) || 1080;
  var canvasH = parseInt(body.dataset.projectHeight, 10) || 1920;
  var aspectRatio = body.dataset.projectRatio || "9:16";

  var stage = new Konva.Stage({ container: host, width: canvasW, height: canvasH });
  var layer = new Konva.Layer();
  stage.add(layer);

  var transformer = new Konva.Transformer({
    rotateEnabled: true,
    // Konva's Transformer builds a full-size transparent `back` shape and, by
    // default, gives its hitFunc a zero-pixel early return (shouldOverdrawWholeArea
    // === false). That leaves the selection with anchors only: there is no drag
    // body. Worse, `back` is drawn on top of the attached node, so any overlapping
    // sibling (a stroke painted over a sticker) wins the single-shape
    // Stage.getIntersection() hit test and startDrag() never binds — the node
    // cannot be dragged at all. Enabling whole-area hit gives `back` real pixels
    // so the transformer reliably receives the press and proxies the drag.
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
  layer.add(transformer);

  transformer.on("transformend", function () {
    var entry = selectedId && layerMap.get(selectedId);
    if (entry && entry.type === "text") {
      var selectedNode = entryText(entry);
      var scaleX = selectedNode.scaleX();
      var currentSize = selectedNode.fontSize() || 64;
      var newSize = Math.max(8, Math.round(currentSize * scaleX));
      selectedNode.fontSize(newSize);
      selectedNode.scaleX(1);
      selectedNode.scaleY(1);
      if (entry.node && entry.node.pillRect) {
        layoutPill(entry.node);
      }
      showTextToolbar(entry);
      layer.batchDraw();
    }
  });

  var uidCounter = 1;
  var layerMap = new Map();
  var layers = [];
  var selectedId = null;
  var tool = "select";
  // Single source of truth for the active color: the global color pip drives
  // brush strokes, bucket fills, shapes, and text together.
  var activeColor = "#d946ef";
  var appState = {
    activeColor: activeColor,
    brushSize: 5,
    brushStyle: "standard",
    lastHue: 0,
    activeFontFamily: "Inter, sans-serif"
  };
  var activeBrushSize = 5;
  var activeOpacity = 1;
  var recentColors = [];
  var backgroundFill = null;
  var backgroundNode = null;
  var drawing = false;
  var drawingLine = null;
  var drawingRainbow = null;
  var gifs = new Map();
  var videos = new Map();
  var blossomPending = [];
  var rafId = null;
  var resizeRaf = null;
  var historyStates = [];
  var historyIndex = -1;
  var recording = true;
  var videoRecording = false;
  var isSpaceDown = false;
  var isPanning = false;
  var panStartX = 0;
  var panStartY = 0;
  var didPan = false;
  var panelDismissedAt = 0;
  var touchState = { active: false, dist: 0, midX: 0, midY: 0 };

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

  function updateStageDimensions(scale) {
    var scaledW = Math.round(canvasW * scale);
    var scaledH = Math.round(canvasH * scale);
    host.style.width = scaledW + "px";
    host.style.height = scaledH + "px";
    stage.width(scaledW);
    stage.height(scaledH);
    stage.scale({ x: scale, y: scale });
    stage.position({ x: 0, y: 0 });
    stage.batchDraw();
    updateZoomLabel();
    scheduleZOrderChips();
  }

  function applyCanvasSize(w, h) {
    canvasW = w;
    canvasH = h;
    if (backgroundNode) {
      backgroundNode.width(w);
      backgroundNode.height(h);
    }
    aspectRatio = ratioLabel(w, h);
    fitStage();
  }

  function fitStage() {
    var ws = workspaceRect();
    var isStory = document.body.classList.contains("story-mode");
    var pad = isStory ? 0 : 96;
    var scale = clamp(
      Math.min((ws.width - pad) / canvasW, (ws.height - pad) / canvasH),
      0.05,
      3
    );
    updateStageDimensions(scale);
    requestAnimationFrame(function () {
      centerStage();
    });
  }

  function centerStage() {
    var ws = document.getElementById("workspace");
    if (!ws) return;

    // Center horizontally: equal scroll margins on both sides.
    var maxScrollX = ws.scrollWidth - ws.clientWidth;
    if (maxScrollX > 0) {
      ws.scrollLeft = Math.round(maxScrollX / 2);
    }

    // Center vertically so the artboard clears the floating dock while keeping
    // equal breathing room above and below.
    var maxScrollY = ws.scrollHeight - ws.clientHeight;
    if (maxScrollY > 0) {
      ws.scrollTop = Math.round(maxScrollY / 2);
    }
  }

  function zoomBy(factor, point) {
    var oldScale = stage.scaleX();
    var newScale = clamp(oldScale * factor, 0.05, 8);
    if (Math.abs(newScale - oldScale) < 0.0001) return;

    if (point) {
      var clientX = point.clientX !== undefined ? point.clientX : (hostRect().left + (point.x || 0));
      var clientY = point.clientY !== undefined ? point.clientY : (hostRect().top + (point.y || 0));

      var hr = hostRect();
      var hostRelX = (clientX - hr.left) / oldScale;
      var hostRelY = (clientY - hr.top) / oldScale;

      updateStageDimensions(newScale);

      var hrNew = hostRect();
      var newTargetScreenX = hrNew.left + hostRelX * newScale;
      var newTargetScreenY = hrNew.top + hostRelY * newScale;
      workspace.scrollLeft += Math.round(newTargetScreenX - clientX);
      workspace.scrollTop += Math.round(newTargetScreenY - clientY);
    } else {
      updateStageDimensions(newScale);
      workspace.scrollLeft = (workspace.scrollWidth - workspace.clientWidth) / 2;
      workspace.scrollTop = (workspace.scrollHeight - workspace.clientHeight) / 2;
    }
  }

  function updateZoomLabel() {
    zoomLabel.textContent = Math.round(stage.scaleX() * 100) + "%";
  }

  function stagePointer(p) {
    var pos = p || stage.getPointerPosition();
    if (!pos) return null;
    return stage.getAbsoluteTransform().copy().invert().point(pos);
  }

  function setRatioButtons() {
    if (ratioGroup) {
      ratioGroup.querySelectorAll(".btn-ratio").forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.ratio === aspectRatio);
      });
      ratioGroup.classList.toggle("show-custom", aspectRatio === "custom");
    }
    if (aspectSelect) {
      aspectSelect.value = aspectRatio;
    }
    var customWrap = document.getElementById("custom-size-wrap");
    if (customWrap) {
      customWrap.hidden = (aspectRatio !== "custom");
    }
  }

  function applyRatio(ratio, w, h) {
    aspectRatio = ratio;
    applyCanvasSize(w, h);
    setRatioButtons();
    pushHistory();
  }

  function reapplyZOrder() {
    layers.slice().reverse().forEach(function (entry, i) {
      entry.node.zIndex(i + 1);
    });
    if (backgroundNode) backgroundNode.zIndex(0);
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

  // Transformer chrome = the transformer itself, its `back` drag plate, its
  // anchors and its rotater. None of those carry a layer id, so `nodeIdFor`
  // returns null for them and any click routed through it would deselect the
  // node the user is actively transform-handling. Callers must therefore test
  // for transformer chrome BEFORE asking for an id.
  function isTransformerChrome(node) {
    if (!node || !transformer) return false;
    if (node === transformer) return true;
    if (node.getParent && node.getParent() === transformer) return true;
    var raw = (typeof node.name === "function") ? node.name() : (node.name || "");
    return raw === "back" ||
      raw.indexOf("_anchor") !== -1 ||
      raw.indexOf("rotater") !== -1;
  }

  // `opts.background` mounts the entry at the very bottom of the stack and locks
  // it there. The registry position and the Konva zIndex are both settled before
  // the caller gets a chance to draw, so a background plate never flashes over
  // existing artwork on its first painted frame.
  function addEntry(type, name, node, extra, opts) {
    var asBackground = !!(opts && opts.background);
    var defaultLock = (type === "image" || type === "sticker" || type === "gif" || type === "video");
    var entry = Object.assign({
      id: node.id() || uid(),
      type: type,
      name: name,
      visible: true,
      locked: false,
      lockAspectRatio: defaultLock,
      clipMask: (extra && extra.clipMask) || "none",
      node: node,
    }, extra || {});
    if (entry.clipMask && entry.clipMask !== "none") {
      applyLayerClipMask(entry, entry.clipMask);
    }
    if (!node.id()) node.id(entry.id);
    layerMap.set(entry.id, entry);
    if (asBackground) {
      layers.push(entry);
      entry.locked = true;
      entry.isBackground = true;
      node.moveToBottom();
    } else {
      layers.unshift(entry);
      node.moveToTop();
    }
    if (typeof node.draggable === "function") {
      node.draggable(false);
    }
    transformer.moveToTop();
    wireHistoryEvents(node);
    layoutPill(node);
    // Re-derive zIndex from the registry so a bottom-mounted entry can never be
    // promoted by a later reapplyZOrder() call.
    reapplyZOrder();
    renderLayers();
    pushHistory();
    syncZOrderChips();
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
    }
    if (videos.has(id)) {
      var v = videos.get(id);
      if (v.video) {
        v.video.pause();
        v.video.removeAttribute("src");
        v.video.load();
      }
      videos.delete(id);
    }
    if (gifs.size === 0 && videos.size === 0 && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    entry.node.destroy();
    layerMap.delete(id);
    layers = layers.filter(function (e) { return e.id !== id; });
    hideVideoToolbar();
    reapplyZOrder();
    renderLayers();
    syncZOrderChips();
    updateExportDurationHint();
  }

  function entryText(entry) {
    return entry.textNode || entry.node;
  }

  function createTextNode(a) {
    var rawFont = a.fontFamily || (appState && appState.activeFontFamily) || FONTS.sans;
    var resolvedFont = FONTS[rawFont] || rawFont;
    var text = new Konva.Text({
      x: a.background ? PILL_PAD_X : (a.x || 0),
      y: a.background ? PILL_PAD_Y : (a.y || 0),
      text: a.text || "",
      fontSize: a.fontSize || 64,
      fontFamily: resolvedFont,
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
    // A background plate is pinned to the bottom, so neither it nor anything
    // else may swap across it.
    if (layers[idx].isBackground || layers[target].isBackground) return;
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

  function mergeDown(topLayerId) {
    topLayerId = topLayerId || selectedId;
    if (!topLayerId) return null;
    var topIdx = layers.findIndex(function (e) { return e.id === topLayerId; });
    if (topIdx < 0 || topIdx >= layers.length - 1) {
      showExportBadge("No layer below to merge with", true);
      setTimeout(hideExportBadge, 3000);
      return null;
    }
    var topEntry = layers[topIdx];
    var lowerEntry = layers[topIdx + 1];

    if (topEntry.locked || lowerEntry.locked || topEntry.isBackground || lowerEntry.isBackground) {
      showExportBadge("Cannot merge background or locked layers", true);
      setTimeout(hideExportBadge, 3000);
      return null;
    }

    var topNode = topEntry.node;
    var lowerNode = lowerEntry.node;

    deselect(true);

    var savedScale = stage.scale();
    var savedPos = stage.position();
    var savedW = stage.width();
    var savedH = stage.height();
    var prevTransVis = transformer ? transformer.visible() : false;

    var minX, minY, maxX, maxY, width, height, dataUrl, snapCanvas;

    try {
      if (transformer) transformer.visible(false);
      stage.scale({ x: 1, y: 1 });
      stage.position({ x: 0, y: 0 });
      stage.width(canvasW);
      stage.height(canvasH);

      var topBox = topNode.getClientRect({ relativeTo: stage, skipTransform: false });
      var lowerBox = lowerNode.getClientRect({ relativeTo: stage, skipTransform: false });

      minX = Math.floor(Math.min(topBox.x, lowerBox.x));
      minY = Math.floor(Math.min(topBox.y, lowerBox.y));
      maxX = Math.ceil(Math.max(topBox.x + topBox.width, lowerBox.x + lowerBox.width));
      maxY = Math.ceil(Math.max(topBox.y + topBox.height, lowerBox.y + lowerBox.height));
      width = Math.max(1, maxX - minX);
      height = Math.max(1, maxY - minY);

      var visibilityMap = new Map();
      layers.forEach(function (e) {
        visibilityMap.set(e, e.node.visible());
        if (e !== topEntry && e !== lowerEntry) {
          e.node.visible(false);
        } else {
          e.node.visible(true);
        }
      });
      var bgVis = backgroundNode ? backgroundNode.visible() : false;
      if (backgroundNode) backgroundNode.visible(false);

      snapCanvas = layer.toCanvas({
        pixelRatio: 1,
        x: minX,
        y: minY,
        width: width,
        height: height,
      });

      var mergeCanvas = document.createElement("canvas");
      mergeCanvas.width = Math.ceil(width);
      mergeCanvas.height = Math.ceil(height);
      var ctx = mergeCanvas.getContext("2d");
      ctx.drawImage(snapCanvas, 0, 0);

      dataUrl = mergeCanvas.toDataURL("image/png");

      layers.forEach(function (e) {
        if (visibilityMap.has(e)) e.node.visible(visibilityMap.get(e));
      });
      if (backgroundNode) backgroundNode.visible(bgVis);
    } finally {
      if (transformer) transformer.visible(prevTransVis);
      stage.scale(savedScale);
      stage.position(savedPos);
      stage.width(savedW);
      stage.height(savedH);
      layer.batchDraw();
    }

    [topEntry, lowerEntry].forEach(function (e) {
      if (gifs.has(e.id)) gifs.delete(e.id);
      if (videos.has(e.id)) {
        var v = videos.get(e.id);
        if (v && v.video) {
          v.video.pause();
          v.video.removeAttribute("src");
          v.video.load();
        }
        videos.delete(e.id);
      }
      e.node.destroy();
      layerMap.delete(e.id);
    });

    var img = new Image();
    var mergedId = uid();
    var mergedNode = new Konva.Image({
      image: snapCanvas,
      x: minX,
      y: minY,
      width: width,
      height: height,
      draggable: true,
    });
    img.onload = function () {
      mergedNode.image(img);
      layer.batchDraw();
    };
    img.src = dataUrl;

    layer.add(mergedNode);
    mergedNode.id(mergedId);

    var mergedName = "Merged " + (lowerEntry.name || "Layer");
    var mergedEntry = {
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
    layerMap.set(mergedId, mergedEntry);
    wireHistoryEvents(mergedNode);

    layers.splice(topIdx, 2, mergedEntry);

    reapplyZOrder();
    renderLayers();
    selectNode(mergedId);
    layer.batchDraw();
    pushHistory();
    return mergedEntry;
  }

  function bakeToSticker(nodeId) {
    nodeId = nodeId || selectedId;
    if (!nodeId) return null;
    var entry = layerMap.get(nodeId);
    if (!entry) return null;

    var targetNode = entry.node;
    var prevSelected = selectedId;
    deselect(true);

    var savedScale = stage.scale();
    var savedPos = stage.position();
    var savedW = stage.width();
    var savedH = stage.height();
    var prevTransVis = transformer ? transformer.visible() : false;

    var cropX, cropY, cropW, cropH, dataUrl, snapCanvas;

    try {
      if (transformer) transformer.visible(false);
      stage.scale({ x: 1, y: 1 });
      stage.position({ x: 0, y: 0 });
      stage.width(canvasW);
      stage.height(canvasH);

      var box = targetNode.getClientRect({ relativeTo: stage, skipTransform: false });
      var pad = 8;
      cropX = Math.max(0, Math.floor(box.x - pad));
      cropY = Math.max(0, Math.floor(box.y - pad));
      cropW = Math.min(canvasW - cropX, Math.ceil(box.width + pad * 2));
      cropH = Math.min(canvasH - cropY, Math.ceil(box.height + pad * 2));
      if (cropW < 4) cropW = 4;
      if (cropH < 4) cropH = 4;

      var visibilityMap = new Map();
      layers.forEach(function (e) {
        visibilityMap.set(e, e.node.visible());
        if (e !== entry) e.node.visible(false);
        else e.node.visible(true);
      });
      var bgVis = backgroundNode ? backgroundNode.visible() : false;
      if (backgroundNode) backgroundNode.visible(false);

      snapCanvas = layer.toCanvas({
        pixelRatio: 1,
        x: cropX,
        y: cropY,
        width: cropW,
        height: cropH,
      });

      var forgeCanvas = document.createElement("canvas");
      forgeCanvas.width = cropW;
      forgeCanvas.height = cropH;
      var ctx = forgeCanvas.getContext("2d");
      ctx.drawImage(snapCanvas, 0, 0);

      dataUrl = forgeCanvas.toDataURL("image/png");

      layers.forEach(function (e) {
        if (visibilityMap.has(e)) e.node.visible(visibilityMap.get(e));
      });
      if (backgroundNode) backgroundNode.visible(bgVis);
    } finally {
      if (transformer) transformer.visible(prevTransVis);
      stage.scale(savedScale);
      stage.position(savedPos);
      stage.width(savedW);
      stage.height(savedH);
      if (prevSelected) selectNode(prevSelected);
      layer.batchDraw();
    }

    var defaultName = entry.name ? (entry.name + " Sticker") : "My Custom Sticker";
    currentForgeData = {
      dataUrl: dataUrl,
      width: cropW,
      height: cropH,
      blob: dataUrlToBlob(dataUrl),
      name: defaultName,
    };

    openStickerForgeModal(currentForgeData);
    return currentForgeData;
  }

  function openStickerForgeModal(data) {
    if (!stickerForgeModal) return;
    if (forgePreviewImg) forgePreviewImg.src = data.dataUrl;
    if (forgePreviewDims) forgePreviewDims.textContent = data.width + " × " + data.height + " px";
    if (forgeStickerName) forgeStickerName.value = data.name || "My Custom Sticker";
    stickerForgeModal.hidden = false;
  }

  function closeStickerForgeModal() {
    if (stickerForgeModal) stickerForgeModal.hidden = true;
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
    if (layerCount) layerCount.textContent = layers.length;
    if (layerCountDrawer) layerCountDrawer.textContent = layers.length;
    document.querySelectorAll(".layer-count").forEach(function (el) {
      el.textContent = layers.length;
    });
    layersEmpty.style.display = layers.length ? "none" : "block";

    var icons = { text: "T", shape: "▭", image: "🖼", gif: "🎞", line: "✏️", video: "🎬", sticker: "🌟", rainbow: "🌈" };

    layers.forEach(function (entry) {
      var li = document.createElement("li");
      li.className = "layer-item";
      if (entry.id === selectedId) li.classList.add("selected");
      if (entry.locked) li.classList.add("locked");
      if (!entry.visible) li.classList.add("hidden");
      li.dataset.id = entry.id;

      var icon = document.createElement("span");
      icon.className = "layer-type";
      icon.textContent = entry.type === "shape"
        ? (shapeIcons[entry.shapeType] || icons.shape)
        : (entry.brushStyle === "glow" ? "✨" : (entry.brushStyle === "rainbow" ? "🌈" : (icons[entry.type] || "•")));

      var name = document.createElement("span");
      name.className = "layer-name";
      name.textContent = entry.name;

      var controls = document.createElement("span");
      controls.className = "layer-controls";
      controls.appendChild(layerBtn("↑", "Move up", function () { moveLayer(entry.id, -1); }));
      controls.appendChild(layerBtn("↓", "Move down", function () { moveLayer(entry.id, 1); }));
      var layerIdx = layers.findIndex(function (l) { return l.id === entry.id; });
      var canMerge = layerIdx >= 0 && layerIdx < layers.length - 1 && !entry.locked && !entry.isBackground && !layers[layerIdx + 1].locked && !layers[layerIdx + 1].isBackground;
      if (canMerge) {
        controls.appendChild(layerBtn("⤓", "Merge Down", function () {
          mergeDown(entry.id);
        }));
      }
      if (!entry.isBackground) {
        controls.appendChild(layerBtn("⭐", "Bake to Sticker", function () {
          bakeToSticker(entry.id);
        }));
      }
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
    var isLocked = (entry.lockAspectRatio !== false);
    if (!videoRecording) {
      if (isLocked) {
        transformer.keepRatio(true);
        transformer.enabledAnchors(["top-left", "top-right", "bottom-left", "bottom-right"]);
      } else {
        transformer.keepRatio(false);
        transformer.enabledAnchors([
          "top-left", "top-center", "top-right",
          "middle-right", "bottom-right", "bottom-center",
          "bottom-left", "middle-left"
        ]);
      }
      transformer.attachTo(entry.node);
      transformer.moveToTop();
      transformer.batchDraw();
    }
    var lockBtn = btnNodeLockRatio || document.getElementById("btn-node-lock-ratio");
    var lockIcon = lockRatioIcon || document.getElementById("lock-ratio-icon");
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
    layers.forEach(function (e) {
      if (e.node && typeof e.node.draggable === "function") {
        e.node.draggable(e.id === id && !e.locked);
      }
    });
    if (entry.type === "text") {
      showTextToolbar(entry);
      hideShapeToolbar();
      if (brushToolbar) brushToolbar.hidden = true;
    } else if (entry.type === "shape") {
      showShapeToolbar(entry);
      hideTextToolbar();
      if (brushToolbar) brushToolbar.hidden = true;
    } else {
      hideTextToolbar();
      hideShapeToolbar();
    }
    showEffectsToolbar(entry);
    showVideoToolbar(entry);
    showMediaMaskToolbar(entry);
    syncColorFromSelection();
    syncOpacityFromSelection();
    layer.batchDraw();
    renderLayers();
    updateContextualShelf();
    syncZOrderChips();
  }

  function deselect(skipRender) {
    if (selectedId) {
      transformer.keepRatio(false);
      transformer.detach();
      selectedId = null;
      if (!skipRender) renderLayers();
    }
    layers.forEach(function (e) {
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
    layer.batchDraw();
    updateContextualShelf();
  }

  function startTextEdit(entry) {
    var node = entryText(entry);
    var pos = node.getAbsolutePosition();
    var scale = stage.scaleX();
    var hr = hostRect();
    var screenX = hr.left + pos.x;
    var screenY = hr.top + pos.y;
    var textW = node.width() || node.getClientRect().width || 200;

    var textarea = document.createElement("textarea");
    textarea.id = "canvas-text-editor";
    textarea.className = "text-tool-input";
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
    textarea.style.zIndex = "60";
    document.body.appendChild(textarea);

    var doneBtn = document.createElement("button");
    doneBtn.id = "btn-text-done";
    doneBtn.type = "button";
    doneBtn.textContent = "✓ Done";
    document.body.appendChild(doneBtn);

    function positionDoneBtn() {
      var rect = textarea.getBoundingClientRect();
      var btnW = doneBtn.offsetWidth || 70;
      var btnH = doneBtn.offsetHeight || 26;
      var left = rect.right - btnW;
      var top = rect.top - btnH - 8;
      if (top < 10) {
        top = rect.bottom + 8;
      }
      doneBtn.style.left = Math.max(10, Math.min(window.innerWidth - btnW - 10, left)) + "px";
      doneBtn.style.top = Math.max(10, top) + "px";
    }
    positionDoneBtn();

    textarea.focus();
    textarea.select();

    function updateText() {
      node.text(textarea.value);
      layoutPill(entry.node);
      layer.batchDraw();
      positionDoneBtn();
    }

    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      node.text(textarea.value.replace(/\n$/, ""));
      layoutPill(entry.node);
      if (textarea.parentNode) textarea.remove();
      if (doneBtn.parentNode) doneBtn.remove();
      window.removeEventListener("keydown", onKey);
      selectNode(entry.id);
      layer.batchDraw();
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

    doneBtn.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
    doneBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      textarea.blur();
      finish();
    });

    textarea.addEventListener("input", updateText);
    textarea.addEventListener("blur", function () {
      setTimeout(finish, 100);
    });
    window.addEventListener("keydown", onKey);
  }

  function makeEditableText(initialText, x, y) {
    var node = createTextNode({
      x: x,
      y: y,
      text: initialText,
      fontSize: 64,
      fontFamily: (appState && appState.activeFontFamily) || FONTS.sans,
      fill: "#ffffff"
    });
    layer.add(node);
    var entry = addEntry("text", "Text", node, { textNode: node.textNode || node, background: null });
    entry.lockAspectRatio = false;
    startTextEdit(entry);
    selectNode(entry.id);
    return entry;
  }

  function addTextTool() {
    var c = stage.getSize();
    makeEditableText("Double-click to edit", c.width / 2 - 180, c.height / 2 - 40);
  }

  function addShape(type) {
    setTool("select");
    var node = createShapeNode(type);
    if (!node) return null;
    layer.add(node);
    var entry = addEntry("shape", SHAPE_NAMES[type] || "Shape", node, { shapeType: type });
    entry.lockAspectRatio = (type === "circle" || type === "star");
    selectNode(entry.id);
    return entry;
  }

  function createShapeNode(type) {
    var w = 220;
    var h = 140;
    var cx = canvasW / 2;
    var cy = canvasH / 2;
    var x = (canvasW - w) / 2;
    var y = (canvasH - h) / 2;
    var s = SHAPE_STYLES;
    var node;

    switch (type) {
      case "circle":
        node = new Konva.Circle({
          x: cx,
          y: cy,
          radius: Math.min(w, h) / 2,
          fill: appState.activeColor,
          stroke: s.stroke,
          strokeWidth: s.strokeWidth,
          shadowColor: s.shadowColor,
          shadowOpacity: s.shadowOpacity,
          shadowBlur: s.shadowBlur,
          shadowOffsetX: s.shadowOffsetX,
          shadowOffsetY: s.shadowOffsetY,
        });
        break;
      case "star":
        node = new Konva.Star({
          x: cx,
          y: cy,
          numPoints: 5,
          innerRadius: 42,
          outerRadius: 100,
          fill: appState.activeColor,
          stroke: s.stroke,
          strokeWidth: s.strokeWidth,
          shadowColor: s.shadowColor,
          shadowOpacity: s.shadowOpacity,
          shadowBlur: s.shadowBlur,
          shadowOffsetX: s.shadowOffsetX,
          shadowOffsetY: s.shadowOffsetY,
        });
        break;
      case "arrow":
        node = new Konva.Arrow({
          x: cx - 80,
          y: cy,
          points: [0, 0, 160, 0],
          pointerLength: 12,
          pointerWidth: 12,
          fill: appState.activeColor,
          stroke: appState.activeColor,
          strokeWidth: appState.activeBrushSize || 4,
          draggable: true,
        });
        break;
      case "line":
        node = new Konva.Line({
          x: cx - 80,
          y: cy,
          points: [0, 0, 160, 0],
          stroke: appState.activeColor,
          strokeWidth: appState.activeBrushSize || 4,
          lineCap: "round",
          lineJoin: "round",
          draggable: true,
        });
        break;
      case "bubble":
        node = new Konva.Path({
          x: x + 30,
          y: y - 10,
          data: BUBBLE_PATH,
          fill: appState.activeColor,
          stroke: s.stroke,
          strokeWidth: s.strokeWidth,
          shadowColor: s.shadowColor,
          shadowOpacity: s.shadowOpacity,
          shadowBlur: s.shadowBlur,
          shadowOffsetX: s.shadowOffsetX,
          shadowOffsetY: s.shadowOffsetY,
        });
        break;
      default:
        node = new Konva.Rect({
          x: x,
          y: y,
          width: w,
          height: h,
          cornerRadius: 12,
          fill: appState.activeColor,
          stroke: s.stroke,
          strokeWidth: s.strokeWidth,
          shadowColor: s.shadowColor,
          shadowOpacity: s.shadowOpacity,
          shadowBlur: s.shadowBlur,
          shadowOffsetX: s.shadowOffsetX,
          shadowOffsetY: s.shadowOffsetY,
        });
        break;
    }

    node.draggable(true);
    return node;
  }

  function addSticker(key) {
    var s = STICKERS[key];
    if (!s) return null;
    var src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s.svg);
    loadImage(src).then(function (img) {
      var newEntry = addImageNode(img, src, null, s.name);
      if (newEntry) {
        newEntry.lockAspectRatio = true;
        selectNode(newEntry.id);
        setTool("select");
      }
    });
    return s;
  }

  // ---------- Baba Stickers & IndexedDB Vault ----------

  var babaVault = {
    db: null,
    init: function () {
      var self = this;
      return new Promise(function (resolve) {
        if (!window.indexedDB) {
          resolve(null);
          return;
        }
        var req = indexedDB.open("iyou_draw_stickers", 1);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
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
      var self = this;
      return new Promise(function (resolve) {
        if (!self.db) {
          self.init().then(function (db) {
            if (!db) return resolve([]);
            self.getAll().then(resolve);
          });
          return;
        }
        try {
          var tx = self.db.transaction("baba_custom_vault", "readonly");
          var store = tx.objectStore("baba_custom_vault");
          var req = store.getAll();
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
      var self = this;
      return new Promise(function (resolve, reject) {
        if (!self.db) {
          self.init().then(function (db) {
            if (!db) return reject(new Error("No IndexedDB"));
            self.put(item).then(resolve).catch(reject);
          });
          return;
        }
        try {
          var tx = self.db.transaction("baba_custom_vault", "readwrite");
          var store = tx.objectStore("baba_custom_vault");
          var req = store.put(item);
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
      var self = this;
      return new Promise(function (resolve, reject) {
        if (!self.db) {
          self.init().then(function (db) {
            if (!db) return resolve(false);
            self.delete(id).then(resolve).catch(reject);
          });
          return;
        }
        try {
          var tx = self.db.transaction("baba_custom_vault", "readwrite");
          var store = tx.objectStore("baba_custom_vault");
          var req = store.delete(id);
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

  function addStickerNode(sticker, pos) {
    setTool("select");
    var isGif = sticker.isAnimated || (sticker.mime === "image/gif") || /\.gif$/i.test(sticker.src || "");
    if (isGif) {
      var src = sticker.src || sticker.dataUrl;
      if (src && src.indexOf("data:") === 0) {
        try {
          var bin = atob(src.split(",")[1]);
          var buf = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
          addAnimatedSticker(sticker, buf.buffer, pos);
          return;
        } catch (e) {}
      }
      if (src) {
        fetch(src)
          .then(function (r) {
            if (!r.ok) throw new Error("gif fetch " + r.status);
            return r.arrayBuffer();
          })
          .then(function (buffer) {
            addAnimatedSticker(sticker, buffer, pos);
          })
          .catch(function () {
            addBabaFallbackSticker(sticker, pos);
          });
        return;
      }
    }

    if (sticker.src || sticker.dataUrl) {
      loadImage(sticker.src || sticker.dataUrl).then(
        function (img) { addStaticSticker(sticker, img, pos); },
        function () { addBabaFallbackSticker(sticker, pos); }
      );
      return;
    }
    addBabaFallbackSticker(sticker, pos);
  }

  var spawnSticker = addStickerNode;
  window.spawnSticker = addStickerNode;

  // The Blossom CDN is a separate failure domain from the vault: the catalogue
  // can resolve while every asset 404s (or the TLS cert is not yet valid). When
  // that happens we still place the sticker using the inline `fallback_svg_data`
  // poster that shipped with the catalogue entry.
  function addBabaFallbackSticker(sticker, pos) {
    if (sticker._fallbackAttempted) return;
    sticker._fallbackAttempted = true;
    if (!sticker.fallbackSrc) {
      console.warn("Sticker could not be loaded and has no inline fallback:", sticker.slug || sticker.id);
      return;
    }
    loadImage(sticker.fallbackSrc).then(
      function (img) {
        // `sticker.isAnimated` is the authoritative flag from the catalogue, so
        // an animated sticker keeps it here (we are only painting its poster)
        // and a static one stays static. Either way the canonical CDN address
        // rides along on the entry, so a later save/load re-fetches the real
        // asset once the CDN is back.
        addStaticSticker(sticker, img, pos);
      },
      function () {
        console.warn("Sticker inline fallback failed too:", sticker.slug || sticker.id);
      }
    );
  }

  // Provenance carried from a catalogue entry onto the layer entry. Library
  // stickers are already content-addressed upstream, so this records *where* the
  // asset came from — it never triggers a re-upload (attachBlossom stays gated
  // behind `file && buffer`, which library stickers never satisfy).
  function babaProvenance(sticker) {
    return {
      babaSlug: sticker.slug || ("baba-" + (sticker.id || "sticker")),
      babaId: sticker.id || null,
      sha256: sticker.sha256 || null,
      frameCount: sticker.frameCount || 1,
      fps: typeof sticker.fps === "number" ? sticker.fps : null,
      // Serialized with the layer so a project still opens when the Blossom CDN
      // is unreachable. One bounded poster replaces N inlined animation frames.
      fallbackSrc: sticker.fallbackSrc || sticker.dataUrl || null,
    };
  }

  function addStaticSticker(sticker, img, pos) {
    var natW = img.naturalWidth || img.width || sticker.width || 180;
    var natH = img.naturalHeight || img.height || sticker.height || 180;
    // Match uploaded-image placement so catalogue stickers sit at the same
    // visual scale as everything else on the artboard.
    var scale = fitToCanvas(natW, natH);
    var w = Math.round(natW * scale);
    var h = Math.round(natH * scale);
    var x = (pos && typeof pos.x === "number") ? Math.round(pos.x - w / 2) : Math.round((canvasW - w) / 2);
    var y = (pos && typeof pos.y === "number") ? Math.round(pos.y - h / 2) : Math.round((canvasH - h) / 2);

    var imageNode = new Konva.Image({
      image: img,
      x: x,
      y: y,
      width: w,
      height: h,
      draggable: true,
    });
    layer.add(imageNode);
    var entry = addEntry("sticker", sticker.name || "Sticker", imageNode, Object.assign(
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
    layer.batchDraw();
  }

  function addAnimatedSticker(sticker, buffer, pos) {
    var parsed = parseGif(buffer);
    if (!parsed) {
      loadImage(sticker.src || sticker.dataUrl).then(function (img) {
        addStaticSticker(sticker, img, pos);
      });
      return;
    }
    var canvas = document.createElement("canvas");
    canvas.width = parsed.width;
    canvas.height = parsed.height;
    var ctx = canvas.getContext("2d");
    ctx.putImageData(parsed.frames[0].imgData, 0, 0);

    var natW = parsed.width;
    var natH = parsed.height;
    var scale = fitToCanvas(natW, natH);
    var w = Math.round(natW * scale);
    var h = Math.round(natH * scale);
    var x = (pos && typeof pos.x === "number") ? Math.round(pos.x - w / 2) : Math.round((canvasW - w) / 2);
    var y = (pos && typeof pos.y === "number") ? Math.round(pos.y - h / 2) : Math.round((canvasH - h) / 2);


    var imageNode = new Konva.Image({
      image: canvas,
      x: x,
      y: y,
      width: w,
      height: h,
      draggable: true,
    });
    layer.add(imageNode);
    var entry = addEntry("sticker", sticker.name || "Sticker", imageNode, Object.assign(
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

    var runtime = {
      frames: parsed.frames,
      index: 0,
      lastUpdate: performance.now(),
      canvas: canvas,
      ctx: ctx,
      node: imageNode,
      parsed: true,
    };
    gifs.set(entry.id, runtime);
    if (rafId === null) rafId = requestAnimationFrame(tick);
    selectNode(entry.id);
    setTool("select");
    layer.batchDraw();
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      if (/^https?:/i.test(src)) img.crossOrigin = "anonymous";
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  function attachBlossom(entry, file, buffer) {
    if (!entry || !window.BlossomUploader || !crypto || !crypto.subtle) return;
    var mime = file && file.type ? file.type : entry.mime;
    var pending = BlossomUploader.upload(buffer, mime, file && file.name)
      .then(function (meta) {
        entry.blossom = meta;
        if (!entry.mime) entry.mime = meta.mime;
        return meta;
      })
      .catch(function () {
        entry.blossom = null;
      });
    blossomPending.push(pending);
  }

  function pendingBlossomReady(timeoutMs) {
    if (!blossomPending.length) return Promise.resolve();
    var settle = Promise.allSettled(blossomPending.slice());
    var deadline = new Promise(function (resolve) {
      setTimeout(resolve, timeoutMs || 8000);
    });
    return Promise.race([settle, deadline]);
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
          addGifNode(dataUrl, buffer, atPointer, file);
        });
      };
      reader.readAsDataURL(file);
      return;
    }

    var objectUrl = URL.createObjectURL(file);
    file.arrayBuffer().then(function (buffer) {
      loadImage(objectUrl).then(function (img) {
        addImageNode(img, objectUrl, atPointer, null, file, buffer);
      });
    }).catch(function () {
      URL.revokeObjectURL(objectUrl);
    });
  }

  function addImageNode(img, src, atPointer, name, file, buffer) {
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
    var entry = addEntry("image", name || "Image", imageNode);
    entry.lockAspectRatio = true;
    entry.mime = file && file.type ? file.type : "image/png";
    entry.naturalW = img.naturalWidth || img.width;
    entry.naturalH = img.naturalHeight || img.height;
    if (file && buffer) attachBlossom(entry, file, buffer);
    selectNode(imageNode.id());
    setTool("select");
    URL.revokeObjectURL(src);
    layer.batchDraw();
    return entry;
  }

  // Sizes a floating (picture-in-picture) video so it keeps its native aspect
  // ratio and stays inside the artboard, re-centring on the node so the swap
  // from the placeholder box is not visible.
  function sizeFloatingVideo(videoNode, vw, vh) {
    if (!vw || !vh) return;
    var cx = videoNode.x() + videoNode.width() / 2;
    var cy = videoNode.y() + videoNode.height() / 2;
    var scale = fitToCanvas(vw, vh);
    var w = vw * scale;
    var h = vh * scale;
    videoNode.width(w);
    videoNode.height(h);
    videoNode.x(Math.round(cx - w / 2));
    videoNode.y(Math.round(cy - h / 2));
  }

  function addVideoLayer(fileOrUrl, file, buffer, isBackground) {
    var asBackground = isBackground !== false;
    if (typeof fileOrUrl !== "string") {
      var srcFile = fileOrUrl;
      srcFile.arrayBuffer().then(function (buf) {
        var reader = new FileReader();
        reader.onload = function () {
          addVideoLayer(reader.result, srcFile, buf, asBackground);
        };
        reader.readAsDataURL(srcFile);
      }).catch(function () {
        showExportBadge("Failed to read video file", true);
        setTimeout(hideExportBadge, 4000);
      });
      return;
    }

    var video = document.createElement("video");
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.src = fileOrUrl;
    video.load();

    var videoNode = new Konva.Image({
      image: video,
      x: 0,
      y: 0,
      width: asBackground ? canvasW : Math.round(canvasW * 0.6),
      height: asBackground ? canvasH : Math.round(canvasH * 0.6),
      draggable: !asBackground,
      listening: !asBackground,
    });
    if (!asBackground) {
      // Centre the placeholder so the aspect-fit correction on `loadeddata`
      // keeps the layer visually still.
      videoNode.x(Math.round((canvasW - videoNode.width()) / 2));
      videoNode.y(Math.round((canvasH - videoNode.height()) / 2));
    }
    layer.add(videoNode);

    var entryRef = null;
    video.addEventListener("play", function () {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    });
    video.addEventListener("loadeddata", function () {
      if (!entryRef) return;
      entryRef.naturalW = video.videoWidth;
      entryRef.naturalH = video.videoHeight;
      if (!asBackground) sizeFloatingVideo(videoNode, video.videoWidth, video.videoHeight);
      video.play().catch(function () {});
      layer.batchDraw();
      updateExportDurationHint();
    });
    video.addEventListener("error", function () {
      showExportBadge("Could not load video", true);
      setTimeout(hideExportBadge, 4000);
    });

    // A background plate is registered at the bottom of the stack and locked
    // before anything can paint; a floating layer mounts like any other media.
    var entry = addEntry("video", asBackground ? "Video Base" : "Video", videoNode, {
      video: video,
      src: fileOrUrl,
      muted: true,
      isBackground: asBackground,
      lockAspectRatio: true,
    }, { background: asBackground });
    entryRef = entry;
    entry.lockAspectRatio = true;
    entry.mime = file && file.type ? file.type : "video/mp4";
    if (file && buffer) attachBlossom(entry, file, buffer);
    videos.set(entry.id, entry);
    video.addEventListener("play", function () { if (selectedId === entry.id) showVideoToolbar(entry); });
    video.addEventListener("pause", function () { if (selectedId === entry.id) showVideoToolbar(entry); });
    // Background plates are locked, so selectNode() would refuse them anyway.
    if (!asBackground) selectNode(entry.id);
    layer.batchDraw();
    return entry;
  }

  // The longest playable video on the canvas decides the default export length.
  function findActiveVideoElement() {
    var longest = null;
    var longestSecs = -1;
    videos.forEach(function (entry) {
      if (!entry || !entry.video || !entry.visible) return;
      var d = entry.video.duration;
      if (!d || !isFinite(d) || d <= 0) return;
      if (d > longestSecs) {
        longestSecs = d;
        longest = entry.video;
      }
    });
    return longest;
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

  function addGifNode(dataUrl, buffer, atPointer, file) {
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
      entry.lockAspectRatio = true;
      entry.mime = file && file.type ? file.type : "image/gif";
      entry.naturalW = w;
      entry.naturalH = h;
      if (file && buffer) attachBlossom(entry, file, buffer);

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
      setTool("select");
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
        entry.lockAspectRatio = true;
        entry.mime = file && file.type ? file.type : "image/gif";
        entry.naturalW = source.width;
        entry.naturalH = source.height;
        if (file && buffer) attachBlossom(entry, file, buffer);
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
        setTool("select");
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
    videos.forEach(function (v) {
      if (v.video && !v.video.paused && !v.video.ended) dirty = true;
    });
    if (dirty) layer.batchDraw();
    rafId = requestAnimationFrame(tick);
  }

  function updateContextualShelf() {
    if (!contextualShelf) return;

    var selectedEntry = selectedId ? layerMap.get(selectedId) : null;
    var isBrush = (tool === "brush" || tool === "bucket") && !selectedEntry;
    var isEraser = (tool === "eraser") && !selectedEntry;

    if (brushToolbar) brushToolbar.hidden = !isBrush;
    if (eraserToolbar) eraserToolbar.hidden = !isEraser;

    // The bucket shares the brush shelf for its opacity slider, but has no
    // stroke style or width. Hiding those groups keeps the shelf honest instead
    // of offering controls the bucket ignores.
    var isBucket = (tool === "bucket") && !selectedEntry;
    if (brushStyleGroup) brushStyleGroup.hidden = isBucket;
    if (brushSizeWrap) brushSizeWrap.hidden = isBucket;
    if (qpAdjustRow) qpAdjustRow.hidden = false;

    if (selectedEntry) {
      if (selectedEntry.type === "text") {
        if (textToolbar) textToolbar.hidden = false;
        if (shapeToolbar) shapeToolbar.hidden = true;
      } else if (selectedEntry.type === "shape") {
        if (shapeToolbar) shapeToolbar.hidden = false;
        if (textToolbar) textToolbar.hidden = true;
      } else {
        if (textToolbar) textToolbar.hidden = true;
        if (shapeToolbar) shapeToolbar.hidden = true;
      }
    } else {
      if (textToolbar) textToolbar.hidden = true;
      if (shapeToolbar) shapeToolbar.hidden = true;
    }

    var isMedia = selectedEntry && (
      selectedEntry.type === "image" ||
      selectedEntry.type === "gif" ||
      selectedEntry.type === "sticker" ||
      selectedEntry.type === "video"
    );
    if (mediaMaskToolbar) {
      mediaMaskToolbar.hidden = !isMedia;
      if (isMedia) {
        var currentMask = selectedEntry.clipMask || "none";
        mediaMaskToolbar.querySelectorAll(".mask-opt-btn").forEach(function (btn) {
          btn.classList.toggle("active", btn.dataset.mask === currentMask);
        });
      }
    }

    var hasText = textToolbar && !textToolbar.hidden;
    var hasShape = shapeToolbar && !shapeToolbar.hidden;
    var hasEffects = effectsToolbar && !effectsToolbar.hidden;
    var hasVideo = videoToolbar && !videoToolbar.hidden;
    var hasMediaMask = mediaMaskToolbar && !mediaMaskToolbar.hidden;
    var hasBrush = brushToolbar && !brushToolbar.hidden;
    var hasEraser = eraserToolbar && !eraserToolbar.hidden;
    var hasShapeOpen = shapesPanel && !shapesPanel.hidden;

    var hasActiveInspectors = hasBrush || hasEraser || hasText || hasShape || hasEffects || hasVideo || hasMediaMask;
    var shouldShowShelf = hasActiveInspectors || hasShapeOpen;

    contextualShelf.hidden = !shouldShowShelf;
    contextualShelf.classList.toggle("popover-only", !hasActiveInspectors && hasShapeOpen);
  }

  function setTool(next) {
    tool = next;
    document.querySelectorAll(".tool, .tool-btn").forEach(function (t) {
      t.classList.toggle("active", t.id === "tool-" + next || t.dataset.tool === next);
    });
    if (tool !== "select") {
      deselect();
      if (shapesPanel && !shapesPanel.hidden) toggleShapesPanel(false);
      if (babaPanel && !babaPanel.hidden) toggleBabaPanel(false);
    }
    updateContextualShelf();
  }

  var shapesCloseTimer = null;

  function closeShapesPanel() {
    var panel = document.getElementById("shapes-panel");
    var toolBtn = document.getElementById("tool-shapes");
    if (panel) {
      panel.classList.remove("open");
      window.clearTimeout(shapesCloseTimer);
      shapesCloseTimer = window.setTimeout(function () {
        panel.classList.add("hidden");
        panel.hidden = true;
        updateContextualShelf();
      }, 260);
    }
    if (toolBtn) toolBtn.classList.remove("active");
  }

  function toggleShapesPanel(show) {
    if (!shapesPanel) return;
    var isCurrentlyOpen = !shapesPanel.hidden && !shapesPanel.classList.contains("hidden");
    var open = show === undefined ? !isCurrentlyOpen : !!show;
    if (!open) {
      closeShapesPanel();
      return;
    }
    window.clearTimeout(shapesCloseTimer);
    shapesPanel.hidden = false;
    shapesPanel.classList.remove("hidden");
    requestAnimationFrame(function () {
      shapesPanel.classList.add("open");
    });
    if (toolShapes) toolShapes.classList.add("active");
    if (babaPanel && (!babaPanel.hidden || babaPanel.classList.contains("open"))) closeBabaPanel();
    toggleLayersPanel(false);
    updateContextualShelf();
  }

  function closeBabaPanel() {
    var panel = document.getElementById("baba-panel");
    var scrim = document.getElementById("layers-scrim");
    var toolBtn = document.getElementById("tool-stickers");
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

  function openShapesPanel() {
    toggleShapesPanel(true);
  }

  function openBabaPanel() {
    toggleBabaPanel(true);
  }

  function toggleBabaPanel(show) {
    if (!babaPanel) return;
    var isCurrentlyOpen = !babaPanel.hidden && !babaPanel.classList.contains("hidden");
    var open = show === undefined ? !isCurrentlyOpen : !!show;
    if (!open) {
      closeBabaPanel();
      return;
    }
    babaPanel.hidden = false;
    babaPanel.classList.remove("hidden");
    babaPanel.classList.add("open");
    if (toolStickers) toolStickers.classList.add("active");
    if (layersScrim) {
      if (window.innerWidth <= 640) {
        layersScrim.classList.remove("hidden");
        layersScrim.classList.add("open");
        layersScrim.hidden = false;
      }
    }
    if (shapesPanel && (!shapesPanel.hidden || shapesPanel.classList.contains("open"))) closeShapesPanel();
    toggleLayersPanel(false);
    loadBabaCatalog();
    loadBabaVault();
  }

  function toggleLayersPanel(show) {
    if (!layersPanel) return;
    var isCurrentlyOpen = layersPanel.classList.contains("open");
    var open = show === undefined ? !isCurrentlyOpen : !!show;
    layersPanel.classList.toggle("open", open);
    if (layersScrim) {
      var isBabaOpenOnMobile = window.innerWidth <= 640 && babaPanel && !babaPanel.hidden;
      var scrimActive = open || isBabaOpenOnMobile;
      layersScrim.classList.toggle("open", scrimActive);
      layersScrim.hidden = !scrimActive;
    }
    if (btnToggleLayers) {
      btnToggleLayers.classList.toggle("active", open);
    }
    if (open) {
      if (shapesPanel && !shapesPanel.hidden) toggleShapesPanel(false);
      if (babaPanel && !babaPanel.hidden) toggleBabaPanel(false);
    }
    setTimeout(fitStage, 50);
  }

  // Catalogue lifecycle is tri-state so a failed load is retryable instead of
  // being latched shut for the lifetime of the page.
  var babaCatalogState = "idle";
  function loadBabaCatalog(force) {
    if (!babaCatalogGrid) return;
    if (babaCatalogState === "loaded" && !force) return;
    if (babaCatalogState === "loading") return;
    babaCatalogState = "loading";
    showBabaGridStatus(babaCatalogGrid, "loading", "Loading stickers…");

    fetch("/canvas/api/stickers/baba/")
      .then(function (r) {
        if (!r.ok) throw new Error("Catalog fetch " + r.status);
        return r.json();
      })
      .then(function (data) {
        babaCatalogState = "loaded";
        renderBabaCatalog((data && data.stickers) || []);
      })
      .catch(function (err) {
        // The proxy already degrades to the bundled manifest, so reaching here
        // means the whole sticker service is unreachable. Offer a retry rather
        // than leaving a dead grid behind.
        console.warn("Could not load /canvas/api/stickers/baba/:", err);
        babaCatalogState = "error";
        showBabaGridStatus(
          babaCatalogGrid,
          "error",
          "Sticker vault unavailable. Check that iyou_baba is running.",
          "Retry",
          function () { loadBabaCatalog(true); }
        );
      });
  }

  function showBabaGridStatus(container, state, message, actionLabel, onAction) {
    if (!container) return;
    container.innerHTML = "";
    container.setAttribute("data-load-state", state);
    var note = document.createElement("p");
    note.className = "baba-empty";
    note.textContent = message;
    container.appendChild(note);
    if (actionLabel && onAction) {
      var retry = document.createElement("button");
      retry.type = "button";
      retry.className = "baba-retry-btn";
      retry.textContent = actionLabel;
      retry.addEventListener("click", onAction);
      container.appendChild(retry);
    }
  }

  // Builds one sticker tile. Every upstream string is assigned through
  // textContent/setAttribute so a hostile `name` or `src` can never become
  // markup.
  function buildBabaItem(s, onPick) {
    var item = document.createElement("div");
    item.className = "baba-item";
    item.title = s.name || "Sticker";
    item.dataset.slug = s.slug || s.id || "";
    item.draggable = true;
    item.addEventListener("dragstart", function (e) {
      try {
        e.dataTransfer.setData("application/json", JSON.stringify(s));
        e.dataTransfer.setData("text/plain", s.name || "Sticker");
        e.dataTransfer.effectAllowed = "copy";
      } catch (err) {}
    });

    var preview = document.createElement("div");
    preview.className = "baba-preview";
    var img = document.createElement("img");
    // The Blossom CDN can be down independently of the vault; the inline
    // fallback SVG keeps the grid legible in that case.
    img.src = s.src || s.fallbackSrc || "";
    img.alt = s.name || "Sticker";
    img.loading = "lazy";
    if (!s.src && s.fallbackSrc) img.dataset.fallback = "1";
    if (s.src) {
      // Only demote to the inline fallback when the CDN genuinely fails.
      img.addEventListener("error", function () {
        if (s.fallbackSrc && img.src !== s.fallbackSrc) img.src = s.fallbackSrc;
      });
    }
    preview.appendChild(img);

    if (s.isAnimated) {
      var badge = document.createElement("span");
      badge.className = "baba-anim-badge";
      badge.textContent = "GIF";
      preview.appendChild(badge);
    }

    var label = document.createElement("span");
    label.className = "baba-name";
    label.textContent = s.name || "Sticker";

    item.appendChild(preview);
    item.appendChild(label);
    item.addEventListener("click", function () {
      if (onPick) onPick(s);
    });
    return item;
  }

  function getVisibleViewportCenter() {
    var ws = document.getElementById("workspace");
    if (!ws || !stage) return { x: canvasW / 2, y: canvasH / 2 };
    var wsR = ws.getBoundingClientRect();
    var screenX = wsR.left + wsR.width / 2;
    var screenY = wsR.top + wsR.height / 2;
    var hr = hostRect();
    var scale = stage.scaleX() || 1;
    var x = (screenX - hr.left - stage.x()) / scale;
    var y = (screenY - hr.top - stage.y()) / scale;
    if (isNaN(x) || isNaN(y)) return { x: canvasW / 2, y: canvasH / 2 };
    return {
      x: Math.round(Math.max(0, Math.min(canvasW, x))),
      y: Math.round(Math.max(0, Math.min(canvasH, y))),
    };
  }

  function renderStickerGrid(container, stickers, emptyMessage) {
    if (!container) return;
    container.innerHTML = "";
    if (!stickers || !stickers.length) {
      showBabaGridStatus(container, "empty", emptyMessage || "No stickers available.");
      return;
    }
    container.removeAttribute("data-load-state");
    stickers.forEach(function (s) {
      container.appendChild(
        buildBabaItem(s, function (sticker) {
          var pos = (window.innerWidth <= 768) ? getVisibleViewportCenter() : undefined;
          addStickerNode(sticker, pos);
          toggleBabaPanel(false);
        })
      );
    });
  }

  function renderBabaCatalog(stickers) {
    renderStickerGrid(babaCatalogGrid, stickers, "No stickers available.");
  }

  // ---------- Subscribed Sovereign Drawer ----------
  var babaDrawerLoaded = false;
  var babaDrawerLoading = false;

  function loadSubscribedDrawer(force) {
    var loadingEl = document.getElementById("baba-drawer-loading");
    var packsEl = document.getElementById("baba-drawer-packs");
    if (!packsEl) return;

    if (babaDrawerLoaded && !force) return;
    if (babaDrawerLoading) return;
    babaDrawerLoading = true;

    if (loadingEl) {
      loadingEl.hidden = false;
      loadingEl.classList.remove("hidden");
    }

    fetch("/canvas/api/stickers/drawer/")
      .then(function (r) {
        if (!r.ok) throw new Error("Drawer fetch " + r.status);
        return r.json();
      })
      .then(function (data) {
        babaDrawerLoading = false;
        babaDrawerLoaded = true;
        if (loadingEl) {
          loadingEl.hidden = true;
          loadingEl.classList.add("hidden");
        }
        renderSubscribedPacks(packsEl, data);
      })
      .catch(function (err) {
        babaDrawerLoading = false;
        console.warn("Could not load /canvas/api/stickers/drawer/:", err);
        if (loadingEl) {
          loadingEl.hidden = true;
          loadingEl.classList.add("hidden");
        }
        packsEl.innerHTML = "";
        var errCard = document.createElement("div");
        errCard.className = "rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/40 p-4 text-center text-xs text-rose-700 dark:text-rose-300";
        errCard.innerHTML = '<p class="mb-2">Could not sync your sovereign drawer.</p><button type="button" class="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded font-mono text-xs">Retry</button>';
        errCard.querySelector("button").addEventListener("click", function () {
          loadSubscribedDrawer(true);
        });
        packsEl.appendChild(errCard);
      });
  }

  function renderSubscribedPacks(packsEl, data) {
    packsEl.innerHTML = "";

    // If !data.authenticated: Display a clean card with "Sign in with Sovereign Key to access your custom sticker drawer" linking to /oidc/authenticate/.
    if (!data || !data.authenticated) {
      var authCard = document.createElement("div");
      authCard.className = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 p-5 text-center shadow-sm";
      authCard.innerHTML =
        '<div class="w-10 h-10 mx-auto mb-3 rounded-full bg-fuchsia-100 dark:bg-fuchsia-950/60 flex items-center justify-center text-fuchsia-600 dark:text-fuchsia-400 text-lg">🔑</div>' +
        '<h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">Sign in with Sovereign Key</h4>' +
        '<p class="text-xs text-slate-600 dark:text-slate-400 mb-4">Sign in with Sovereign Key to access your custom sticker drawer</p>' +
        '<a href="/oidc/authenticate/" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white transition-colors shadow-sm">🔑 Authenticate</a>';
      packsEl.appendChild(authCard);
      return;
    }

    // If data.packs.length === 0: Display "Your drawer is empty. Browse baba.iyou.me to subscribe to packs!" with a link to https://baba.iyou.me.
    var packs = data.packs || [];
    if (!packs.length) {
      var emptyCard = document.createElement("div");
      emptyCard.className = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 p-5 text-center shadow-sm";
      emptyCard.innerHTML =
        '<div class="w-10 h-10 mx-auto mb-3 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-lg">📦</div>' +
        '<h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">Your drawer is empty</h4>' +
        '<p class="text-xs text-slate-600 dark:text-slate-400 mb-4">Your drawer is empty. Browse baba.iyou.me to subscribe to packs!</p>' +
        '<a href="https://baba.iyou.me" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white transition-colors shadow-sm">Browse baba.iyou.me</a>';
      packsEl.appendChild(emptyCard);
      return;
    }

    // Otherwise: Render each pack with its title and a responsive grid of sticker tiles.
    packs.forEach(function (pack) {
      var packSection = document.createElement("div");
      packSection.className = "pack-section space-y-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0";

      var packHeader = document.createElement("div");
      packHeader.className = "flex items-center justify-between px-1";

      var packTitle = document.createElement("h4");
      packTitle.className = "text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5";

      var icon = document.createElement("span");
      icon.className = "text-fuchsia-500";
      icon.textContent = "📁";
      packTitle.appendChild(icon);

      var titleText = document.createTextNode(" " + (pack.title || "Untitled Pack"));
      packTitle.appendChild(titleText);

      var countSpan = document.createElement("span");
      countSpan.className = "text-[10px] font-normal text-slate-500 dark:text-slate-400 ml-1";
      countSpan.textContent = "(" + (pack.sticker_count || (pack.stickers && pack.stickers.length) || 0) + ")";
      packTitle.appendChild(countSpan);

      packHeader.appendChild(packTitle);
      packSection.appendChild(packHeader);

      var grid = document.createElement("div");
      grid.className = "baba-grid";

      (pack.stickers || []).forEach(function (sticker) {
        var item = buildBabaItem(sticker, function (s) {
          var pos = (window.innerWidth <= 768) ? getVisibleViewportCenter() : undefined;
          addStickerNode(s, pos);
          toggleBabaPanel(false);
        });
        grid.appendChild(item);
      });

      packSection.appendChild(grid);
      packsEl.appendChild(packSection);
    });
  }

  // ---------- Official Preset Volumes ----------
  var babaVolumesLoaded = false;
  var babaVolumesLoading = false;

  function loadOfficialVolumes(force) {
    var loadingEl = document.getElementById("baba-volumes-loading");
    var listEl = document.getElementById("baba-volumes-list");
    if (!listEl) return;

    if (babaVolumesLoaded && !force) return;
    if (babaVolumesLoading) return;
    babaVolumesLoading = true;

    if (loadingEl) {
      loadingEl.hidden = false;
      loadingEl.classList.remove("hidden");
    }

    fetch("/canvas/api/stickers/volumes/")
      .then(function (r) {
        if (!r.ok) throw new Error("Volumes fetch " + r.status);
        return r.json();
      })
      .then(function (data) {
        babaVolumesLoading = false;
        babaVolumesLoaded = true;
        if (loadingEl) {
          loadingEl.hidden = true;
          loadingEl.classList.add("hidden");
        }
        renderOfficialVolumes(listEl, data);
      })
      .catch(function (err) {
        babaVolumesLoading = false;
        console.warn("Could not load /canvas/api/stickers/volumes/:", err);
        if (loadingEl) {
          loadingEl.hidden = true;
          loadingEl.classList.add("hidden");
        }
        listEl.innerHTML = "";
        var errCard = document.createElement("div");
        errCard.className = "rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/40 p-4 text-center text-xs text-rose-700 dark:text-rose-300";
        errCard.innerHTML = '<p class="mb-2">Could not load curated volumes.</p><button type="button" class="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded font-mono text-xs">Retry</button>';
        errCard.querySelector("button").addEventListener("click", function () {
          loadOfficialVolumes(true);
        });
        listEl.appendChild(errCard);
      });
  }

  function renderOfficialVolumes(listEl, data) {
    listEl.innerHTML = "";
    var volumes = (data && data.volumes) || [];
    if (!volumes.length) {
      var emptyCard = document.createElement("div");
      emptyCard.className = "rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 p-5 text-center shadow-sm";
      emptyCard.innerHTML =
        '<div class="w-10 h-10 mx-auto mb-3 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-lg">📦</div>' +
        '<h4 class="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">No Curated Volumes Found</h4>' +
        '<p class="text-xs text-slate-600 dark:text-slate-400">Official preset volumes are temporarily unavailable.</p>';
      listEl.appendChild(emptyCard);
      return;
    }

    volumes.forEach(function (vol) {
      var section = document.createElement("div");
      section.className = "volume-section space-y-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0";

      var header = document.createElement("div");
      header.className = "flex items-center justify-between px-1";

      var titleWrap = document.createElement("div");
      titleWrap.className = "flex items-center gap-1.5";

      var icon = document.createElement("span");
      icon.className = "text-fuchsia-500";
      icon.textContent = "📦";
      titleWrap.appendChild(icon);

      var titleH4 = document.createElement("h4");
      titleH4.className = "text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider";
      titleH4.textContent = vol.title || "Preset Volume";
      titleWrap.appendChild(titleH4);

      var countSpan = document.createElement("span");
      countSpan.className = "text-[10px] font-normal text-slate-500 dark:text-slate-400 ml-1";
      countSpan.textContent = "(" + (vol.sticker_count || (vol.stickers && vol.stickers.length) || 0) + ")";
      titleWrap.appendChild(countSpan);

      header.appendChild(titleWrap);

      if (vol.category) {
        var badge = document.createElement("span");
        badge.className = "px-1.5 py-0.5 text-[10px] font-mono uppercase rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300";
        badge.textContent = vol.category;
        header.appendChild(badge);
      }

      section.appendChild(header);

      var grid = document.createElement("div");
      grid.className = "baba-grid";

      (vol.stickers || []).forEach(function (sticker) {
        var item = buildBabaItem(sticker, function (s) {
          var pos = (window.innerWidth <= 768) ? getVisibleViewportCenter() : undefined;
          addStickerNode(s, pos);
          toggleBabaPanel(false);
        });
        grid.appendChild(item);
      });

      section.appendChild(grid);
      listEl.appendChild(section);
    });
  }

  // Alias loadBabaDrawer to loadSubscribedDrawer for backwards compatibility
  var loadBabaDrawer = loadSubscribedDrawer;

  var BABA_TAB_ACTIVE = "baba-subtab px-2.5 py-1 text-xs font-mono font-bold rounded-lg transition-colors bg-fuchsia-600 text-white shrink-0";
  var BABA_TAB_INACTIVE = "baba-subtab px-2.5 py-1 text-xs font-mono font-medium rounded-lg transition-colors text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white shrink-0";

  function switchBabaTab(tab) {
    var tabEssentials = document.getElementById("baba-tab-essentials");
    var tabVolumes = document.getElementById("baba-tab-volumes");
    var tabDrawer = document.getElementById("baba-tab-drawer");
    var tabVault = document.getElementById("baba-tab-vault");
    var catTab = document.getElementById("baba-catalog-tab");
    var essentialsCont = document.getElementById("baba-essentials-container");
    var volumesCont = document.getElementById("baba-volumes-container");
    var drawerCont = document.getElementById("baba-drawer-container");
    var vaultTab = document.getElementById("baba-vault-tab");
    var vaultGrid = document.getElementById("baba-vault-grid");

    var setVisible = function (el, visible) {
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

  function initBabaDrawerTab() {
    var tabDrawer = document.getElementById("baba-tab-drawer");
    if (!tabDrawer) return;
    tabDrawer.hidden = false;
    tabDrawer.classList.remove("hidden");
  }

  function loadBabaVault() {
    if (!babaVaultGrid) return;
    babaVault.getAll().then(function (items) {
      babaVaultGrid.innerHTML = "";
      if (!items || !items.length) {
        babaVaultGrid.innerHTML = '<p class="baba-empty">No custom stickers yet.<br>Upload one above!</p>';
        return;
      }
      items.forEach(function (item) {
        var el = document.createElement("div");
        el.className = "baba-item";
        el.title = item.name;
        el.dataset.id = item.id;
        el.innerHTML =
          '<div class="baba-preview"><img src="' + item.dataUrl + '" alt="' + item.name + '"></div>' +
          '<span class="baba-name">' + item.name + '</span>' +
          '<button class="baba-del-btn" title="Delete custom sticker">✕</button>';

        el.querySelector(".baba-del-btn").addEventListener("click", function (e) {
          e.stopPropagation();
          babaVault.delete(item.id).then(function () {
            loadBabaVault();
          });
        });

        el.addEventListener("click", function () {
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

        babaVaultGrid.appendChild(el);
      });
    });
  }

  function startDraw(posParam) {
    var pos = posParam || stagePointer();
    if (!pos) return;
    var isDrawing = true;
    drawing = true;
    var isEraser = tool === "eraser";

    if (!isEraser && appState.brushStyle === "rainbow") {
      var currentHue = (appState.lastHue || 0);
      var rainbowGroup = new Konva.Group({
        name: "rainbow-stroke",
        draggable: true,
        opacity: activeOpacity
      });
      layer.add(rainbowGroup);
      drawingRainbow = {
        group: rainbowGroup,
        lastPt: { x: pos.x, y: pos.y },
        currentHue: currentHue,
        count: 0
      };
      return;
    }

    var isGlow = !isEraser && appState.brushStyle === "glow";
    // The eraser owns an independent width and opacity. It previously borrowed
    // `activeBrushSize * 3` and the brush's `activeOpacity`, so the eraser shelf
    // controls the task spec adds below would have had nothing to act on.
    var bSize = isEraser ? activeEraserSize : (appState.brushSize || activeBrushSize);
    var lineOpacity = isEraser ? activeEraserOpacity : activeOpacity;
    var lineOpts = {
      points: [pos.x, pos.y],
      stroke: isEraser ? "#000000" : (appState.activeColor || activeColor),
      strokeWidth: bSize,
      lineCap: "round",
      lineJoin: "round",
      opacity: lineOpacity,
      globalCompositeOperation: isEraser ? "destination-out" : "source-over",
      draggable: true
    };

    if (isGlow) {
      lineOpts.shadowColor = appState.activeColor || activeColor;
      lineOpts.shadowBlur = Math.max(12, bSize * 2.2);
      lineOpts.shadowOpacity = 0.95;
      lineOpts.shadowOffset = { x: 0, y: 0 };
    }

    drawingLine = new Konva.Line(lineOpts);
    if (isGlow) drawingLine.brushStyle = "glow";
    layer.add(drawingLine);
  }

  function moveDraw() {
    if (!drawing) return;
    var pos = stagePointer();
    if (!pos) return;
    if (drawingRainbow) {
      var dx = pos.x - drawingRainbow.lastPt.x;
      var dy = pos.y - drawingRainbow.lastPt.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 4) {
        drawingRainbow.currentHue = (drawingRainbow.currentHue + 6) % 360;
        var seg = new Konva.Line({
          points: [drawingRainbow.lastPt.x, drawingRainbow.lastPt.y, pos.x, pos.y],
          stroke: 'hsl(' + drawingRainbow.currentHue + ', 100%, 50%)',
          strokeWidth: appState.brushSize || activeBrushSize,
          lineCap: 'round',
          lineJoin: 'round',
          listening: false
        });
        drawingRainbow.group.add(seg);
        drawingRainbow.lastPt = { x: pos.x, y: pos.y };
        drawingRainbow.count++;
        layer.batchDraw();
      }
      return;
    }
    if (!drawingLine) return;
    var pts = drawingLine.points();
    pts.push(pos.x, pos.y);
    drawingLine.points(pts);
    layer.batchDraw();
  }

  function endDraw() {
    if (!drawing) return;
    drawing = false;
    if (drawingRainbow) {
      var group = drawingRainbow.group;
      appState.lastHue = drawingRainbow.currentHue;
      if (drawingRainbow.count === 0) {
        var p = stagePointer();
        var seg = new Konva.Line({
          points: [drawingRainbow.lastPt.x, drawingRainbow.lastPt.y, p.x, p.y],
          stroke: 'hsl(' + drawingRainbow.currentHue + ', 100%, 50%)',
          strokeWidth: appState.brushSize || activeBrushSize,
          lineCap: 'round',
          lineJoin: 'round',
          listening: true
        });
        group.add(seg);
      } else {
        group.getChildren().forEach(function (c) {
          c.listening(true);
        });
      }
      group.draggable(true);
      addEntry("rainbow", "Rainbow Stroke", group, {
        brushStyle: "rainbow",
        brushSize: appState.brushSize || activeBrushSize
      });
      drawingRainbow = null;
      layer.batchDraw();
      scheduleAutosave();
      return;
    }
    if (!drawingLine) return;
    var pts = drawingLine.points();
    if (pts.length < 4) {
      var p = stagePointer();
      pts.push(p.x, p.y);
      drawingLine.points(pts);
    }
    drawingLine.draggable(true);
    var isEraser = tool === "eraser";
    var isGlow = !isEraser && (appState.brushStyle === "glow" || drawingLine.brushStyle === "glow");
    var extra = {};
    if (isGlow) extra.brushStyle = "glow";
    var entryName = isEraser ? "Eraser" : (isGlow ? "Neon Glow" : "Brush");
    addEntry("line", entryName, drawingLine, extra);
    drawingLine = null;
    layer.batchDraw();
    scheduleAutosave();
  }

  function cancelDraw() {
    if (!drawing) return;
    drawing = false;
    if (drawingLine) {
      drawingLine.destroy();
      drawingLine = null;
    }
    if (drawingRainbow) {
      drawingRainbow.group.destroy();
      drawingRainbow = null;
    }
    layer.batchDraw();
  }

  // ---------- color, opacity & eyedropper ----------

  function setActiveColor(color) {
    activeColor = color;
    appState.activeColor = color;
    if (toolColorPip) toolColorPip.style.backgroundColor = color;
    if (globalNativeColorPicker) globalNativeColorPicker.value = normalizeColor(color, "#d946ef");
    updateSwatchActive(color);
    var textEntry = selectedTextEntry();
    if (textEntry) {
      entryText(textEntry).fill(color);
      if (ttFill) ttFill.value = color;
    }
    var shapeEntry = selectedId && layerMap.get(selectedId);
    if (shapeEntry && shapeEntry.type === "shape") {
      shapeEntry.node.fill(color);
      if (shapeEntry.shapeType === "arrow" || shapeEntry.shapeType === "line") shapeEntry.node.stroke(color);
      if (stFill) stFill.value = color;
    }
    layer.batchDraw();
  }

  function updateSwatchActive(color) {
    document.querySelectorAll(".quick-palette .swatch").forEach(function (sw) {
      sw.classList.toggle("active", sw.dataset.color === color);
    });
  }

  function addRecentColor(color) {
    if (!color) return;
    var i = recentColors.indexOf(color);
    if (i > -1) recentColors.splice(i, 1);
    recentColors.unshift(color);
    if (recentColors.length > 8) recentColors.pop();
    renderRecentColors();
  }

  function renderRecentColors() {
    updateSwatchActive(activeColor);
  }

  function setActiveOpacity(frac) {
    activeOpacity = clamp(frac, 0, 1);
    if (opacityInput) opacityInput.value = String(Math.round(activeOpacity * 100));
    if (opacityLabel) opacityLabel.textContent = Math.round(activeOpacity * 100) + "%";
    var sel = selectedId && layerMap.get(selectedId);
    if (sel && (sel.type === "text" || sel.type === "shape" || sel.type === "line" || sel.type === "sticker" || sel.type === "image" || sel.type === "rainbow")) {
      sel.node.opacity(activeOpacity);
      layer.batchDraw();
    }
  }

  function syncOpacityFromSelection() {
    var entry = selectedId && layerMap.get(selectedId);
    if (!entry) return;
    var o = entry.node.opacity();
    if (typeof o !== "number") o = 1;
    setActiveOpacity(clamp(o, 0, 1));
  }

  function syncColorFromSelection() {
    var entry = selectedId && layerMap.get(selectedId);
    if (!entry) return;
    var color = null;
    if (entry.type === "text") color = entryText(entry).fill();
    else if (entry.type === "shape") color = entry.node.fill();
    if (color) setActiveColor(color);
  }

  function rgbToHex(r, g, b) {
    var to2 = function (n) {
      n = clamp(Math.round(n), 0, 255);
      return ("0" + n.toString(16)).slice(-2);
    };
    return "#" + to2(r) + to2(g) + to2(b);
  }

  function samplePixelAt(x, y) {
    try {
      var savedScale = stage.scale();
      var savedPos = stage.position();
      var savedW = stage.width();
      var savedH = stage.height();
      var prevTransVis = transformer ? transformer.visible() : false;
      try {
        if (transformer) transformer.visible(false);
        stage.scale({ x: 1, y: 1 });
        stage.position({ x: 0, y: 0 });
        stage.width(canvasW);
        stage.height(canvasH);
        var snapCanvas = layer.toCanvas({
          pixelRatio: 1,
          x: x,
          y: y,
          width: 1,
          height: 1,
        });
        var ctx = snapCanvas.getContext("2d", { willReadFrequently: true });
        var d = ctx.getImageData(0, 0, 1, 1).data;
        if (d[3] < 255) {
          var a = d[3] / 255;
          return rgbToHex(
            d[0] * a + 255 * (1 - a),
            d[1] * a + 255 * (1 - a),
            d[2] * a + 255 * (1 - a)
          );
        }
        return rgbToHex(d[0], d[1], d[2]);
      } finally {
        if (transformer) transformer.visible(prevTransVis);
        stage.scale(savedScale);
        stage.position(savedPos);
        stage.width(savedW);
        stage.height(savedH);
        layer.batchDraw();
      }
    } catch (e) {
      return null;
    }
  }

  function applyPickedColor(color) {
    if (!color) return;
    setActiveColor(color);
    addRecentColor(color);
  }

  function handleEyedropperClick() {
    var pos = stagePointer();
    var x = Math.round(pos.x);
    var y = Math.round(pos.y);
    if (x < 0 || y < 0 || x >= canvasW || y >= canvasH) return;
    layer.batchDraw();
    applyPickedColor(samplePixelAt(x, y));
  }

  function activateEyedropper() {
    setTool("eyedropper");
    if (window.EyeDropper) {
      try {
        var ed = new window.EyeDropper();
        ed.open().then(function (result) {
          if (result && result.sRGBHex) applyPickedColor(result.sRGBHex.toLowerCase());
        }).catch(function () {
          // native lens cancelled or rejected: stay in canvas-sampling mode
        });
      } catch (e) {
        // fall through: fallback canvas sampling stays active
      }
    }
  }

  function hexToRgb(hex) {
    var m = /^#([0-9a-fA-F]{6})$/.exec(hex);
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function setBackground(color) {
    backgroundFill = color || null;
    if (!backgroundFill) {
      if (backgroundNode) {
        backgroundNode.destroy();
        backgroundNode = null;
      }
      layer.batchDraw();
      return;
    }
    if (!backgroundNode) {
      backgroundNode = new Konva.Rect({
        x: 0,
        y: 0,
        width: canvasW,
        height: canvasH,
        fill: backgroundFill,
        listening: false,
      });
      layer.add(backgroundNode);
    } else {
      backgroundNode.fill(backgroundFill);
    }
    backgroundNode.zIndex(0);
    layer.batchDraw();
  }

  function layerNativeCanvas() {
    try {
      var c = layer.getCanvas();
      return c && c._canvas ? c._canvas : null;
    } catch (e) {
      return null;
    }
  }

  function captureCleanSceneImageData() {
    var savedScale = stage.scale();
    var savedPos = stage.position();
    var savedW = stage.width();
    var savedH = stage.height();
    var prevTransVis = transformer ? transformer.visible() : false;
    try {
      if (transformer) transformer.visible(false);
      stage.scale({ x: 1, y: 1 });
      stage.position({ x: 0, y: 0 });
      stage.width(canvasW);
      stage.height(canvasH);
      var snapCanvas = layer.toCanvas({
        pixelRatio: 1,
        x: 0,
        y: 0,
        width: canvasW,
        height: canvasH,
      });
      var ctx = snapCanvas.getContext("2d", { willReadFrequently: true });
      return ctx.getImageData(0, 0, canvasW, canvasH);
    } finally {
      if (transformer) transformer.visible(prevTransVis);
      stage.scale(savedScale);
      stage.position(savedPos);
      stage.width(savedW);
      stage.height(savedH);
      layer.batchDraw();
    }
  }

  var BUCKET_TOLERANCE = 32;

  function colorMatches(r1, g1, b1, a1, r2, g2, b2, a2, tol) {
    if (tol === undefined) tol = BUCKET_TOLERANCE;
    var t1 = a1 <= tol;
    var t2 = a2 <= tol;
    if (t1 && t2) return true;
    if (t1 !== t2) return false;
    return Math.abs(r1 - r2) <= tol &&
           Math.abs(g1 - g2) <= tol &&
           Math.abs(b1 - b2) <= tol &&
           Math.abs(a1 - a2) <= tol;
  }

  function floodFillImage(src, sx, sy, tolerance) {
    var w = src.width;
    var h = src.height;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;

    var tol = (tolerance !== undefined) ? tolerance : BUCKET_TOLERANCE;
    var data = src.data;
    var o0 = (sy * w + sx) * 4;
    var tr = data[o0], tg = data[o0 + 1], tb = data[o0 + 2], ta = data[o0 + 3];

    var fillRgb = hexToRgb(activeColor);
    if (!fillRgb) return null;
    var fr = fillRgb[0], fg = fillRgb[1], fb = fillRgb[2];

    if (colorMatches(tr, tg, tb, ta, fr, fg, fb, 255, tol)) {
      return null;
    }

    var total = w * h;
    var visited = new Uint8Array(total);
    var stackX = [sx];
    var stackY = [sy];
    var fillCount = 0;
    var minX = sx, maxX = sx, minY = sy, maxY = sy;

    function match(offset) {
      return colorMatches(
        data[offset],
        data[offset + 1],
        data[offset + 2],
        data[offset + 3],
        tr, tg, tb, ta,
        tol
      );
    }

    var stackX = [sx];
    var stackY = [sy];

    while (stackX.length > 0) {
      var x = stackX.pop();
      var y = stackY.pop();
      var idx = y * w + x;

      if (visited[idx]) continue;
      var off = idx * 4;
      if (!match(off)) continue;

      var lx = x;
      while (lx > 0) {
        var nIdx = y * w + (lx - 1);
        if (visited[nIdx] || !match(nIdx * 4)) break;
        lx--;
      }

      var rx = x;
      while (rx < w - 1) {
        var nIdx = y * w + (rx + 1);
        if (visited[nIdx] || !match(nIdx * 4)) break;
        rx++;
      }

      if (lx < minX) minX = lx;
      if (rx > maxX) maxX = rx;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      for (var i = lx; i <= rx; i++) {
        var pIdx = y * w + i;
        visited[pIdx] = 1;
        fillCount++;
      }

      if (y > 0) {
        var inSpanAbove = false;
        var rowAbove = (y - 1) * w;
        for (var i = lx; i <= rx; i++) {
          var aIdx = rowAbove + i;
          if (!visited[aIdx] && match(aIdx * 4)) {
            if (!inSpanAbove) {
              stackX.push(i);
              stackY.push(y - 1);
              inSpanAbove = true;
            }
          } else {
            inSpanAbove = false;
          }
        }
      }

      if (y < h - 1) {
        var inSpanBelow = false;
        var rowBelow = (y + 1) * w;
        for (var i = lx; i <= rx; i++) {
          var bIdx = rowBelow + i;
          if (!visited[bIdx] && match(bIdx * 4)) {
            if (!inSpanBelow) {
              stackX.push(i);
              stackY.push(y + 1);
              inSpanBelow = true;
            }
          } else {
            inSpanBelow = false;
          }
        }
      }
    }

    if (fillCount === 0) return null;

    // Morphological dilation (1-pixel bleed) to prevent halos under anti-aliased stroke edges
    var outData = new Uint8ClampedArray(data.length);
    var bMinX = Math.max(0, minX - 1);
    var bMaxX = Math.min(w - 1, maxX + 1);
    var bMinY = Math.max(0, minY - 1);
    var bMaxY = Math.min(h - 1, maxY + 1);

    for (var py = bMinY; py <= bMaxY; py++) {
      var row = py * w;
      var rowUp = py > 0 ? (py - 1) * w : -1;
      var rowDown = py < h - 1 ? (py + 1) * w : -1;

      for (var px = bMinX; px <= bMaxX; px++) {
        var pIdx = row + px;
        var fillThis = visited[pIdx] === 1;

        if (!fillThis) {
          if ((px > 0 && visited[pIdx - 1] === 1) ||
              (px < w - 1 && visited[pIdx + 1] === 1) ||
              (rowUp !== -1 && visited[rowUp + px] === 1) ||
              (rowDown !== -1 && visited[rowDown + px] === 1)) {
            fillThis = true;
          }
        }

        if (fillThis) {
          var off = pIdx * 4;
          outData[off] = fr;
          outData[off + 1] = fg;
          outData[off + 2] = fb;
          outData[off + 3] = 255;
        }
      }
    }

    return { imageData: new ImageData(outData, w, h), width: w, height: h };
  }

  function addBucketFillLayer(filled) {
    var out = document.createElement("canvas");
    out.width = filled.width;
    out.height = filled.height;
    out.getContext("2d").putImageData(filled.imageData, 0, 0);
    var src = out.toDataURL("image/png");
    var node = new Konva.Image({
      image: out,
      x: 0,
      y: 0,
      width: filled.width,
      height: filled.height,
      draggable: false,
      listening: false,
    });
    layer.add(node);
    var entry = {
      id: uid(),
      type: "image",
      name: "Bucket Fill",
      visible: true,
      locked: false,
      node: node,
      bucket: true,
      bucketSrc: src,
      mime: "image/png",
      naturalW: filled.width,
      naturalH: filled.height,
    };
    layerMap.set(entry.id, entry);

    // Place fill layer beneath active stroke lines so line art remains crisp and unclipped
    var insertIdx = 0;
    while (insertIdx < layers.length && (layers[insertIdx].type === "line" || layers[insertIdx].type === "rainbow")) {
      insertIdx++;
    }
    layers.splice(insertIdx, 0, entry);

    renderLayers();
    reapplyZOrder();
    layer.batchDraw();
  }

  function rasterBucketFill(x, y) {
    var src;
    try {
      src = captureCleanSceneImageData();
      if (!src) throw new Error("no canvas");
    } catch (err) {
      console.error("Bucket fill raster capture failed:", err);
      return;
    }
    var filled = floodFillImage(src, x, y);
    if (!filled) return;
    addBucketFillLayer(filled);
    pushHistory();
  }

  function handleBucketClick() {
    var rawPos = stage.getPointerPosition();
    var pos = stagePointer();
    var x = Math.round(pos.x);
    var y = Math.round(pos.y);
    if (x < 0 || y < 0 || x >= canvasW || y >= canvasH) return;

    var shape = rawPos ? stage.getIntersection(rawPos) : null;
    var id = shape && shape !== transformer ? nodeIdFor(shape) : null;
    var entry = id && layerMap.get(id);

    if (entry && !entry.locked && (entry.type === "shape" || entry.type === "text" || entry.type === "line")) {
      if (entry.type === "line") {
        entry.node.stroke(activeColor);
        if (entry.brushStyle === "glow") {
          entry.node.shadowColor(activeColor);
        }
      } else if (entry.type === "text") {
        entryText(entry).fill(activeColor);
      } else {
        entry.node.fill(activeColor);
        if (entry.shapeType === "arrow" || entry.shapeType === "line") entry.node.stroke(activeColor);
      }
      layer.batchDraw();
      selectNode(entry.id);
      pushHistory();
      return;
    }

    rasterBucketFill(x, y);
  }

  function onStageClick() {
    if (didPan || (Date.now() - panelDismissedAt < 350)) return;
    if (tool === "bucket") {
      handleBucketClick();
      return;
    }
    if (tool === "eyedropper") {
      handleEyedropperClick();
      return;
    }
    if (tool !== "select") return;
    var rawPos = stage.getPointerPosition();
    var shape = rawPos ? stage.getIntersection(rawPos) : null;

    // A click that landed on the transformer's back plate, an anchor or the
    // rotater is the tail of a transform interaction, not a deselect intent.
    // nodeIdFor() returns null for those shapes, so without this guard every
    // tap on a handle collapsed the selection (and with it the chips pill).
    if (isTransformerChrome(shape)) return;

    if (shape && shape !== transformer) {
      var id = nodeIdFor(shape);
      if (id) selectNode(id);
    } else {
      deselect();
    }
  }

  function onStageDblClick() {
    var rawPos = stage.getPointerPosition();
    var shape = rawPos ? stage.getIntersection(rawPos) : null;

    // Now that the back plate owns the whole selection box, a double-click
    // anywhere inside it reports transformer chrome rather than the node
    // beneath. Falling through would spawn a stray text box over the artwork.
    if (isTransformerChrome(shape)) return;

    if (shape) {
      var id = nodeIdFor(shape);
      var entry = id && layerMap.get(id);
      if (entry && !entry.locked && entry.type === "text") {
        selectNode(id);
        startTextEdit(entry);
        return;
      }
    }
    if (!shape || shape === backgroundNode) {
      fitStage();
      centerStage();
      return;
    }
    if (tool === "select") {
      var pos = stagePointer();
      makeEditableText("New text", pos.x, pos.y);
    }
  }

  function clearCanvas() {
    pushHistory();
    purgeAllNodes();
    setBackground(null);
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
    scheduleAutosave();
  }

  function applyHistoryState(serialized) {
    var prevSelected = selectedId;
    recording = false;
    purgeAllNodes();
    try {
      restoreManifest(JSON.parse(serialized));
      if (prevSelected && layerMap.has(prevSelected)) {
        selectNode(prevSelected);
      }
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
    hideZOrderChips();
    hideTextToolbar();
    hideShapeToolbar();
    hideEffectsToolbar();
    hideVideoToolbar();
    hideMediaMaskToolbar();
    layers.forEach(function (entry) { entry.node.destroy(); });
    layerMap.clear();
    layers = [];
    gifs.clear();
    videos.forEach(function (v) {
      if (v.video) {
        v.video.pause();
        v.video.removeAttribute("src");
        v.video.load();
      }
    });
    videos.clear();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    layer.batchDraw();
    updateContextualShelf();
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

  function syncFontFamilySelect(family) {
    if (!textFontFamily) return;
    if (!family) {
      textFontFamily.value = "Inter, sans-serif";
      return;
    }
    // Direct match against option value
    for (var i = 0; i < textFontFamily.options.length; i++) {
      if (textFontFamily.options[i].value === family) {
        textFontFamily.value = family;
        return;
      }
    }
    // Normalized comparison (strip quotes and spaces)
    var famLower = family.toLowerCase().replace(/['"\s]/g, "");
    for (var j = 0; j < textFontFamily.options.length; j++) {
      var optLower = textFontFamily.options[j].value.toLowerCase().replace(/['"\s]/g, "");
      if (optLower === famLower) {
        textFontFamily.value = textFontFamily.options[j].value;
        return;
      }
    }
    // Heuristic partial matching
    if (famLower.indexOf("anton") !== -1) {
      textFontFamily.value = "'Anton', sans-serif";
    } else if (famLower.indexOf("comic") !== -1) {
      textFontFamily.value = "'Comic Neue', cursive";
    } else if (famLower.indexOf("caveat") !== -1 || famLower.indexOf("script") !== -1) {
      textFontFamily.value = "'Caveat', cursive";
    } else if (famLower.indexOf("pressstart") !== -1 || famLower.indexOf("mono") !== -1 || famLower.indexOf("arcade") !== -1) {
      textFontFamily.value = "'Press Start 2P', monospace";
    } else if (famLower.indexOf("playfair") !== -1 || famLower.indexOf("serif") !== -1) {
      textFontFamily.value = "'Playfair Display', serif";
    } else {
      textFontFamily.value = "Inter, sans-serif";
    }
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
    var currentFont = text.fontFamily() || FONTS.sans;
    appState.activeFontFamily = currentFont;
    syncFontFamilySelect(currentFont);
    if (ttFont && ttFont !== textFontFamily) {
      ttFont.value = fontKeyFor(currentFont);
    }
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

  function hideShapeToolbar() {
    if (shapeToolbar) shapeToolbar.hidden = true;
  }

  function showShapeToolbar(entry) {
    if (!shapeToolbar) return;
    if (!entry || entry.type !== "shape") {
      hideShapeToolbar();
      return;
    }
    var node = entry.node;
    stFill.value = normalizeColor(node.fill(), SHAPE_STYLES.fill);
    stStroke.value = normalizeColor(node.stroke(), SHAPE_STYLES.stroke);
    stStrokeWidth.value = node.strokeWidth() || 0;
    shapeToolbar.hidden = false;
  }

  function applyShapeStyle(changes) {
    var entry = selectedId && layerMap.get(selectedId);
    if (!entry || entry.type !== "shape") return;
    var node = entry.node;
    if ("fill" in changes) node.fill(changes.fill);
    if (entry.shapeType === "arrow" || entry.shapeType === "line") {
      if ("fill" in changes) node.stroke(changes.fill);
      if ("strokeWidth" in changes && changes.strokeWidth > 0) node.strokeWidth(changes.strokeWidth);
    } else {
      if ("stroke" in changes) node.stroke(changes.stroke);
      if ("strokeWidth" in changes) node.strokeWidth(changes.strokeWidth);
    }
    layer.batchDraw();
  }

  // ---------- image effects & blend toolbar ----------

  function selectedImageEntry() {
    if (!selectedId) return null;
    var e = layerMap.get(selectedId);
    if (!e || e.type !== "image") return null;
    return e;
  }

  function hideEffectsToolbar() {
    if (effectsToolbar) effectsToolbar.hidden = true;
  }

  function showEffectsToolbar(entry) {
    if (!effectsToolbar) return;
    if (!entry || entry.type !== "image") {
      hideEffectsToolbar();
      return;
    }
    var node = entry.node;
    efBrightness.value = Math.round((node.brightness() || 0) * 100);
    efBrightnessLabel.textContent = efBrightness.value;
    efContrast.value = Math.round(node.contrast() || 0);
    efContrastLabel.textContent = efContrast.value;
    efBlur.value = Math.round(node.blurRadius() || 0);
    efBlurLabel.textContent = efBlur.value;
    efGrayscale.checked = hasFilter(node, Konva.Filters.Grayscale);
    efBlend.value = node.globalCompositeOperation() || "source-over";
    effectsToolbar.hidden = false;
  }

  function hasFilter(node, filter) {
    var flt = node.filters() || [];
    return flt.indexOf(filter) !== -1;
  }

  function imageFiltersFromControls() {
    var flt = [];
    var b = parseInt(efBrightness.value, 10) / 100;
    var c = parseInt(efContrast.value, 10);
    var blur = parseInt(efBlur.value, 10);
    if (b !== 0) flt.push(Konva.Filters.Brighten);
    if (c !== 0) flt.push(Konva.Filters.Contrast);
    if (blur > 0) flt.push(Konva.Filters.Blur);
    if (efGrayscale.checked) flt.push(Konva.Filters.Grayscale);
    return flt;
  }

  function applyImageEffects() {
    var entry = selectedImageEntry();
    if (!entry) return;
    var node = entry.node;
    var filters = imageFiltersFromControls();
    var brightness = clamp(parseInt(efBrightness.value, 10) || 0, -100, 100) / 100;
    var contrast = clamp(parseInt(efContrast.value, 10) || 0, -100, 100);
    var blur = clamp(parseInt(efBlur.value, 10) || 0, 0, 30);
    node.filters(filters);
    node.brightness(brightness);
    node.contrast(contrast);
    node.blurRadius(blur);
    if (efBlend.value) node.globalCompositeOperation(efBlend.value);
    if (filters.length) {
      node.cache();
    } else {
      node.clearCache();
    }
    layer.batchDraw();
  }

  function applyImageEffectAttrs(node, a) {
    var flt = [];
    if (a.brightness !== undefined && a.brightness !== 0) flt.push(Konva.Filters.Brighten);
    if (a.contrast) flt.push(Konva.Filters.Contrast);
    if (a.blurRadius) flt.push(Konva.Filters.Blur);
    if (a.grayscale) flt.push(Konva.Filters.Grayscale);
    node.filters(flt);
    if (a.brightness !== undefined) node.brightness(a.brightness);
    if (a.contrast !== undefined) node.contrast(a.contrast);
    if (a.blurRadius !== undefined) node.blurRadius(a.blurRadius);
    if (a.globalCompositeOperation) node.globalCompositeOperation(a.globalCompositeOperation);
    if (flt.length) node.cache();
  }

  // ---------- video toolbar ----------

  function selectedVideoEntry() {
    if (!selectedId) return null;
    var e = layerMap.get(selectedId);
    if (!e || e.type !== "video") return null;
    return e;
  }

  function hideVideoToolbar() {
    if (videoToolbar) videoToolbar.hidden = true;
  }

  function showVideoToolbar(entry) {
    if (!videoToolbar) return;
    if (!entry || entry.type !== "video" || !entry.video) {
      hideVideoToolbar();
      return;
    }
    vtPlay.textContent = entry.video.paused || entry.video.ended ? "Play" : "Pause";
    vtMute.textContent = entry.video.muted ? "Unmute" : "Mute";
    videoToolbar.hidden = false;
  }

  // ---------- shape clipping masks for media layers ----------

  function applyLayerClipMask(entry, maskType) {
    if (!entry || !entry.node) return;
    entry.clipMask = maskType || "none";
    var node = entry.node;

    if (entry.clipMask === "none") {
      node.clipFunc(null);
    } else if (entry.clipMask === "circle") {
      node.clipFunc(function (ctx) {
        var w = node.width();
        var h = node.height();
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2, false);
        ctx.closePath();
      });
    } else if (entry.clipMask === "squircle") {
      node.clipFunc(function (ctx) {
        var w = node.width();
        var h = node.height();
        var r = Math.min(w, h) * 0.22; // Smooth squircle curve
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(0, 0, w, h, r);
        } else if (ctx._context && typeof ctx._context.roundRect === "function") {
          ctx._context.roundRect(0, 0, w, h, r);
        } else {
          ctx.moveTo(r, 0);
          ctx.lineTo(w - r, 0);
          ctx.arcTo(w, 0, w, r, r);
          ctx.lineTo(w, h - r);
          ctx.arcTo(w, h, w - r, h, r);
          ctx.lineTo(r, h);
          ctx.arcTo(0, h, 0, h - r, r);
          ctx.lineTo(0, r);
          ctx.arcTo(0, 0, r, 0, r);
        }
        ctx.closePath();
      });
    } else if (entry.clipMask === "star") {
      node.clipFunc(function (ctx) {
        var w = node.width();
        var h = node.height();
        var cx = w / 2;
        var cy = h / 2;
        var outerR = Math.min(w, h) / 2;
        var innerR = outerR * 0.5;
        var points = 5;
        ctx.beginPath();
        for (var i = 0; i < points * 2; i++) {
          var r = (i % 2 === 0) ? outerR : innerR;
          var angle = (i * Math.PI) / points - Math.PI / 2;
          var x = cx + r * Math.cos(angle);
          var y = cy + r * Math.sin(angle);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      });
    }
    if (layer) layer.batchDraw();
  }

  function hideMediaMaskToolbar() {
    if (mediaMaskToolbar) mediaMaskToolbar.hidden = true;
  }

  function showMediaMaskToolbar(entry) {
    if (!mediaMaskToolbar) return;
    if (!entry || (entry.type !== "image" && entry.type !== "gif" && entry.type !== "sticker" && entry.type !== "video")) {
      hideMediaMaskToolbar();
      return;
    }
    var currentMask = entry.clipMask || "none";
    mediaMaskToolbar.querySelectorAll(".mask-opt-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.mask === currentMask);
    });
    mediaMaskToolbar.hidden = false;
  }

  // ---------- NIP-94 (Nostr media) export ----------

  function mediaEntryForNip94() {
    var selected = selectedId && layerMap.get(selectedId);
    if (selected && (selected.type === "image" || selected.type === "gif" || selected.type === "video")) {
      return selected;
    }
    for (var i = 0; i < layers.length; i++) {
      var t = layers[i].type;
      if (t === "image" || t === "gif" || t === "video") return layers[i];
    }
    return null;
  }

  function openNip94Modal() {
    if (exportModal) exportModal.hidden = true;
    if (!nip94Modal || !window.BlossomUploader) return;
    var entry = mediaEntryForNip94();
    if (!entry) {
      showExportBadge("Select an image, GIF, or video layer first", true);
      setTimeout(hideExportBadge, 4000);
      return;
    }
    if (!entry.blossom || !entry.blossom.sha256) {
      showExportBadge("Media isn't Blossom-backed yet — re-upload or wait for the upload to finish", true);
      setTimeout(hideExportBadge, 4000);
      return;
    }
    var width = entry.naturalW;
    var height = entry.naturalH;
    if (!width || !height) {
      var rect = entry.node.getClientRect();
      width = width || Math.round(rect.width);
      height = height || Math.round(rect.height);
    }
    var event = BlossomUploader.buildNip94({
      url: entry.blossom.url,
      sha256: entry.blossom.sha256,
      mime: entry.mime || entry.blossom.mime || "application/octet-stream",
      width: width,
      height: height,
      alt: entry.name || "iyou_draw media",
      size: entry.blossom.size,
    });
    nip94Json.value = JSON.stringify(event, null, 2);
    nip94Modal.hidden = false;
  }

  function closeNip94Modal() {
    if (nip94Modal) nip94Modal.hidden = true;
  }

  function copyNip94Json() {
    if (!nip94Json.value) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(nip94Json.value).then(function () {
        showExportBadge("✓ Copied event JSON");
        setTimeout(hideExportBadge, 2000);
      }).catch(function () {});
    } else {
      nip94Json.select();
      document.execCommand("copy");
    }
  }

  function applyTextStyle(changes) {
    var entry = selectedTextEntry();
    if (!entry) return;
    var text = entryText(entry);
    TEXT_ATTRS.forEach(function (k) {
      if (k in changes && text[k]) text[k](changes[k]);
    });
    if ("fontFamily" in changes) {
      appState.activeFontFamily = changes.fontFamily;
      syncFontFamilySelect(changes.fontFamily);
    }
    if (entry.node.pillRect) {
      var bg = entry.background || { fill: "#4f8cff" };
      if ("bgFill" in changes) bg.fill = changes.bgFill;
      ["shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY"].forEach(function (k) {
        if (k in changes && entry.node.pillRect[k]) entry.node.pillRect[k](changes[k]);
      });
      entry.node.pillRect.fill(bg.fill);
      layoutPill(entry.node);
    }
    stage.batchDraw();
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

  function serializeEntry(entry) {
    if (!entry) return null;
    var node = entry.node;
    var a = {
      id: entry.id,
      type: entry.type,
      name: entry.name,
      visible: entry.visible,
      locked: entry.locked,
      lockAspectRatio: Boolean(entry.lockAspectRatio),
      clipMask: entry.clipMask || "none",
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
        base.forEach(function (k) {
          if (text[k] && text[k]() !== undefined) a[k] = text[k]();
        });
        a.background = null;
      }
    } else if (entry.type === "shape") {
      var shapeBase = base.concat([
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
      var segments = [];
      if (node && node.getChildren) {
        node.getChildren().forEach(function (child) {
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
      var img = node.image();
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
      a.grayscale = hasFilter(node, Konva.Filters.Grayscale);
      a.globalCompositeOperation = node.globalCompositeOperation() || "source-over";
    } else if (entry.type === "gif") {
      Object.assign(a, baseAttrs(node, base));
      var rt = gifs.get(entry.id);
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
        a.frames = rt && rt.frames ? rt.frames.map(function (f) { return f.dataUrl || ""; }) : [];
        a.delays = rt && rt.frames ? rt.frames.map(function (f) { return f.delay; }) : [];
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
      var img = node.image();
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
        var rt = gifs.get(entry.id);
        // A content-addressed CDN sticker is re-fetched from its canonical URL
        // on load, so inlining every frame would only bloat manifest_data.
        // Local/vault stickers have no canonical address and must inline.
        if (entry.sha256 && entry.stickerSrc && /^https?:/i.test(entry.stickerSrc)) {
          a.frames = [];
          a.delays = [];
        } else {
          a.frames = rt && rt.frames ? rt.frames.map(function (f) { return f.dataUrl || ""; }) : [];
          a.delays = rt && rt.frames ? rt.frames.map(function (f) { return f.delay; }) : [];
        }
        a.gifW = rt && rt.canvas ? rt.canvas.width : a.width;
        a.gifH = rt && rt.canvas ? rt.canvas.height : a.height;
      }
    }
    a.clipMask = entry.clipMask || "none";
    return a;
  }

  function buildManifest() {
    var manifestLayers = layers.map(serializeEntry);

    var canvasMeta = { width: canvasW, height: canvasH, aspectRatio: aspectRatio };
    if (backgroundFill) canvasMeta.backgroundColor = backgroundFill;

    return {
      version: 1,
      canvas: canvasMeta,
      layers: manifestLayers,
    };
  }

  function csrfToken() {
    var m = document.cookie.match(/csrftoken=([^;]+)/);
    if (m) return m[1];
    var meta = document.querySelector('meta[name="csrf-token"]');
    if (meta) return meta.getAttribute('content') || "";
    var input = document.querySelector('input[name="csrfmiddlewaretoken"]');
    if (input) return input.value || "";
    return "";
  }

  function generateThumbnailDataUrl(maxDim) {
    maxDim = maxDim || 640;
    var savedScale = stage.scale();
    var savedPos = stage.position();
    var savedW = stage.width();
    var savedH = stage.height();
    var prevTransVis = transformer ? transformer.visible() : false;
    try {
      if (transformer) transformer.visible(false);
      stage.scale({ x: 1, y: 1 });
      stage.position({ x: 0, y: 0 });
      stage.width(canvasW);
      stage.height(canvasH);

      var ratio = 1;
      var larger = Math.max(canvasW, canvasH);
      if (larger > maxDim) {
        ratio = maxDim / larger;
      }

      var snapCanvas = layer.toCanvas({
        pixelRatio: ratio,
        x: 0,
        y: 0,
        width: canvasW,
        height: canvasH,
      });
      return snapCanvas.toDataURL("image/png");
    } catch (e) {
      console.warn("Failed to generate thumbnail:", e);
      return "";
    } finally {
      if (transformer) transformer.visible(prevTransVis);
      stage.scale(savedScale);
      stage.position(savedPos);
      stage.width(savedW);
      stage.height(savedH);
      layer.batchDraw();
    }
  }

  function saveProject() {
    projectTitle = titleInput.value.trim() || "Untitled Collage";
    return pendingBlossomReady(8000).then(function () {
      var manifest = buildManifest();
      var thumb = generateThumbnailDataUrl(640);
      var payload = {
        id: projectId,
        title: projectTitle,
        width: canvasW,
        height: canvasH,
        aspect_ratio: aspectRatio,
        manifest_data: manifest,
        thumbnail: thumb,
      };

      saveStatus.textContent = "saving…";
      return fetch("/canvas/api/projects/save/", {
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
          projectId = data.project_id;
          saveStatus.textContent = "✓ saved";
          setTimeout(function () { saveStatus.textContent = ""; }, 2000);
          var targetPath = "/canvas/studio/" + data.project_id + "/";
          if (window.location.pathname !== targetPath) {
            window.history.replaceState({ projectId: data.project_id }, "", targetPath);
          }
          return data;
        })
        .catch(function (err) {
          saveStatus.textContent = "✕ error";
          setTimeout(function () { saveStatus.textContent = ""; }, 2000);
          throw err;
        });
    });
  }

  var autosaveTimer = null;

  function scheduleAutosave(delay) {
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(writeAutosaveDraft, delay || 800);
  }

  function writeAutosaveDraft() {
    if (autosaveTimer) { clearTimeout(autosaveTimer); autosaveTimer = null; }
    try {
      var draft = {
        savedAt: Date.now(),
        id: projectId,
        title: titleInput.value.trim() || "Untitled Collage",
        manifest: buildManifest()
      };
      window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(draft));
    } catch (e) {}
  }

  function readAutosaveDraft() {
    if (typeof window.localStorage === "undefined") return null;
    var raw = null;
    try { raw = window.localStorage.getItem(AUTOSAVE_KEY); } catch (e) { return null; }
    if (!raw) return null;
    try {
      var data = JSON.parse(raw);
      if (data && data.manifest && data.manifest.canvas) return data;
    } catch (e) {}
    return null;
  }

  function restoreAutosaveDraft() {
    var draft = readAutosaveDraft();
    if (!draft) return;
    projectId = draft.id || null;
    projectTitle = draft.title || "Untitled Collage";
    titleInput.value = projectTitle;
    restoreManifest(draft.manifest);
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

  function triggerNativeDownload(blob, filename) {
    downloadBlob(blob, filename);
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(",");
    var mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/png";
    var bstr = atob(parts[1]);
    var n = bstr.length;
    var u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }

  function dispatchExportFile(blob, fileName, mimeType) {
    mimeType = mimeType || blob.type || "application/octet-stream";
    try {
      if (typeof navigator !== "undefined" && typeof File !== "undefined" && navigator.canShare && window.innerWidth <= 768) {
        var file = new File([blob], fileName, { type: mimeType });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({
            files: [file],
            title: fileName,
          }).catch(function (err) {
            if (err && err.name !== "AbortError") {
              triggerNativeDownload(blob, fileName);
            }
          });
          return;
        }
      }
    } catch (err) {
      // In case File constructor or canShare throws
    }
    triggerNativeDownload(blob, fileName);
  }

  function exportJson() {
    var manifest = buildManifest();
    var blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
    downloadBlob(blob, (titleInput.value.trim() || "collage") + ".json");
  }

  function exportPng() {
    var savedScale = stage.scale();
    var savedPos = stage.position();
    var savedW = stage.width();
    var savedH = stage.height();
    var prevTransVis = transformer ? transformer.visible() : false;
    try {
      if (transformer) transformer.visible(false);
      stage.scale({ x: 1, y: 1 });
      stage.position({ x: 0, y: 0 });
      stage.width(canvasW);
      stage.height(canvasH);
      var snapCanvas = layer.toCanvas({
        pixelRatio: 1,
        x: 0,
        y: 0,
        width: canvasW,
        height: canvasH,
      });
      var dataUrl = snapCanvas.toDataURL("image/png");
      var fileName = (titleInput.value.trim() || "collage") + ".png";
      var blob = dataUrlToBlob(dataUrl);
      dispatchExportFile(blob, fileName, "image/png");
    } finally {
      if (transformer) transformer.visible(prevTransVis);
      stage.scale(savedScale);
      stage.position(savedPos);
      stage.width(savedW);
      stage.height(savedH);
      layer.batchDraw();
    }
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

  function showExportProgress(percent, duration) {
    if (exportProgress) exportProgress.hidden = false;
    if (exportProgressFill) {
      exportProgressFill.style.width = clamp(percent, 0, 100) + "%";
    }
    if (exportDurationSelect && duration) exportDurationSelect.disabled = true;
  }

  function hideExportProgress() {
    if (exportProgress) exportProgress.hidden = true;
    if (exportProgressFill) exportProgressFill.style.width = "0%";
    if (exportDurationSelect) exportDurationSelect.disabled = false;
  }

  // Reflects the resolved default so the user knows what "Auto" will produce.
  function updateExportDurationHint() {
    if (!exportDurationHint || !exportDurationSelect) return;
    if (exportDurationSelect.value !== "auto") {
      exportDurationHint.textContent = "";
      return;
    }
    var v = findActiveVideoElement();
    if (v && isFinite(v.duration) && v.duration > 0) {
      exportDurationHint.textContent =
        "Auto matches the longest video on the canvas (" + formatDuration(v.duration * 1000) + ").";
    } else {
      exportDurationHint.textContent = "No video on the canvas — Auto records a 4s loop.";
    }
  }

  // Resolves the requested duration selector into milliseconds.
  //   'auto'  -> the canvas video's real length (capped), else the 4s loop
  //   'full'  -> the canvas video's real length, longer cap
  //   number  -> that many milliseconds
  function resolveExportDuration(target) {
    var MAX_AUTO = 60000;
    var MAX_FULL = 180000;
    if (target === "full") {
      var fullVideo = findActiveVideoElement();
      if (fullVideo && isFinite(fullVideo.duration) && fullVideo.duration > 0) {
        return Math.min(Math.round(fullVideo.duration * 1000), MAX_FULL);
      }
      return RECORD_DURATION;
    }
    if (!target || target === "auto") {
      var activeVideo = findActiveVideoElement();
      if (activeVideo && activeVideo.duration && isFinite(activeVideo.duration)) {
        return Math.min(Math.round(activeVideo.duration * 1000), MAX_AUTO);
      }
      return RECORD_DURATION;
    }
    var parsed = parseInt(target, 10);
    if (!parsed || !isFinite(parsed) || parsed <= 0) return RECORD_DURATION;
    return clamp(parsed, 500, 300000);
  }

  function formatDuration(ms) {
    var total = Math.round(ms / 1000);
    if (total < 60) return total + "s";
    var m = Math.floor(total / 60);
    var s = total % 60;
    return s ? m + "m " + s + "s" : m + "m";
  }

  function exportAnimatedLoop(targetDuration) {
    if (videoRecording) return;

    if (typeof MediaRecorder === "undefined" || !window.MediaRecorder) {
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

    var duration = resolveExportDuration(targetDuration);

    var recCanvas = document.createElement("canvas");
    recCanvas.width = canvasW;
    recCanvas.height = canvasH;
    var recCtx = recCanvas.getContext("2d");
    if (!recCtx || typeof recCanvas.captureStream !== "function") {
      showExportBadge("Animated export isn't supported by this browser", true);
      setTimeout(hideExportBadge, 4000);
      return;
    }

    var stream = recCanvas.captureStream(30);

    var recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 10000000,
    });
    var chunks = [];
    var startedAt = performance.now();
    var timer = null;
    var pumpId = null;
    var prevSelected = selectedId;

    var savedScale = stage.scale();
    var savedPos = stage.position();
    var savedW = stage.width();
    var savedH = stage.height();
    var prevTransVis = transformer ? transformer.visible() : false;

    videoRecording = true;
    if (transformer) {
      transformer.detach();
      transformer.visible(false);
    }

    // Set stage to true 1:1 scale and native logical dimensions
    stage.scale({ x: 1, y: 1 });
    stage.position({ x: 0, y: 0 });
    stage.width(canvasW);
    stage.height(canvasH);
    stage.batchDraw();

    function cleanup() {
      clearInterval(timer);
      if (pumpId) cancelAnimationFrame(pumpId);
      videoRecording = false;
      if (transformer) {
        transformer.visible(prevTransVis);
      }
      stage.scale(savedScale);
      stage.position(savedPos);
      stage.width(savedW);
      stage.height(savedH);
      restoreTransformerAfterRecording(prevSelected);
      stage.batchDraw();
    }

    recorder.ondataavailable = function (e) {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    recorder.onerror = function () {
      cleanup();
      hideExportProgress();
      showExportBadge("Recording failed", true);
      setTimeout(hideExportBadge, 4000);
    };
    recorder.onstop = function () {
      cleanup();
      hideExportProgress();
      var type = mime || "video/webm";
      var blob = new Blob(chunks, { type: type });
      if (blob.size > 0) {
        var videoFileName = "iyou_draw_export_" + exportTimestamp() + ".webm";
        dispatchExportFile(blob, videoFileName, type);
        showExportBadge("✓ Exported " + formatDuration(duration));
        setTimeout(hideExportBadge, 3000);
      } else {
        showExportBadge("Recording produced no frames", true);
        setTimeout(hideExportBadge, 4000);
      }
    };

    function pump() {
      stage.draw();
      recCtx.clearRect(0, 0, canvasW, canvasH);
      var layerCanvas = stage.getLayers()[0].getCanvas()._canvas;
      recCtx.drawImage(layerCanvas, 0, 0, canvasW, canvasH);
      pumpId = requestAnimationFrame(pump);
    }

    showExportProgress(0, duration);
    showExportBadge("Recording " + formatDuration(0) + " / " + formatDuration(duration) + " (0%)");

    try {
      recorder.start();
      pumpId = requestAnimationFrame(pump);
      // Drive both the progress readout and the stop from the same clock so the
      // recorded blob always matches the duration the user picked.
      timer = setInterval(function () {
        var elapsed = performance.now() - startedAt;
        var progress = Math.min(100, Math.round((elapsed / duration) * 100));
        showExportProgress(progress, duration);
        showExportBadge(
          "Recording " + formatDuration(elapsed) + " / " + formatDuration(duration) + " (" + progress + "%)"
        );
        if (elapsed >= duration && recorder.state === "recording") {
          clearInterval(timer);
          timer = null;
          recorder.stop();
        }
      }, 200);
    } catch (err) {
      cleanup();
      hideExportProgress();
      showExportBadge("Couldn't start recording", true);
      setTimeout(hideExportBadge, 4000);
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
    setBackground(manifest.canvas.backgroundColor || null);
    (manifest.layers || []).slice().reverse().forEach(createNodeFromAttrs);
    reapplyZOrder();
    renderLayers();
  }

  // Last-resort paint for a hydrated sticker whose canonical URL is
  // unreachable: fall back to the inline poster shipped with the catalogue
  // entry, so a saved project never opens with an invisible layer.
  function hydrateStickerPoster(node, a) {
    if (!node || !a || !a.fallbackSrc) return;
    loadImage(a.fallbackSrc).then(function (img) {
      node.image(img);
      layer.batchDraw();
    }, function () {
      console.warn("Sticker poster fallback failed:", a.babaSlug || a.id);
    });
  }

  function createNodeFromAttrs(a) {
    var id = a.id || uid();
    var node;

    if (a.type === "text") {
      node = createTextNode(a);
    } else if (a.type === "shape") {
      var s = {
        fill: a.fill, stroke: a.stroke, strokeWidth: a.strokeWidth,
        shadowColor: a.shadowColor, shadowOpacity: a.shadowOpacity,
        shadowBlur: a.shadowBlur, shadowOffsetX: a.shadowOffsetX, shadowOffsetY: a.shadowOffsetY,
        draggable: !a.locked,
      };
      switch (a.shapeType) {
        case "circle":
          node = new Konva.Circle(Object.assign({ x: a.x, y: a.y, radius: a.radius || 70 }, s));
          break;
        case "star":
          node = new Konva.Star(Object.assign({
            x: a.x, y: a.y, numPoints: a.numPoints || 5,
            innerRadius: a.innerRadius || 42, outerRadius: a.outerRadius || 100
          }, s));
          break;
        case "arrow":
          node = new Konva.Arrow(Object.assign({
            x: a.x || 0,
            y: a.y || 0,
            points: a.points || [a.x || 0, a.y || 0, (a.x || 0) + 220, a.y || 0],
            pointerLength: a.pointerLength || 30,
            pointerWidth: a.pointerWidth || 26,
            stroke: a.fill || a.stroke
          }, s));
          break;
        case "line":
          node = new Konva.Line(Object.assign({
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
          node = new Konva.Path(Object.assign({ x: a.x, y: a.y, data: a.data || BUBBLE_PATH }, s));
          break;
        default:
          node = new Konva.Rect(Object.assign({
            x: a.x, y: a.y, width: a.width, height: a.height,
            cornerRadius: a.cornerRadius || 0
          }, s));
          break;
      }
    } else if (a.type === "line") {
      var lineOpts = {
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
      node = new Konva.Line(lineOpts);
      if (a.brushStyle === "glow") {
        node.brushStyle = "glow";
      }
    } else if (a.type === "rainbow" || a.brushStyle === "rainbow") {
      node = new Konva.Group({
        x: a.x || 0,
        y: a.y || 0,
        name: "rainbow-stroke",
        draggable: !a.locked,
        opacity: a.opacity === undefined ? 1 : a.opacity
      });
      if (Array.isArray(a.segments)) {
        a.segments.forEach(function (seg) {
          var sLine = new Konva.Line({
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
      node = new Konva.Image({
        x: a.x, y: a.y, width: a.width, height: a.height,
        draggable: a.bucket ? false : !a.locked,
        listening: a.bucket ? false : true,
      });
      if (a._sourceImage) {
        node.image(a._sourceImage);
        applyImageEffectAttrs(node, a);
      } else if (a.src) {
        loadImage(a.src).then(function (img) {
          node.image(img);
          applyImageEffectAttrs(node, a);
          layer.batchDraw();
        });
      }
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
      var loadFrameImages = function (framesList, delaysList) {
        Promise.all((framesList || []).map(loadImage)).then(function (imgs) {
          imgs.forEach(function (img, i) {
            var fc = document.createElement("canvas");
            fc.width = img.width;
            fc.height = img.height;
            var fctx = fc.getContext("2d");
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
          layer.batchDraw();
        });
      };
      var hasEmbeddedFrames = a.frames && a.frames.length;
      if (a.src && !hasEmbeddedFrames) {
        fetch(a.src).then(function (r) {
          if (!r.ok) throw new Error("gif fetch " + r.status);
          return r.arrayBuffer();
        }).then(function (buffer) {
          var parsed = parseGif(buffer);
          if (!parsed || !parsed.frames.length) throw new Error("gif parse");
          parsed.frames.forEach(function (f) {
            runtime.frames.push({ imgData: f.imgData, delay: f.delay, dataUrl: f.dataUrl });
          });
          runtime.parsed = true;
          ctx.putImageData(runtime.frames[0].imgData, 0, 0);
          layer.batchDraw();
        }).catch(function () {
          if (hasEmbeddedFrames) loadFrameImages(a.frames, a.delays);
        });
      } else {
        loadFrameImages(a.frames, a.delays);
      }
      gifs.set(id, runtime);
      if (rafId === null) rafId = requestAnimationFrame(tick);
    } else if (a.type === "video") {
      if (!a.src) return;
      var vEl = document.createElement("video");
      vEl.loop = true;
      vEl.muted = a.muted !== false;
      vEl.playsInline = true;
      vEl.crossOrigin = "anonymous";
      vEl.volume = a.volume === undefined ? 1 : a.volume;
      vEl.src = a.src;
      vEl.load();
      var vIsBg = a.isBackground !== false;
      node = new Konva.Image({
        x: a.x || 0,
        y: a.y || 0,
        width: a.width || canvasW,
        height: a.height || canvasH,
        image: vEl,
        draggable: !vIsBg,
        listening: !vIsBg,
      });
      vEl.addEventListener("play", function () {
        if (rafId === null) rafId = requestAnimationFrame(tick);
        var e = layerMap.get(id);
        if (e && selectedId === id) showVideoToolbar(e);
      });
      vEl.addEventListener("pause", function () {
        var e = layerMap.get(id);
        if (e && selectedId === id) showVideoToolbar(e);
      });
      vEl.addEventListener("loadeddata", function () {
        var e = layerMap.get(id);
        if (e) {
          e.naturalW = vEl.videoWidth;
          e.naturalH = vEl.videoHeight;
        }
        vEl.play().catch(function () {});
        layer.batchDraw();
      });
    } else if (a.type === "sticker") {
      if (!a.src && !a._sourceImage) return;
      if (a.isAnimated) {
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
        var loadFrameImages = function (framesList, delaysList) {
          Promise.all((framesList || []).map(loadImage)).then(function (imgs) {
            imgs.forEach(function (img, i) {
              var fc = document.createElement("canvas");
              fc.width = img.width;
              fc.height = img.height;
              var fctx = fc.getContext("2d");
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
            layer.batchDraw();
          });
        };
        var hasEmbeddedFrames = a.frames && a.frames.length;
        if (a.src && !hasEmbeddedFrames) {
          fetch(a.src).then(function (r) {
            if (!r.ok) throw new Error("sticker gif fetch " + r.status);
            return r.arrayBuffer();
          }).then(function (buffer) {
            var parsed = parseGif(buffer);
            if (!parsed || !parsed.frames.length) throw new Error("gif parse");
            parsed.frames.forEach(function (f) {
              runtime.frames.push({ imgData: f.imgData, delay: f.delay, dataUrl: f.dataUrl });
            });
            runtime.parsed = true;
            ctx.putImageData(runtime.frames[0].imgData, 0, 0);
            layer.batchDraw();
          }).catch(function () {
            if (hasEmbeddedFrames) loadFrameImages(a.frames, a.delays);
            else hydrateStickerPoster(node, a);
          });
        } else {
          loadFrameImages(a.frames, a.delays);
        }
        gifs.set(id, runtime);
        if (rafId === null) rafId = requestAnimationFrame(tick);
      } else {
        node = new Konva.Image({
          x: a.x, y: a.y, width: a.width, height: a.height,
          draggable: !a.locked,
        });
        if (a._sourceImage) {
          node.image(a._sourceImage);
        } else if (a.src) {
          loadImage(a.src).then(function (img) {
            node.image(img);
            layer.batchDraw();
          }, function () {
            hydrateStickerPoster(node, a);
          });
        }
      }
    } else {
      return;
    }

    node.id(id);
    node.visible(a.visible !== false);
    node.draggable(!a.locked);
    node.opacity(a.opacity === undefined ? 1 : a.opacity);
    node.rotation(a.rotation || 0);
    node.scaleX(a.scaleX === undefined ? 1 : a.scaleX);
    node.scaleY(a.scaleY === undefined ? 1 : a.scaleY);
    layer.add(node);
    wireHistoryEvents(node);
    layoutPill(node);
    var extra = {};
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
        // Restoring the content address is what lets the animated branch above
        // take the `fetch(a.src)` path instead of the embedded-frame path.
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
    var entry = Object.assign({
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
    layerMap.set(id, entry);
    // Background plates belong at the bottom of the registry; everything else
    // stacks newest-on-top. Both are normalised by the caller's reapplyZOrder.
    if (extra.isBackground) layers.push(entry);
    else layers.unshift(entry);
    return entry;
  }

  // ---------- clipboard ----------

  var canvasClipboard = null;

  function copySelectedNode() {
    if (!selectedId) return null;
    var entry = layerMap.get(selectedId);
    if (!entry || !entry.node) return null;
    var desc = serializeEntry(entry);
    if (!desc) return null;
    if (entry.node && typeof entry.node.image === "function") {
      var img = entry.node.image();
      if (img && !(img instanceof HTMLVideoElement) && !(img instanceof HTMLCanvasElement)) {
        desc._sourceImage = img;
      }
    }
    canvasClipboard = desc;
    return canvasClipboard;
  }

  function pasteClipboard() {
    if (!canvasClipboard) return null;
    var desc = Object.assign({}, canvasClipboard);
    if (canvasClipboard.points) desc.points = canvasClipboard.points.slice();
    if (canvasClipboard.segments) {
      desc.segments = canvasClipboard.segments.map(function (s) {
        return Object.assign({}, s, { points: (s.points || []).slice() });
      });
    }
    if (canvasClipboard.frames) desc.frames = canvasClipboard.frames.slice();
    if (canvasClipboard.delays) desc.delays = canvasClipboard.delays.slice();
    if (canvasClipboard.background) desc.background = Object.assign({}, canvasClipboard.background);
    if (canvasClipboard._sourceImage) desc._sourceImage = canvasClipboard._sourceImage;

    var newId = uid();
    desc.id = newId;
    if (desc.name) {
      desc.name = desc.name + " Copy";
    }
    desc.x = (desc.x || 0) + 24;
    desc.y = (desc.y || 0) + 24;

    canvasClipboard.x = desc.x;
    canvasClipboard.y = desc.y;

    setTool("select");
    var newEntry = createNodeFromAttrs(desc);
    if (!newEntry) return null;

    reapplyZOrder();
    renderLayers();
    selectNode(newId);
    layer.batchDraw();
    pushHistory();
    scheduleAutosave();
    return newEntry;
  }

  function duplicateSelectedNode() {
    if (!selectedId) return null;
    copySelectedNode();
    return pasteClipboard();
  }

  window.__canvasClipboard = function () { return canvasClipboard; };
  window.__copySelectedNode = copySelectedNode;
  window.__pasteClipboard = pasteClipboard;
  window.__duplicateSelectedNode = duplicateSelectedNode;
  window.__mergeDown = mergeDown;
  window.__bakeToSticker = bakeToSticker;
  window.__applyLayerClipMask = applyLayerClipMask;
  window.applyLayerClipMask = applyLayerClipMask;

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

  function updateCursor() {
    if (isPanning) {
      workspace.style.cursor = "grabbing";
      if (stage && stage.container()) stage.container().style.cursor = "grabbing";
    } else if (isSpaceDown) {
      workspace.style.cursor = "grab";
      if (stage && stage.container()) stage.container().style.cursor = "grab";
    } else {
      workspace.style.cursor = "";
      if (stage && stage.container()) stage.container().style.cursor = "";
    }
  }

  stage.on("pointerdown", function (e) {
    var rawPos = stage.getPointerPosition();
    if (!rawPos) return;

    var babaPanel = document.getElementById("baba-panel");
    var shapesPanel = document.getElementById("shapes-panel");
    var didDismiss = false;

    if (babaPanel && (babaPanel.classList.contains("open") || (!babaPanel.hidden && !babaPanel.classList.contains("hidden")))) {
      closeBabaPanel();
      didDismiss = true;
    }
    if (shapesPanel && (shapesPanel.classList.contains("open") || (!shapesPanel.hidden && !shapesPanel.classList.contains("hidden")))) {
      closeShapesPanel();
      didDismiss = true;
    }

    if (didDismiss) {
      panelDismissedAt = Date.now();
      // Consume the event so we do not drop stray brush strokes or text on the canvas
      if (e.evt && e.evt.preventDefault) e.evt.preventDefault();
      if (e.evt && e.evt.stopPropagation) e.evt.stopPropagation();
      return;
    }

    if (isSpaceDown || (e.evt && e.evt.button === 1) || touchState.active) {
      return;
    }

    var activeTool = tool;
    var pos = stagePointer(rawPos);
    if (!pos) return;

    if (activeTool === 'brush' || activeTool === 'eraser') {
      // Suppress node dragging and start drawing stroke immediately
      if (e.evt && e.evt.preventDefault) {
        e.evt.preventDefault();
      }
      startDraw(pos);
      return;
    }

    if (activeTool === 'select') {
      var bgRect = backgroundNode;
      var shape = stage.getIntersection(rawPos);

      // The press landed on the transformer's back plate / anchor / rotater.
      // With shouldOverdrawWholeArea enabled the back plate owns the whole
      // bounding box, so this branch is reached on every in-box press. Konva
      // has already bound mousedown.konva on those shapes and will proxy the
      // drag to the attached node; touching selection state here would fight
      // that proxy (and would clobber draggable(false) on the attached node),
      // which is exactly how the drag body got disabled before.
      if (isTransformerChrome(shape)) return;

      if (!shape || shape === stage || shape === bgRect) {
        deselect();
        return;
      }
      var targetNode = shape;
      while (targetNode && targetNode.parent && targetNode.parent !== layer) {
        targetNode = targetNode.parent;
      }
      if (targetNode) {
        var foundEntry = layers.find(function(l) { return l.node === targetNode || l.id === targetNode.id(); });
        if (foundEntry && !foundEntry.locked) {
          selectNode(foundEntry.id);
          foundEntry.node.draggable(true);
        }
      }
    }
  });

  stage.on("pointermove", function () {
    if (tool === "brush" || tool === "eraser") moveDraw();
  });

  stage.on("pointerup", function () {
    if (tool === "brush" || tool === "eraser") endDraw();
  });

  window.addEventListener("pointerup", function () {
    if (drawing) endDraw();
  });

  window.addEventListener("pointercancel", function () {
    if (drawing) endDraw();
  });

  window.addEventListener("mouseup", function () {
    if (drawing) endDraw();
  });

  stage.on("click tap", onStageClick);
  stage.on("dblclick dbltap", onStageDblClick);

  stage.on("dragend", scheduleAutosave);
  stage.on("transformend", scheduleAutosave);

  // Desktop Spacebar & Middle-Click Panning
  window.addEventListener("keydown", function (e) {
    if (e.code === "Space" || e.key === " ") {
      var activeEl = document.activeElement;
      if (activeEl) {
        var tag = activeEl.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || activeEl.isContentEditable) {
          return;
        }
      }
      if (!isSpaceDown) {
        isSpaceDown = true;
        updateCursor();
      }
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", function (e) {
    if (e.code === "Space" || e.key === " ") {
      isSpaceDown = false;
      updateCursor();
    }
  });

  workspace.addEventListener("mousedown", function (e) {
    if (isSpaceDown || e.button === 1) {
      e.preventDefault();
      isPanning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      didPan = false;
      updateCursor();
    }
  });

  window.addEventListener("mousemove", function (e) {
    if (isPanning) {
      var dx = e.clientX - panStartX;
      var dy = e.clientY - panStartY;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        didPan = true;
      }
      workspace.scrollLeft -= dx;
      workspace.scrollTop -= dy;
      panStartX = e.clientX;
      panStartY = e.clientY;
    }
  });

  window.addEventListener("mouseup", function (e) {
    if (isPanning) {
      isPanning = false;
      updateCursor();
      if (didPan) {
        setTimeout(function () { didPan = false; }, 60);
      }
    }
  });

  function touchDistance(t0, t1) {
    return Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
  }
  function touchMidpoint(t0, t1) {
    return { x: (t0.clientX + t1.clientX) / 2, y: (t0.clientY + t1.clientY) / 2 };
  }

  // Mobile / Touch 2-Finger Pan & Pinch-to-Zoom
  workspace.addEventListener("touchstart", function (e) {
    if (e.touches.length >= 2) {
      touchState.active = true;
      cancelDraw();
      try {
        if (window.Konva && Konva.DD && Konva.DD.isDragging) {
          Konva.DD._endDragBefore(e);
        }
        if (transformer && typeof transformer.stopDrag === 'function') {
          transformer.stopDrag();
        }
      } catch (err) {
        console.warn("Touchstart drag halt warning:", err);
      }
      // Process two-finger pinch pan/zoom
      e.preventDefault();

      var dist = touchDistance(e.touches[0], e.touches[1]);
      var mid = touchMidpoint(e.touches[0], e.touches[1]);
      touchState.dist = dist;
      touchState.center = mid;
      touchState.midX = mid.x;
      touchState.midY = mid.y;
      touchState.stageX = stage.x();
      touchState.stageY = stage.y();
      touchState.scale = stage.scaleX();
      didPan = true;
    } else {
      touchState.active = false;
    }
  }, { passive: false });

  workspace.addEventListener("touchmove", function (e) {
    if (e.touches.length >= 2) {
      e.preventDefault();
      var t0 = e.touches[0];
      var t1 = e.touches[1];
      var newDist = touchDistance(t0, t1);
      var newMid = touchMidpoint(t0, t1);
      var newMidX = newMid.x;
      var newMidY = newMid.y;

      var dx = newMidX - touchState.midX;
      var dy = newMidY - touchState.midY;
      workspace.scrollLeft -= dx;
      workspace.scrollTop -= dy;

      if (touchState.dist > 0 && newDist > 0) {
        var factor = newDist / touchState.dist;
        if (Math.abs(factor - 1) > 0.005) {
          zoomBy(factor, { clientX: newMidX, clientY: newMidY });
        }
      }

      touchState.dist = newDist;
      touchState.center = newMid;
      touchState.midX = newMidX;
      touchState.midY = newMidY;
      didPan = true;
    }
  }, { passive: false });

  var lastWorkspaceTapTime = 0;
  workspace.addEventListener("touchend", function (e) {
    if (e.touches && e.touches.length === 0) {
      var now = Date.now();
      if (now - lastWorkspaceTapTime < 300) {
        var rawPos = stage ? stage.getPointerPosition() : null;
        var shape = rawPos ? stage.getIntersection(rawPos) : null;
        var stageContainer = stage ? stage.container() : null;
        var isTargetEmpty = !shape || shape === backgroundNode || e.target === workspace || e.target === host || e.target === stageContainer;
        if (isTargetEmpty) {
          fitStage();
          centerStage();
        }
      }
      lastWorkspaceTapTime = now;
    }
    if (e.touches.length < 2) {
      touchState.active = false;
      if (didPan) {
        setTimeout(function () { didPan = false; }, 60);
      }
    }
  });

  workspace.addEventListener("dblclick", function (e) {
    var stageContainer = stage ? stage.container() : null;
    if (e.target === workspace || e.target === host || e.target === stageContainer) {
      fitStage();
      centerStage();
    }
  });

  workspace.addEventListener("touchcancel", function () {
    touchState.active = false;
    if (didPan) {
      setTimeout(function () { didPan = false; }, 60);
    }
  });

  workspace.addEventListener("wheel", function (e) {
    e.preventDefault();
    var factor = e.deltaY < 0 ? 1.1 : 0.9;
    zoomBy(factor, { clientX: e.clientX, clientY: e.clientY });
  }, { passive: false });

  var btnZoomIn = document.getElementById("zoom-in") || document.getElementById("btn-zoom-in");
  if (btnZoomIn) btnZoomIn.addEventListener("click", function () { zoomBy(1.2); });
  var btnZoomOut = document.getElementById("zoom-out") || document.getElementById("btn-zoom-out");
  if (btnZoomOut) btnZoomOut.addEventListener("click", function () { zoomBy(1 / 1.2); });
  var btnZoomFit = document.getElementById("zoom-fit") || document.getElementById("btn-zoom-fit") || document.getElementById("btn-fit");
  if (btnZoomFit) btnZoomFit.addEventListener("click", fitStage);

  if (undoBtn) undoBtn.addEventListener("click", undo);
  if (redoBtn) redoBtn.addEventListener("click", redo);

  function bindToolbar() {
    if (!textToolbar) return;

    if (textFontFamily) {
      textFontFamily.addEventListener("change", function () {
        var selectedFont = textFontFamily.value;
        appState.activeFontFamily = selectedFont;
        var entry = selectedTextEntry();
        if (entry) {
          var node = entryText(entry);
          if (node && typeof node.fontFamily === "function") {
            node.fontFamily(selectedFont);
          }
          if (entry.node && typeof entry.node.fontFamily === "function") {
            entry.node.fontFamily(selectedFont);
          }
          if (entry.node && entry.node.pillRect) {
            layoutPill(entry.node);
          }
          stage.batchDraw();
          layer.batchDraw();
          pushHistory();
        }
      });
    } else if (ttFont) {
      ttFont.addEventListener("change", function () {
        var selectedFont = FONTS[ttFont.value] || ttFont.value || FONTS.sans;
        appState.activeFontFamily = selectedFont;
        syncFontFamilySelect(selectedFont);
        var entry = selectedTextEntry();
        if (entry) {
          var node = entryText(entry);
          if (node && typeof node.fontFamily === "function") {
            node.fontFamily(selectedFont);
          }
          if (entry.node && typeof entry.node.fontFamily === "function") {
            entry.node.fontFamily(selectedFont);
          }
          if (entry.node && entry.node.pillRect) {
            layoutPill(entry.node);
          }
          stage.batchDraw();
          layer.batchDraw();
          pushHistory();
        }
      });
    }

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

    if (shapeToolbar) {
      stFill.addEventListener("input", function () { applyShapeStyle({ fill: stFill.value }); });
      stFill.addEventListener("change", function () { pushHistory(); });

      stStroke.addEventListener("input", function () { applyShapeStyle({ stroke: stStroke.value }); });
      stStroke.addEventListener("change", function () { pushHistory(); });

      stStrokeWidth.addEventListener("change", function () {
        var v = clamp(parseInt(stStrokeWidth.value, 10) || 0, 0, 30);
        stStrokeWidth.value = v;
        applyShapeStyle({ strokeWidth: v });
        pushHistory();
      });
    }

    if (effectsToolbar) {
      efBrightness.addEventListener("input", function () {
        efBrightnessLabel.textContent = efBrightness.value;
        applyImageEffects();
      });
      efBrightness.addEventListener("change", function () { pushHistory(); });

      efContrast.addEventListener("input", function () {
        efContrastLabel.textContent = efContrast.value;
        applyImageEffects();
      });
      efContrast.addEventListener("change", function () { pushHistory(); });

      efBlur.addEventListener("input", function () {
        efBlurLabel.textContent = efBlur.value;
        applyImageEffects();
      });
      efBlur.addEventListener("change", function () { pushHistory(); });

      efGrayscale.addEventListener("change", function () {
        applyImageEffects();
        pushHistory();
      });

      efBlend.addEventListener("change", function () {
        var entry = selectedImageEntry();
        if (!entry) return;
        entry.node.globalCompositeOperation(efBlend.value || "source-over");
        layer.batchDraw();
        pushHistory();
      });
    }

    if (videoToolbar) {
      vtPlay.addEventListener("click", function () {
        var entry = selectedVideoEntry();
        if (!entry || !entry.video) return;
        if (entry.video.paused || entry.video.ended) {
          entry.video.play().catch(function () {});
        } else {
          entry.video.pause();
        }
        showVideoToolbar(entry);
      });

      vtMute.addEventListener("click", function () {
        var entry = selectedVideoEntry();
        if (!entry || !entry.video) return;
        entry.video.muted = !entry.video.muted;
        entry.muted = entry.video.muted;
        showVideoToolbar(entry);
        pushHistory();
      });

      vtReplace.addEventListener("click", function () {
        var entry = selectedVideoEntry();
        if (!entry) return;
        videoFileInput.dataset.replaceId = entry.id;
        videoFileInput.click();
      });
    }

    if (mediaMaskToolbar) {
      mediaMaskToolbar.querySelectorAll(".mask-opt-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var entry = selectedId ? layerMap.get(selectedId) : null;
          if (!entry) return;
          var maskType = btn.dataset.mask || "none";
          applyLayerClipMask(entry, maskType);
          mediaMaskToolbar.querySelectorAll(".mask-opt-btn").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          pushHistory();
        });
      });
    }
  }

  bindToolbar();

  document.getElementById("btn-clear").addEventListener("click", function () {
    if (layers.length && window.confirm("Clear the entire canvas?")) clearCanvas();
  });

  document.getElementById("btn-save").addEventListener("click", saveProject);
  document.getElementById("btn-export-json").addEventListener("click", exportJson);
  document.getElementById("btn-export-png").addEventListener("click", exportPng);
  document.getElementById("btn-export-webm").addEventListener("click", function () {
    // Pass the selector value explicitly: a raw click handler would hand the
    // event object through as the duration argument.
    exportAnimatedLoop(exportDurationSelect ? exportDurationSelect.value : "auto");
  });

  function copyShareLinkToClipboard(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        showExportBadge("Share link copied to clipboard!");
        setTimeout(hideExportBadge, 4000);
      }).catch(function () {
        fallbackCopyShareLink(url);
      });
    } else {
      fallbackCopyShareLink(url);
    }
  }

  function fallbackCopyShareLink(url) {
    var ta = document.createElement("textarea");
    ta.value = url;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showExportBadge("Share link copied to clipboard!");
      setTimeout(hideExportBadge, 4000);
    } catch (err) {
      showExportBadge("Failed to copy link", true);
      setTimeout(hideExportBadge, 4000);
    } finally {
      document.body.removeChild(ta);
    }
  }

  function handleShareLink() {
    var proceedShare = function (id) {
      var shareUrl = window.location.origin + "/canvas/studio/" + id + "/";
      if (navigator.share) {
        navigator.share({
          title: (titleInput && titleInput.value.trim()) || "Collage",
          text: "Check out my collage on iyou_draw!",
          url: shareUrl,
        }).then(function () {
          showExportBadge("Artwork shared!");
          setTimeout(hideExportBadge, 4000);
        }).catch(function (err) {
          if (err && err.name !== "AbortError") {
            copyShareLinkToClipboard(shareUrl);
          }
        });
      } else {
        copyShareLinkToClipboard(shareUrl);
      }
    };

    if (!projectId) {
      showExportBadge("Saving project to generate share link…");
      saveProject().then(function (data) {
        if (data && data.project_id) {
          proceedShare(data.project_id);
        }
      }).catch(function () {
        showExportBadge("Save failed; unable to share", true);
        setTimeout(hideExportBadge, 4000);
      });
    } else {
      saveProject().catch(function () {});
      proceedShare(projectId);
    }
  }

  if (btnShareLink) btnShareLink.addEventListener("click", handleShareLink);

  function openExportModal() {
    if (exportModal) exportModal.hidden = false;
    updateExportDurationHint();
  }

  function closeExportModal() {
    if (exportModal) exportModal.hidden = true;
  }

  if (btnOpenExport) btnOpenExport.addEventListener("click", openExportModal);
  if (btnCloseExport) btnCloseExport.addEventListener("click", closeExportModal);
  if (exportDurationSelect) {
    exportDurationSelect.addEventListener("change", updateExportDurationHint);
  }
  if (exportModal) {
    exportModal.addEventListener("click", function (e) {
      if (e.target === exportModal) closeExportModal();
    });
  }

  if (btnToggleLayers) {
    btnToggleLayers.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleLayersPanel();
    });
  }

  if (btnCloseLayers) {
    btnCloseLayers.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleLayersPanel(false);
    });
  }

  if (layersScrim) {
    var dismissDrawers = function (e) {
      if (e && e.cancelable) e.preventDefault();
      toggleLayersPanel(false);
      toggleBabaPanel(false);
    };
    layersScrim.addEventListener("click", dismissDrawers);
    layersScrim.addEventListener("pointerdown", dismissDrawers);
  }

  if (layersPanel) {
    document.addEventListener("click", function (e) {
      if (!layersPanel.classList.contains("open")) return;
      if (e.target === btnToggleLayers || (btnToggleLayers && btnToggleLayers.contains(e.target))) return;
      if (!layersPanel.contains(e.target)) toggleLayersPanel(false);
    });
  }

  if (btnNip94) btnNip94.addEventListener("click", openNip94Modal);
  if (nip94Close) nip94Close.addEventListener("click", closeNip94Modal);
  if (nip94Copy) nip94Copy.addEventListener("click", copyNip94Json);
  if (nip94Modal) {
    nip94Modal.addEventListener("click", function (e) {
      if (e.target === nip94Modal) closeNip94Modal();
    });
  }

  if (toolSelect) {
    toolSelect.addEventListener("click", function () {
      setTool("select");
    });
  }

  if (toolText) {
    toolText.onclick = function (e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      setTool("select");
      addTextTool();
    };
  }

  var toolShapes = document.getElementById('tool-shapes');
  if (toolShapes) {
    toolShapes.onclick = function (e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      var panel = document.getElementById('shapes-panel');
      if (panel) {
        panel.hidden = false;
        panel.classList.remove('hidden');
        panel.classList.add('open');
      }
      toggleShapesPanel(true);
    };
  }

  if (shapesPanel) {
    shapesPanel.addEventListener("click", function (e) {
      var shapeBtn = e.target.closest("[data-shape]");
      if (shapeBtn) {
        addShape(shapeBtn.dataset.shape);
        toggleShapesPanel(false);
        return;
      }
      var stickerBtn = e.target.closest("[data-sticker]");
      if (stickerBtn) {
        addSticker(stickerBtn.dataset.sticker);
        toggleShapesPanel(false);
      }
    });

    document.addEventListener("click", function (e) {
      if (shapesPanel.hidden || shapesPanel.classList.contains("hidden")) return;
      if (e.target === toolShapes || (toolShapes && toolShapes.contains(e.target))) return;
      if (shapesCloseBtn && (e.target === shapesCloseBtn || shapesCloseBtn.contains(e.target))) return;
      if (!shapesPanel.contains(e.target)) closeShapesPanel();
    });

    if (shapesCloseBtn) {
      shapesCloseBtn.onclick = function (e) {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        closeShapesPanel();
      };
    }
  }

  var toolStickers = document.getElementById('tool-stickers') || document.querySelector('[data-tool="sticker"]');
  if (toolStickers) {
    toolStickers.onclick = function (e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      var panel = document.getElementById('baba-panel');
      if (panel) {
        panel.hidden = false;
        panel.classList.remove('hidden');
        panel.classList.add('open');
      }
      toggleBabaPanel(true);
    };
  }
  var btnToolStickers = document.getElementById("btn-tool-stickers");
  if (btnToolStickers && btnToolStickers !== toolStickers) {
    btnToolStickers.onclick = function (e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      var panel = document.getElementById('baba-panel');
      if (panel) {
        panel.hidden = false;
        panel.classList.remove('hidden');
        panel.classList.add('open');
      }
      toggleBabaPanel(true);
    };
  }

  if (babaCloseBtn) {
    babaCloseBtn.onclick = function (e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      closeBabaPanel();
    };
  }

  if (babaPanel) {
    document.addEventListener("click", function (e) {
      if (babaPanel.hidden || babaPanel.classList.contains("hidden")) return;
      if (e.target === toolStickers || (toolStickers && toolStickers.contains(e.target))) return;
      if (babaCloseBtn && (e.target === babaCloseBtn || babaCloseBtn.contains(e.target))) return;
      if (!babaPanel.contains(e.target)) closeBabaPanel();
    });

    var babaTabEssentials = document.getElementById("baba-tab-essentials");
    var babaTabVolumes = document.getElementById("baba-tab-volumes");
    var babaTabDrawer = document.getElementById("baba-tab-drawer");
    var babaTabVault = document.getElementById("baba-tab-vault");
    if (babaTabEssentials) {
      babaTabEssentials.addEventListener("click", function () {
        switchBabaTab("essentials");
      });
    }
    if (babaTabVolumes) {
      babaTabVolumes.addEventListener("click", function () {
        switchBabaTab("volumes");
      });
    }
    if (babaTabDrawer) {
      babaTabDrawer.addEventListener("click", function () {
        switchBabaTab("drawer");
      });
    }
    if (babaTabVault) {
      babaTabVault.addEventListener("click", function () {
        switchBabaTab("vault");
      });
    }
  }

  if (babaFileInput) {
    babaFileInput.addEventListener("change", function () {
      var file = babaFileInput.files[0];
      babaFileInput.value = "";
      if (!file) return;

      var reader = new FileReader();
      reader.onload = function (evt) {
        var dataUrl = evt.target.result;
        var isGif = file.type === "image/gif";
        var isAnimated = isGif;
        var img = new Image();
        img.onload = function () {
          var item = {
            id: "custom_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
            name: file.name.replace(/\.[^/.]+$/, ""),
            dataUrl: dataUrl,
            width: img.naturalWidth || 200,
            height: img.naturalHeight || 200,
            mime: file.type || "image/png",
            isAnimated: isAnimated,
            createdAt: Date.now()
          };
          babaVault.put(item).then(function () {
            loadBabaVault();
          }).catch(function (err) {
            console.error("Failed to store custom sticker in vault:", err);
          });
        };
        img.onerror = function () {
          console.error("Failed to load uploaded image for sticker sizing");
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  if (toolUpload) {
    toolUpload.addEventListener("click", function () {
      fileInput.click();
    });
  }

  if (toolVideo) {
    toolVideo.addEventListener("click", function () {
      videoFileInput.click();
    });
  }

  // ---------- Video import mode prompt ----------

  function openVideoModePrompt(file) {
    pendingVideoFile = file || null;
    if (videoModeModal) videoModeModal.hidden = false;
  }

  function closeVideoModePrompt() {
    pendingVideoFile = null;
    if (videoModeModal) videoModeModal.hidden = true;
  }

  function commitVideoMode(isBackground) {
    var file = pendingVideoFile;
    closeVideoModePrompt();
    if (!file) return;
    addVideoLayer(file, null, null, isBackground);
  }

  if (videoModeModal) {
    videoModeModal.addEventListener("click", function (e) {
      // Clicking the scrim (but not the card) cancels.
      if (e.target === videoModeModal) closeVideoModePrompt();
    });
  }
  if (btnCloseVideoMode) {
    btnCloseVideoMode.addEventListener("click", closeVideoModePrompt);
  }
  if (btnVideoBackground) {
    btnVideoBackground.addEventListener("click", function () { commitVideoMode(true); });
  }
  if (btnVideoFloating) {
    btnVideoFloating.addEventListener("click", function () { commitVideoMode(false); });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && videoModeModal && !videoModeModal.hidden) closeVideoModePrompt();
  });

  if (videoFileInput) {
    videoFileInput.addEventListener("change", function () {
      var file = videoFileInput.files[0];
      var replaceId = videoFileInput.dataset.replaceId || null;
      delete videoFileInput.dataset.replaceId;
      videoFileInput.value = "";
      if (!file) return;
      var target = replaceId && layerMap.get(replaceId);
      if (target && target.type === "video" && target.video) {
        file.arrayBuffer().then(function (buffer) {
          var reader = new FileReader();
          reader.onload = function () {
            target.video.pause();
            target.video.src = reader.result;
            target.src = reader.result;
            target.video.load();
            target.video.play().catch(function () {});
            target.mime = file.type || "video/mp4";
            attachBlossom(target, file, buffer);
            layer.batchDraw();
            pushHistory();
            updateExportDurationHint();
          };
          reader.readAsDataURL(file);
        }).catch(function () {
          showExportBadge("Failed to read video file", true);
          setTimeout(hideExportBadge, 4000);
        });
      } else {
        openVideoModePrompt(file);
      }
    });
  }

  if (toolBrush) {
    toolBrush.onclick = function (e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      setTool("brush");
    };
  }

  if (toolEraser) {
    toolEraser.onclick = function (e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      setTool("eraser");
    };
  }

  if (toolBucket) {
    toolBucket.addEventListener("click", function () {
      setTool(tool === "bucket" ? "select" : "bucket");
    });
  }

  if (toolEyedropper) {
    toolEyedropper.addEventListener("click", activateEyedropper);
  }

  // Global color pip drives the native color input; both funnel through
  // setActiveColor so brush, bucket, shapes, and text share one color.
  if (toolColorPip) {
    toolColorPip.addEventListener("click", function () {
      if (globalNativeColorPicker) globalNativeColorPicker.click();
    });
  }
  if (globalNativeColorPicker) {
    globalNativeColorPicker.addEventListener("input", function () {
      setActiveColor(globalNativeColorPicker.value);
      addRecentColor(globalNativeColorPicker.value);
    });
    globalNativeColorPicker.addEventListener("change", function () {
      var sel = selectedId && layerMap.get(selectedId);
      if (sel && (sel.type === "text" || sel.type === "shape")) pushHistory();
    });
  }

  function bindSwatchClicks(container) {
    if (!container) return;
    container.addEventListener("click", function (e) {
      var sw = e.target.closest(".swatch");
      if (!sw) return;
      setActiveColor(sw.dataset.color);
      var sel = selectedId && layerMap.get(selectedId);
      if (sel && (sel.type === "text" || sel.type === "shape")) pushHistory();
    });
  }

  if (brushSizeInput) {
    brushSizeInput.addEventListener("input", function () {
      activeBrushSize = parseInt(brushSizeInput.value, 10) || 5;
      appState.brushSize = activeBrushSize;
      appState.activeBrushSize = activeBrushSize;
      if (brushSizeLabel) brushSizeLabel.textContent = String(activeBrushSize);
    });
  }

  function setBrushStyle(mode) {
    appState.brushStyle = mode || "standard";
    var buttons = document.querySelectorAll(".btn-brush-style");
    buttons.forEach(function (btn) {
      var isCurrent = btn.dataset.mode === appState.brushStyle;
      if (isCurrent) {
        btn.classList.add("active-style");
        btn.classList.remove("text-slate-500", "dark:text-slate-400");
        btn.classList.add("text-slate-700", "dark:text-slate-200");
      } else {
        btn.classList.remove("active-style");
        btn.classList.remove("text-slate-700", "dark:text-slate-200");
        btn.classList.add("text-slate-500", "dark:text-slate-400");
      }
    });
  }

  var brushStyleButtons = document.querySelectorAll(".btn-brush-style");
  brushStyleButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setBrushStyle(btn.dataset.mode);
      if (tool !== "brush") {
        setTool("brush");
      }
    });
  });

  if (opacityInput) {
    opacityInput.addEventListener("input", function () {
      setActiveOpacity(parseInt(opacityInput.value, 10) / 100);
    });
    opacityInput.addEventListener("change", function () {
      var sel = selectedId && layerMap.get(selectedId);
      if (sel && (sel.type === "text" || sel.type === "shape" || sel.type === "line" || sel.type === "sticker" || sel.type === "image" || sel.type === "rainbow")) pushHistory();
    });
  }

  // Eraser shelf. Kept out of setActiveOpacity() on purpose: that function also
  // writes the opacity of the current selection, which would repaint an
  // unrelated selected layer while the user is erasing.
  if (eraserSizeInput) {
    eraserSizeInput.addEventListener("input", function () {
      activeEraserSize = clamp(parseInt(eraserSizeInput.value, 10) || 24, 4, 100);
      if (eraserSizeLabel) eraserSizeLabel.textContent = String(activeEraserSize);
    });
  }

  if (eraserOpacityInput) {
    eraserOpacityInput.addEventListener("input", function () {
      activeEraserOpacity = clamp(parseInt(eraserOpacityInput.value, 10) / 100, 0.1, 1);
      if (eraserOpacityLabel) {
        eraserOpacityLabel.textContent = Math.round(activeEraserOpacity * 100) + "%";
      }
    });
  }

  fileInput.addEventListener("change", function () {
    var file = fileInput.files[0];
    if (file) addImageFromFile(file, null);
    fileInput.value = "";
  });

  if (aspectSelect) {
    aspectSelect.addEventListener("change", function () {
      var val = aspectSelect.value;
      if (val === "custom") {
        if (customW) customW.value = canvasW;
        if (customH) customH.value = canvasH;
        aspectRatio = "custom";
        setRatioButtons();
        return;
      }
      var dims = PRESETS[val];
      if (dims) {
        applyRatio(val, dims[0], dims[1]);
      }
    });
  }

  if (ratioGroup) {
    ratioGroup.addEventListener("click", function (e) {
      var btn = e.target.closest(".btn-ratio");
      if (!btn) return;
      var ratio = btn.dataset.ratio;
      if (ratio === "custom") {
        if (customW) customW.value = canvasW;
        if (customH) customH.value = canvasH;
        aspectRatio = "custom";
        setRatioButtons();
        return;
      }
      var dims = PRESETS[ratio];
      if (dims) {
        applyRatio(ratio, dims[0], dims[1]);
      }
    });
  }

  var applyCustomBtn = document.getElementById("apply-custom");
  if (applyCustomBtn) {
    applyCustomBtn.addEventListener("click", function () {
      var w = clamp(parseInt(customW.value, 10) || 1080, 16, 8192);
      var h = clamp(parseInt(customH.value, 10) || 1080, 16, 8192);
      aspectRatio = "custom";
      applyCanvasSize(w, h);
      setRatioButtons();
      pushHistory();
    });
  }

  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (document.body.classList.contains("story-mode")) {
        try {
          sessionStorage.setItem("draw_story_mode_dismissed", "true");
        } catch (err) {}
        toggleStoryMode(false);
        return;
      }
      if (exportModal && !exportModal.hidden) {
        closeExportModal();
        return;
      }
      if (nip94Modal && !nip94Modal.hidden) {
        closeNip94Modal();
        return;
      }
      if (layersPanel && layersPanel.classList.contains("open")) {
        toggleLayersPanel(false);
        return;
      }
      if (babaPanel && (!babaPanel.hidden || babaPanel.classList.contains("open"))) {
        closeBabaPanel();
        return;
      }
      if (shapesPanel && (!shapesPanel.hidden || shapesPanel.classList.contains("open"))) {
        closeShapesPanel();
        return;
      }
    }
    if ((exportModal && !exportModal.hidden) || (nip94Modal && !nip94Modal.hidden)) return;
    var activeEl = document.activeElement;
    if (activeEl) {
      var tag = activeEl.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || activeEl.isContentEditable) return;
    }
    if (document.getElementById("canvas-text-editor")) return;

    var mod = e.ctrlKey || e.metaKey;
    var k = e.key.toLowerCase();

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
      if (selectedId) {
        copySelectedNode();
      }
      return;
    }
    if (mod && k === "v") {
      if (canvasClipboard) {
        e.preventDefault();
        pasteClipboard();
      }
      return;
    }
    if (mod && k === "d") {
      e.preventDefault();
      if (selectedId) {
        duplicateSelectedNode();
      }
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && selectedId && tool === "select") {
      e.preventDefault();
      pushHistory();
      removeEntry(selectedId);
      return;
    }
    if (!mod && !e.altKey) {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (document.getElementById('canvas-text-editor')) return;

      if (k === "v") {
        setTool("select");
      } else if (k === "b") {
        setTool(tool === "brush" ? "select" : "brush");
      } else if (k === "e") {
        setTool(tool === "eraser" ? "select" : "eraser");
      } else if (k === "t") {
        setTool("select");
        addTextTool();
      } else if (k === "s") {
        toggleShapesPanel();
      } else if (k === "g") {
        setTool(tool === "bucket" ? "select" : "bucket");
      } else if (k === "i") {
        activateEyedropper();
      }
    }
  });

  // ---------- Immersive Story Mode Controller ----------
  var DOCK_SIDE_KEY = "iyou_draw_dock_side";
  var DOCK_SWIPE_THRESHOLD = 32;

  function isStoryMode() {
    return body.classList.contains("story-mode");
  }

  function isDockCollapsed() {
    return body.classList.contains("dock-collapsed");
  }

  function readStoredDockSide() {
    try {
      var stored = localStorage.getItem(DOCK_SIDE_KEY);
      if (stored === "left" || stored === "right") return stored;
    } catch (e) {}
    return "right";
  }

  function setDockSide(side, persist) {
    var next = side === "left" ? "left" : "right";
    body.classList.toggle("dock-left", next === "left");
    body.classList.toggle("dock-right", next === "right");
    if (dockSideIcon) dockSideIcon.textContent = "⇄";
    if (btnDockSide) {
      btnDockSide.title = next === "left"
        ? "Dock Tools to Right Edge"
        : "Dock Tools to Left Edge";
    }
    if (persist !== false) {
      try { localStorage.setItem(DOCK_SIDE_KEY, next); } catch (e) {}
    }
    positionZOrderChips();
  }

  function flipDockSide() {
    if (!isStoryMode()) return;
    setDockSide(body.classList.contains("dock-left") ? "right" : "left", true);
  }

  function setDockCollapsed(collapsed) {
    var next = !!collapsed;
    body.classList.toggle("dock-collapsed", next);
    if (dockCollapseIcon) dockCollapseIcon.textContent = "✕";
    if (btnDockBubble) {
      btnDockBubble.setAttribute(
        "aria-label",
        next ? "Open Tools" : "Minimize Tools"
      );
    }
  }

  function expandDock() {
    if (!isStoryMode()) return;
    setDockCollapsed(false);
  }

  function collapseDock() {
    if (!isStoryMode() || isDockCollapsed()) return;
    setDockCollapsed(true);
  }

  // Horizontal swipe over the Story Mode rail or its collapsed bubble flips the
  // docked edge. The gesture is tracked at the document level (rather than with
  // setPointerCapture) so that a drag which leaves the 44px bubble still
  // resolves, and so that a plain tap keeps firing its normal click.
  var dockSwipe = null;
  var dockSwipeSuppressedUntil = 0;

  function bindDockSwipe(el) {
    if (!el) return;
    el.addEventListener("pointerdown", function (e) {
      if (!isStoryMode() || e.button > 0) { dockSwipe = null; return; }
      dockSwipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
  }

  document.addEventListener(
    "pointermove",
    function (e) {
      if (!dockSwipe || dockSwipe.id !== e.pointerId) return;
      var dx = e.clientX - dockSwipe.x;
      var dy = e.clientY - dockSwipe.y;
      if (Math.abs(dx) < DOCK_SWIPE_THRESHOLD) return;
      if (Math.abs(dx) <= Math.abs(dy)) { dockSwipe = null; return; }
      // Flip as soon as the gesture is unambiguously horizontal, and swallow the
      // trailing click so a swipe never doubles as a tap.
      dockSwipe = null;
      dockSwipeSuppressedUntil = Date.now() + 350;
      setDockSide(dx < 0 ? "left" : "right", true);
    },
    true
  );
  document.addEventListener("pointercancel", function () { dockSwipe = null; }, true);

  // ---------- Contextual Z-Order Selection Chips ----------
  function selectionScreenRect() {
    var entry = selectedId ? layerMap.get(selectedId) : null;
    if (!entry || !entry.node) return null;
    var hostBox = hostRect();
    // Konva client rects are already expressed in stage (post-scale) pixels,
    // which map 1:1 onto the host's CSS box, so no extra scale factor applies.
    var box = entry.node.getClientRect();
    var left = hostBox.left + box.x;
    var top = hostBox.top + box.y;
    var width = box.width;
    var height = box.height;
    return {
      left: left,
      top: top,
      right: left + width,
      bottom: top + height,
      width: width,
      height: height,
    };
  }

  function syncZOrderChipStates() {
    if (!zOrderChips) return;
    var idx = selectedId
      ? layers.findIndex(function (entry) { return entry.id === selectedId; })
      : -1;
    var hasSelection = idx >= 0;
    if (btnZOrderUp) btnZOrderUp.disabled = !hasSelection || idx <= 0;
    if (btnZOrderDown) {
      btnZOrderDown.disabled = !hasSelection || idx >= layers.length - 1;
    }
    var canMerge = hasSelection && idx < layers.length - 1 && !layers[idx].locked && !layers[idx].isBackground && !layers[idx + 1].locked && !layers[idx + 1].isBackground;
    var mergeBtn = btnNodeMerge || document.getElementById("btn-node-merge");
    if (mergeBtn) {
      mergeBtn.disabled = !canMerge;
    }
    var bakeBtn = btnNodeBakeSticker || document.getElementById("btn-node-bake-sticker");
    if (bakeBtn) {
      bakeBtn.disabled = !hasSelection;
    }
    var entry = selectedId ? layerMap.get(selectedId) : null;
    var lockBtn = btnNodeLockRatio || document.getElementById("btn-node-lock-ratio");
    var lockIcon = lockRatioIcon || document.getElementById("lock-ratio-icon");
    if (lockBtn && lockIcon && entry) {
      var isLocked = (entry.lockAspectRatio !== false);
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

  function positionZOrderChips() {
    if (!zOrderChips || !zOrderChips.classList.contains("visible")) return;

    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var hud = document.getElementById("story-mode-hud");
    // Measure rather than trust the `hidden` class: the HUD is now hidden by a
    // base CSS rule, so class presence no longer implies "not laid out".
    var hudBox = null;
    if (hud && window.getComputedStyle(hud).display !== "none") {
      var r = hud.getBoundingClientRect();
      if (r.height > 0) hudBox = r;
    }
    var header = document.querySelector(".studio-header") || document.querySelector(".topbar");
    var headerBox = header ? header.getBoundingClientRect() : null;
    var hudBottom = hudBox ? hudBox.bottom + 12 : (headerBox ? headerBox.bottom + 12 : 56);
    hudBottom = Math.max(hudBottom, 70);

    var chipW = zOrderChips.offsetWidth || 208;
    var chipH = zOrderChips.offsetHeight || 36;
    var halfW = chipW / 2;
    var box = selectionScreenRect();

    // Default anchor: horizontally centered directly beneath header / HUD
    var centerX = vw / 2;
    var top = hudBottom;

    if (box && box.width > 1 && box.height > 1) {
      var onScreen = box.bottom > 0 && box.top < vh && box.right > 0 && box.left < vw;
      if (onScreen) {
        centerX = box.left + box.width / 2;
        var above = box.top - 14 - chipH;
        var below = box.bottom + 14;

        if (above >= 70 && above >= hudBottom) {
          top = above;
        } else if (below + chipH <= vh - 12) {
          top = below;
        } else {
          top = Math.max(70, hudBottom);
        }
      }
    }

    var rail = document.getElementById("toolbar");
    var railRect = (rail && window.getComputedStyle(rail).display !== "none" && !document.body.classList.contains("dock-collapsed")) ? rail.getBoundingClientRect() : null;
    var isDockLeft = document.body.classList.contains("dock-left") || (railRect && railRect.left < vw / 2 && railRect.height > railRect.width);
    var isDockRight = document.body.classList.contains("dock-right") || (railRect && railRect.right > vw / 2 && railRect.height > railRect.width);
    var railW = railRect ? railRect.width + 12 : 64;
    var minX = isDockLeft ? (railW + halfW + 6) : (halfW + 12);
    var maxX = isDockRight ? (vw - railW - halfW - 6) : (vw - halfW - 12);
    maxX = Math.max(minX, maxX);
    var minY = Math.min(hudBottom, Math.max(12, vh - chipH - 12));
    var maxY = Math.max(12, vh - chipH - 12);

    // The CSS no longer carries a centering transform, so `centerX` is a
    // desired midpoint that must be converted to a left-edge coordinate here.
    // Writing centerX straight into `left` would re-introduce the half-width
    // offset that the removed `translateX(-50%)` used to supply.
    var targetLeft = clamp(centerX - halfW, minX, maxX);
    zOrderChips.style.left = Math.round(targetLeft) + "px";
    zOrderChips.style.top = Math.round(clamp(top, minY, maxY)) + "px";
  }

  var updateSelectionChipsPosition = positionZOrderChips;

  function scheduleZOrderChips() {
    if (!zOrderChips || zOrderRafId !== null) return;
    var raf = window.requestAnimationFrame || function (cb) { return window.setTimeout(cb, 16); };
    zOrderRafId = raf(function () {
      zOrderRafId = null;
      positionZOrderChips();
    });
  }

  function showZOrderChips() {
    if (!zOrderChips) return;
    zOrderChips.classList.remove("hidden");
    zOrderChips.classList.add("visible");
    syncZOrderChipStates();
    positionZOrderChips();
  }

  function hideZOrderChips() {
    if (!zOrderChips) return;
    zOrderChips.classList.remove("visible");
    zOrderChips.classList.add("hidden");
  }

  function syncZOrderChips() {
    if (selectedId) showZOrderChips();
    else hideZOrderChips();
  }

  // 'up' = forward (toward layers[0], the top of the stack), 'down' = backward.
  function nudgeSelectionZOrder(dir) {
    if (!selectedId) return;
    var idx = layers.findIndex(function (entry) { return entry.id === selectedId; });
    if (idx < 0) return;
    var delta = dir === "up" ? -1 : 1;
    if (idx + delta < 0 || idx + delta >= layers.length) return;
    moveLayer(selectedId, delta);
    reapplyZOrder();
    layer.batchDraw();
    syncZOrderChipStates();
    positionZOrderChips();
    pushHistory();
  }

  if (btnZOrderUp) {
    btnZOrderUp.addEventListener("click", function (e) {
      e.stopPropagation();
      nudgeSelectionZOrder("up");
    });
  }
  if (btnZOrderDown) {
    btnZOrderDown.addEventListener("click", function (e) {
      e.stopPropagation();
      nudgeSelectionZOrder("down");
    });
  }
  if (btnNodeLockRatio) {
    btnNodeLockRatio.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!selectedId) return;
      var entry = layerMap.get(selectedId) || layers.find(function (l) { return l.id === selectedId; });
      if (!entry) return;

      pushHistory();
      var wasLocked = (entry.lockAspectRatio !== false);
      entry.lockAspectRatio = !wasLocked;
      selectNode(entry.id);
      layer.batchDraw();
      pushHistory();
    });
  }
  if (btnNodeMerge) {
    btnNodeMerge.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      mergeDown(selectedId);
    });
  }
  if (btnNodeBakeSticker) {
    btnNodeBakeSticker.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      bakeToSticker(selectedId);
    });
  }

  // Sticker Forge Modal interactions
  if (btnCloseForgeModal) {
    btnCloseForgeModal.addEventListener("click", closeStickerForgeModal);
  }
  if (stickerForgeModal) {
    stickerForgeModal.addEventListener("click", function (e) {
      if (e.target === stickerForgeModal) closeStickerForgeModal();
    });
  }
  if (btnForgeDownload) {
    btnForgeDownload.addEventListener("click", function (e) {
      e.preventDefault();
      if (!currentForgeData) return;
      var title = (forgeStickerName && forgeStickerName.value.trim()) || "baba_sticker";
      var safeName = title.toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
      var fileName = "baba_sticker_" + safeName + "_" + Date.now() + ".png";
      dispatchExportFile(currentForgeData.blob, fileName, "image/png");
      showExportBadge("Sticker downloaded!");
      setTimeout(hideExportBadge, 3000);
    });
  }
  if (btnForgeVault) {
    btnForgeVault.addEventListener("click", function (e) {
      e.preventDefault();
      if (!currentForgeData) return;
      var title = (forgeStickerName && forgeStickerName.value.trim()) || "My Custom Sticker";
      var item = {
        id: "custom_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6),
        name: title,
        dataUrl: currentForgeData.dataUrl,
        width: currentForgeData.width,
        height: currentForgeData.height,
        mime: "image/png",
        isAnimated: false,
        createdAt: Date.now()
      };
      babaVault.put(item).then(function () {
        loadBabaVault();
        showExportBadge("Sticker saved to Baba Vault!");
        setTimeout(hideExportBadge, 3000);
        closeStickerForgeModal();
      }).catch(function (err) {
        console.error("Failed to save to Baba vault:", err);
        showExportBadge("Failed to save to vault", true);
        setTimeout(hideExportBadge, 3000);
      });
    });
  }
  if (btnNodeDelete) {
    btnNodeDelete.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (selectedId) {
        var id = selectedId;
        removeEntry(id);
        deselect();
        layer.batchDraw();
        pushHistory();
      }
    });
  }

  // Keep the chips pinned to the selection while the canvas moves or zooms.
  stage.on("dragmove transform", scheduleZOrderChips);
  workspace.addEventListener("scroll", scheduleZOrderChips);
  window.addEventListener("resize", scheduleZOrderChips);

  // Re-fit and re-center the artboard on window resize / orientation changes.
  var lastWasLandscape = window.innerWidth > window.innerHeight;

  function handleResizeAndOrientation() {
    var isMobile = window.innerWidth <= 768;
    var isPortrait = window.innerHeight > window.innerWidth;
    var flippedToPortrait = lastWasLandscape && isPortrait;
    lastWasLandscape = !isPortrait;

    if (isMobile && (isPortrait || flippedToPortrait)) {
      var isDismissed = false;
      try {
        isDismissed = sessionStorage.getItem("draw_story_mode_dismissed") === "true";
      } catch (err) {}
      if (!isDismissed) {
        var isActivelyDrawing = drawing || (typeof isDrawing !== "undefined" && isDrawing);
        var isActivelyEditingText = !!document.getElementById("canvas-text-editor");
        if (!isActivelyDrawing && !isActivelyEditingText) {
          evaluateMobileStoryPosture();
        }
      }
    }
  }

  window.addEventListener("resize", function () {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () {
      handleResizeAndOrientation();
      fitStage();
    });
  });
  window.addEventListener("orientationchange", function () {
    handleResizeAndOrientation();
    fitStage();
  });

  // Gestures that end with a stray click must never auto-collapse the rail.
  var dockDismissSuppressedUntil = 0;
  function suppressDockDismiss() {
    dockDismissSuppressedUntil = Date.now() + 250;
  }
  stage.on("dragmove dragend transformend", suppressDockDismiss);
  window.addEventListener("mousemove", function () {
    if (isPanning) suppressDockDismiss();
  });

  // ---------- Collapsible Tool Rail Wiring ----------
  if (btnDockCollapse) {
    btnDockCollapse.addEventListener("click", function (e) {
      e.stopPropagation();
      collapseDock();
    });
  }
  if (btnDockBubble) {
    btnDockBubble.addEventListener("click", function (e) {
      e.stopPropagation();
      if (Date.now() < dockSwipeSuppressedUntil) return;
      expandDock();
    });
    bindDockSwipe(btnDockBubble);
  }
  if (btnDockSide) {
    btnDockSide.addEventListener("click", function (e) {
      e.stopPropagation();
      flipDockSide();
    });
  }

  var toolRail = document.getElementById("toolbar");
  if (toolRail) {
    toolRail.addEventListener("dblclick", function (e) {
      if (e.target.closest(".tool-btn")) return;
      flipDockSide();
    });
    bindDockSwipe(toolRail);
  }

  // Tap outside the expanded Story rail tucks it back against the edge.
  document.addEventListener("click", function (e) {
    if (!isStoryMode() || isDockCollapsed() || didPan) return;
    if (Date.now() < dockDismissSuppressedUntil) return;
    var target = e.target;
    if (target && target.closest) {
      if (target.closest(
        "#toolbar, #btn-dock-bubble, #story-mode-hud, #selection-zorder-chips, " +
        "#contextual-tool-shelf, #baba-panel, #layers-panel, #shapes-panel, " +
        "#export-modal, #nip94-modal, #canvas-text-editor, " +
        "#btn-story-mode, #btn-exit-story-mode"
      )) return;
    }
    collapseDock();
  });

  function evaluateMobileStoryPosture() {
    // Check if viewport is mobile portrait
    var isMobilePortrait = window.innerWidth <= 768 && window.innerHeight > window.innerWidth;
    if (!isMobilePortrait) {
      document.documentElement.classList.remove("preload-story-mode");
      return;
    }

    // Check if project is fresh or user hasn't explicitly dismissed story mode in this session
    var isDismissed = false;
    try {
      isDismissed = sessionStorage.getItem("draw_story_mode_dismissed") === "true";
    } catch (e) {}
    var isNewProject = !window.PROJECT_ID || window.location.pathname.endsWith("/studio/") || !window.location.pathname.match(/\/studio\/\d+/);

    if (isNewProject && !isDismissed && !document.body.classList.contains("story-mode")) {
      toggleStoryMode(true);
    }
    document.documentElement.classList.remove("preload-story-mode");
  }

  function toggleStoryMode(enable) {
    var isStory = (typeof enable === "boolean") ? enable : !document.body.classList.contains("story-mode");
    var storyHud = document.getElementById("story-mode-hud");
    if (isStory) {
      setDockSide(readStoredDockSide(), false);
      setDockCollapsed(false);
      document.body.classList.add("story-mode");
      if (storyHud) storyHud.classList.remove("hidden");
      syncZOrderChips();

      // iOS Safari throws if requestFullscreen is called on documentElement or outside user gesture
      try {
        var el = document.documentElement;
        var rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
        if (typeof rfs === 'function' && window.innerWidth <= 768) {
          var p = rfs.call(el);
          if (p && typeof p.catch === 'function') p.catch(function() {});
        }
      } catch (err) {
        // Graceful fallback on iOS PWA
      }
    } else {
      document.body.classList.remove("story-mode");
      document.body.classList.remove("dock-collapsed");
      if (storyHud) storyHud.classList.add("hidden");
      hideZOrderChips();
      try {
        var efs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
        if (typeof efs === 'function' && (document.fullscreenElement || document.webkitFullscreenElement)) {
          var p2 = efs.call(document);
          if (p2 && typeof p2.catch === 'function') p2.catch(function() {});
        }
      } catch (err) {}
    }
    if (typeof fitStage === 'function') fitStage();
    if (typeof centerStage === 'function') centerStage();
  }

  var btnStoryMode = document.getElementById("btn-story-mode");
  if (btnStoryMode) {
    btnStoryMode.addEventListener("click", function () {
      try {
        sessionStorage.removeItem("draw_story_mode_dismissed");
      } catch (e) {}
      toggleStoryMode(true);
    });
  }
  var btnExit = document.getElementById('btn-exit-story-mode');
  if (btnExit) {
    btnExit.onclick = function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      try {
        sessionStorage.setItem('draw_story_mode_dismissed', 'true');
      } catch (err) {}
      toggleStoryMode(false);
    };
    btnExit.addEventListener('touchend', function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      try {
        sessionStorage.setItem('draw_story_mode_dismissed', 'true');
      } catch (err) {}
      toggleStoryMode(false);
    }, { passive: false });
  }

  var btnUndo = document.getElementById('btn-story-undo');
  if (btnUndo) {
    btnUndo.onclick = function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      undo();
    };
    btnUndo.addEventListener('touchend', function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      undo();
    }, { passive: false });
  }

  var btnRedo = document.getElementById('btn-story-redo');
  if (btnRedo) {
    btnRedo.onclick = function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      redo();
    };
    btnRedo.addEventListener('touchend', function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      redo();
    }, { passive: false });
  }

  var btnSave = document.getElementById('btn-story-save');
  if (btnSave) {
    btnSave.onclick = function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      saveProject();
    };
    btnSave.addEventListener('touchend', function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      saveProject();
    }, { passive: false });
  }

  var btnExport = document.getElementById('btn-story-export');
  if (btnExport) {
    btnExport.onclick = function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (typeof openExportModal === 'function') openExportModal();
    };
    btnExport.addEventListener('touchend', function(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (typeof openExportModal === 'function') openExportModal();
    }, { passive: false });
  }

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
    var stickerJson = e.dataTransfer.getData("application/json");
    if (stickerJson) {
      try {
        var stickerData = JSON.parse(stickerJson);
        if (stickerData && (stickerData.src || stickerData.fallbackSrc || stickerData.dataUrl)) {
          var hr = hostRect();
          var pos = {
            x: (e.clientX - hr.left - stage.x()) / stage.scaleX(),
            y: (e.clientY - hr.top - stage.y()) / stage.scaleY(),
          };
          addStickerNode(stickerData, pos);
          return;
        }
      } catch (err) {}
    }
    var file = e.dataTransfer.files[0];
    if (!file) return;
    // Dropped videos route through the same background/floating prompt as the
    // file picker; the drop point is irrelevant for a background plate.
    if (file.type.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name || "")) {
      openVideoModePrompt(file);
      return;
    }
    if (!file.type.startsWith("image/")) return;
    var hr = hostRect();
    var pos = {
      x: (e.clientX - hr.left - stage.x()) / stage.scaleX(),
      y: (e.clientY - hr.top - stage.y()) / stage.scaleY(),
    };
    addImageFromFile(file, pos);
  });

  // ---------- boot ----------

  applyCanvasSize(canvasW, canvasH);
  setRatioButtons();
  evaluateMobileStoryPosture();
  fitStage();
  updateContextualShelf();
  setDockSide(readStoredDockSide(), false);
  setDockCollapsed(false);
  hideZOrderChips();
  updateExportDurationHint();
  if (brushSizeLabel) brushSizeLabel.textContent = String(activeBrushSize);
  setActiveColor(activeColor);
  setActiveOpacity(activeOpacity);
  setBrushStyle("standard");
  renderRecentColors();
  initBabaDrawerTab();
  var urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("new") === "true") {
    try { localStorage.removeItem(AUTOSAVE_KEY); } catch (e) {}
  }
  if (projectId) loadProject();
  else restoreAutosaveDraft();
  seedHistory();
  window.addEventListener("beforeunload", writeAutosaveDraft);
})();
