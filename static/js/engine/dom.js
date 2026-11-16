// DOM query helpers and structured element registry

export function byId(id) {
  return document.getElementById(id);
}

export function qs(selector, parent = document) {
  return parent ? parent.querySelector(selector) : null;
}

export function qsa(selector, parent = document) {
  return parent ? Array.from(parent.querySelectorAll(selector)) : [];
}

export function on(el, evt, fn, opts) {
  if (el) {
    el.addEventListener(evt, fn, opts);
  }
}

let _refs = null;

export function getStudioRefs() {
  if (_refs) return _refs;

  const body = document.body;
  const host = byId("canvas-host");
  const workspace = byId("workspace");
  const layerList = byId("layer-list");
  const layerCount = byId("layer-count");
  const layerCountDrawer = byId("layer-count-drawer");
  const layersPanel = byId("layers-panel");
  const layersScrim = byId("layers-scrim");
  const btnCloseLayers = byId("btn-close-layers");
  const layersEmpty = byId("layers-empty");
  const titleInput = byId("project-title");
  const saveStatus = byId("save-status");
  const zoomLabel = byId("zoom-label");
  const fileInput = byId("file-input");
  const ratioGroup = byId("ratio-group");
  const customW = byId("custom-w");
  const customH = byId("custom-h");
  const undoBtn = byId("btn-undo");
  const redoBtn = byId("btn-redo");
  const textToolbar = byId("text-toolbar");
  const textFontFamily = byId("text-font-family") || byId("tt-font-family");
  const ttFont = textFontFamily;
  const ttSizeRange = byId("tt-size-range");
  const ttSizeNum = byId("tt-size-num");
  const ttFill = byId("tt-fill");
  const ttStroke = byId("tt-stroke");
  const ttStrokeWidth = byId("tt-stroke-width");
  const ttPill = byId("tt-pill");
  const ttPillColor = byId("tt-pill-color");
  const shapeToolbar = byId("shape-toolbar");
  const stFill = byId("st-fill");
  const stStroke = byId("st-stroke");
  const stStrokeWidth = byId("st-stroke-width");
  const shapesPanel = byId("shapes-panel");
  const toolSelect = byId("tool-select");
  const toolBrush = byId("tool-brush");
  const toolEraser = byId("tool-eraser");
  const toolText = byId("tool-text");
  const toolShapes = byId("tool-shapes");
  const toolBucket = byId("tool-bucket");
  const toolEyedropper = byId("tool-eyedropper");
  const toolUpload = byId("tool-upload");
  const toolStickers = byId("tool-stickers");
  const contextualShelf = byId("contextual-tool-shelf");
  const brushToolbar = byId("brush-toolbar");
  const brushSizeInput = byId("brush-size");
  const brushSizeLabel = byId("brush-size-label");
  const brushStyleGroup = byId("brush-style-group");
  const brushSizeWrap = byId("brush-size-wrap");
  const qpAdjustRow = byId("qp-adjust-row");
  const eraserToolbar = byId("eraser-toolbar");
  const eraserSizeInput = byId("eraser-size");
  const eraserSizeLabel = byId("eraser-size-label");
  const eraserOpacityInput = byId("eraser-opacity");
  const eraserOpacityLabel = byId("eraser-opacity-label");
  const toolColorPip = byId("tool-color-pip");
  const globalNativeColorPicker = byId("global-native-color-picker");
  const opacityInput = byId("opacity");
  const opacityLabel = byId("opacity-label");
  const babaPanel = byId("baba-panel");
  const babaCloseBtn = byId("baba-close") || byId("btn-close-baba");
  const btnCloseBaba = babaCloseBtn;
  const shapesCloseBtn = byId("shapes-close") || qs(".shapes-close");
  const babaCatalogGrid = byId("baba-catalog-grid");
  const babaVaultGrid = byId("baba-vault-grid");
  const babaDrawerGrid = byId("baba-drawer-grid");
  const babaDrawerTabBtn = byId("baba-tab-drawer");
  const babaVolumesTabBtn = byId("baba-tab-volumes");
  const babaVolumesContainer = byId("baba-volumes-container");
  const babaVolumesList = byId("baba-volumes-list");
  const babaFileInput = byId("baba-file-input");
  const babaCatalogTab = byId("baba-catalog-tab");
  const babaVaultTab = byId("baba-vault-tab");
  const ttShadow = byId("tt-shadow");
  const ttShadowX = byId("tt-shadow-x");
  const ttShadowY = byId("tt-shadow-y");
  const ttShadowBlur = byId("tt-shadow-blur");
  const ttShadowColor = byId("tt-shadow-color");
  const ttShadowControls = byId("tt-shadow-controls");
  const exportBadge = byId("export-badge");
  const exportModal = byId("export-modal");
  const btnOpenExport = byId("btn-open-export");
  const btnCloseExport = byId("btn-close-export");
  const btnShareLink = byId("btn-share-link");
  const btnToggleLayers = byId("btn-toggle-layers");
  const aspectSelect = byId("aspect-select");
  const btnNip94 = byId("btn-nip94");
  const nip94Modal = byId("nip94-modal");
  const nip94Json = byId("nip94-json");
  const nip94Copy = byId("nip94-copy");
  const nip94Close = byId("nip94-close");
  const effectsToolbar = byId("effects-toolbar");
  const efBrightness = byId("ef-brightness");
  const efBrightnessLabel = byId("ef-brightness-label");
  const efContrast = byId("ef-contrast");
  const efContrastLabel = byId("ef-contrast-label");
  const efBlur = byId("ef-blur");
  const efBlurLabel = byId("ef-blur-label");
  const efGrayscale = byId("ef-grayscale");
  const efBlend = byId("ef-blend");
  const videoToolbar = byId("video-toolbar");
  const vtPlay = byId("vt-play");
  const vtMute = byId("vt-mute");
  const vtReplace = byId("vt-replace");
  const videoFileInput = byId("video-file-input");
  const toolVideo = byId("tool-video");
  const mediaMaskToolbar = byId("media-mask-toolbar");
  const btnDockCollapse = byId("btn-dock-collapse");
  const btnDockBubble = byId("btn-dock-bubble");
  const btnDockSide = byId("btn-dock-side");
  const dockSideIcon = byId("dock-side-icon");
  const dockCollapseIcon = byId("dock-collapse-icon");
  const zOrderChips = byId("selection-zorder-chips");
  const btnZOrderUp = byId("btn-zorder-up");
  const btnZOrderDown = byId("btn-zorder-down");
  const btnNodeLockRatio = byId("btn-node-lock-ratio");
  const lockRatioIcon = byId("lock-ratio-icon");
  const btnNodeMore = byId("btn-node-more");
  const selectionMoreActions = byId("selection-more-actions");
  const btnNodeMerge = byId("btn-node-merge");
  const btnNodeBakeSticker = byId("btn-node-bake-sticker");
  const btnNodeDelete = byId("btn-node-delete");
  const layerCycleToast = byId("layer-cycle-toast");
  const stickerForgeModal = byId("sticker-forge-modal");
  const btnCloseForgeModal = byId("btn-close-forge-modal");
  const forgePreviewImg = byId("forge-preview-img");
  const forgePreviewDims = byId("forge-preview-dims");
  const forgeStickerName = byId("forge-sticker-name");
  const btnForgeDownload = byId("btn-forge-download");
  const btnForgeVault = byId("btn-forge-vault");
  const videoModeModal = byId("video-mode-modal");
  const btnVideoBackground = byId("btn-video-background");
  const btnVideoFloating = byId("btn-video-floating");
  const btnCloseVideoMode = byId("btn-close-video-mode");
  const exportDurationSelect = byId("export-duration-select");
  const exportDurationHint = byId("export-duration-hint");
  const exportProgress = byId("export-progress");
  const exportProgressFill = byId("export-progress-fill");
  const storyModeHud = byId("story-mode-hud");
  const toolRail = byId("tool-rail");

  const btnStoryAudio = byId("btn-story-audio");
  const btnOpenAudio = byId("btn-open-audio");
  const audioBedPopover = byId("audio-bed-popover");
  const btnCloseAudioPopover = byId("btn-close-audio-popover");
  const audioBedFileInput = byId("audio-bed-file-input");
  const audioBedActiveBar = byId("audio-bed-active-bar");
  const btnAudioPreview = byId("btn-audio-preview");
  const audioBedTrackName = byId("audio-bed-track-name");
  const audioBedVolume = byId("audio-bed-volume");
  const btnAudioClear = byId("btn-audio-clear");
  const filterPresetStrip = byId("filter-preset-strip");
  const btnMediaOpenFilters = byId("btn-media-open-filters");
  const btnVideoOpenFilters = byId("btn-video-open-filters");
  const btnCloseEffectsToolbar = byId("btn-close-effects-toolbar");

  _refs = {
    body, host, workspace, layerList, layerCount, layerCountDrawer, layersPanel, layersScrim,
    btnCloseLayers, layersEmpty, titleInput, saveStatus, zoomLabel, fileInput, ratioGroup,
    customW, customH, undoBtn, redoBtn, textToolbar, textFontFamily, ttFont, ttSizeRange,
    ttSizeNum, ttFill, ttStroke, ttStrokeWidth, ttPill, ttPillColor, shapeToolbar, stFill,
    stStroke, stStrokeWidth, shapesPanel, toolSelect, toolBrush, toolEraser, toolText,
    toolShapes, toolBucket, toolEyedropper, toolUpload, toolStickers, contextualShelf,
    brushToolbar, brushSizeInput, brushSizeLabel, brushStyleGroup, brushSizeWrap, qpAdjustRow,
    eraserToolbar, eraserSizeInput, eraserSizeLabel, eraserOpacityInput, eraserOpacityLabel,
    toolColorPip, globalNativeColorPicker, opacityInput, opacityLabel, babaPanel, babaCloseBtn,
    btnCloseBaba, shapesCloseBtn, babaCatalogGrid, babaVaultGrid, babaDrawerGrid, babaDrawerTabBtn,
    babaVolumesTabBtn, babaVolumesContainer, babaVolumesList, babaFileInput, babaCatalogTab,
    babaVaultTab, ttShadow, ttShadowX, ttShadowY, ttShadowBlur, ttShadowColor, ttShadowControls,
    exportBadge, exportModal, btnOpenExport, btnCloseExport, btnShareLink, btnToggleLayers,
    aspectSelect, btnNip94, nip94Modal, nip94Json, nip94Copy, nip94Close, effectsToolbar,
    efBrightness, efBrightnessLabel, efContrast, efContrastLabel, efBlur, efBlurLabel,
    efGrayscale, efBlend, videoToolbar, vtPlay, vtMute, vtReplace, videoFileInput, toolVideo,
    mediaMaskToolbar, btnDockCollapse, btnDockBubble, btnDockSide, dockSideIcon, dockCollapseIcon,
    zOrderChips, btnZOrderUp, btnZOrderDown, btnNodeLockRatio, lockRatioIcon, btnNodeMore,
    selectionMoreActions, btnNodeMerge, btnNodeBakeSticker, btnNodeDelete, layerCycleToast,
    stickerForgeModal, btnCloseForgeModal, forgePreviewImg,
    forgePreviewDims, forgeStickerName, btnForgeDownload, btnForgeVault, videoModeModal,
    btnVideoBackground, btnVideoFloating, btnCloseVideoMode, exportDurationSelect, exportDurationHint,
    exportProgress, exportProgressFill, storyModeHud, toolRail,
    btnStoryAudio, btnOpenAudio, audioBedPopover, btnCloseAudioPopover, audioBedFileInput,
    audioBedActiveBar, btnAudioPreview, audioBedTrackName, audioBedVolume, btnAudioClear,
    filterPresetStrip, btnMediaOpenFilters, btnVideoOpenFilters, btnCloseEffectsToolbar
  };
  return _refs;
}

export const refs = new Proxy({}, {
  get(target, prop) {
    const r = getStudioRefs();
    return r[prop];
  }
});
