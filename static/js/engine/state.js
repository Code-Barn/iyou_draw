// Central deterministic state store and studio constants

export const PRESETS = { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] };

export const FONTS = {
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

export const PILL_PAD_X = 18;
export const PILL_PAD_Y = 10;
export const HISTORY_DEPTH = 30;
export const AUTOSAVE_KEY = "iyou_draw_autosave_draft";

export const TEXT_ATTRS = [
  "text", "fontSize", "fontFamily", "fontStyle", "fontVariant", "fill",
  "align", "stroke", "strokeWidth", "lineHeight", "letterSpacing",
  "padding", "wrap", "width", "opacity",
  "shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY"
];

export const SHAPE_STYLES = {
  fill: "#4f8cff",
  stroke: "#ffffff",
  strokeWidth: 2,
  shadowColor: "#000000",
  shadowOpacity: 0.35,
  shadowBlur: 12,
  shadowOffsetX: 0,
  shadowOffsetY: 4,
};

export const SHAPE_NAMES = {
  rect: "Rectangle",
  circle: "Circle",
  star: "Star",
  line: "Line",
  arrow: "Arrow",
  bubble: "Speech Bubble"
};

export const shapeIcons = {
  rect: "▭",
  circle: "●",
  star: "★",
  line: "╱",
  arrow: "→",
  bubble: "💬"
};

export const BUBBLE_PATH =
  "M16 4 L106 4 Q118 4 118 16 L118 56 Q118 68 106 68 L44 68 " +
  "L30 84 L36 68 L16 68 Q4 68 4 56 L4 16 Q4 4 16 4 Z";

export const STICKERS = {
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

export const DEFAULT_PALETTE = [
  "#ffffff", "#000000", "#ef4444", "#f97316", "#eab308",
  "#22c55e", "#06b6d4", "#3b82f6", "#a855f7", "#ec4899"
];

export const state = {
  projectId: null,
  projectTitle: "Untitled Collage",
  canvasW: 1080,
  canvasH: 1920,
  aspectRatio: "9:16",
  SESSION_DID: "",
  stage: null,
  layer: null,
  transformer: null,
  uidCounter: 1,
  layerMap: new Map(),
  layers: [],
  selectedId: null,
  tool: "select",
  activeColor: "#d946ef",
  activeBrushSize: 5,
  activeBrushStyle: "standard",
  activeOpacity: 1,
  activeEraserSize: 24,
  activeEraserOpacity: 1.0,
  lastHue: 0,
  activeFontFamily: "Inter, sans-serif",
  recentColors: [],
  backgroundFill: null,
  backgroundNode: null,
  drawing: false,
  drawingLine: null,
  drawingRainbow: null,
  gifs: new Map(),
  videos: new Map(),
  blossomPending: [],
  rafId: null,
  resizeRaf: null,
  historyStates: [],
  historyIndex: -1,
  recording: true,
  videoRecording: false,
  clipboardNode: null,
  isSpaceDown: false,
  isPanning: false,
  panStartX: 0,
  panStartY: 0,
  touchState: { active: false, dist: 0, midX: 0, midY: 0 },

  // Deterministic state machine flags replacing fragile timestamp/setTimeout races:
  gestureState: "idle", // 'idle' | 'drawing' | 'panning' | 'pinching' | 'dragging-node'
  gestureJustFinished: false,
  drawerJustDismissed: false,

  // Transformer underdraw tap-cycling tracking:
  transformerDownPos: null,
  transformerDownStagePos: null,
  selectedFilterEntry: null,

  pendingVideoFile: null,
  currentForgeData: null,
  zOrderRafId: null,
  shapesCloseTimer: null,

  appState: {
    activeColor: "#d946ef",
    brushSize: 5,
    brushStyle: "standard",
    lastHue: 0,
    activeFontFamily: "Inter, sans-serif"
  }
};

export function initStudioStateFromDOM() {
  if (typeof document === "undefined" || !document.body) return;
  const ds = document.body.dataset;
  if (ds.projectId) state.projectId = ds.projectId;
  if (ds.projectTitle) state.projectTitle = ds.projectTitle;
  if (ds.projectWidth) state.canvasW = parseInt(ds.projectWidth, 10) || 1080;
  if (ds.projectHeight) state.canvasH = parseInt(ds.projectHeight, 10) || 1920;
  if (ds.projectRatio) state.aspectRatio = ds.projectRatio;
  if (ds.sessionDid) state.SESSION_DID = ds.sessionDid.trim();
}

export function uid() {
  return "node-" + state.uidCounter++;
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

export function ratioLabel(w, h) {
  const g = gcd(w, h);
  return (w / g) + ":" + (h / g);
}

export function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex(r, g, b) {
  const to2 = (n) => {
    const s = Math.max(0, Math.min(255, Math.round(n))).toString(16);
    return s.length === 1 ? "0" + s : s;
  };
  return "#" + to2(r) + to2(g) + to2(b);
}
