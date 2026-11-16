// Typography engine, text styling, and inline DOM editor

import { refs } from "./dom.js";
import { state, FONTS, PILL_PAD_X, PILL_PAD_Y, TEXT_ATTRS } from "./state.js";
import { hostRect } from "./viewport.js";
import { addEntry, renderLayers, wireHistoryEvents } from "./layers.js";
import { selectNode } from "./transformer.js";
import { hideShapeToolbar } from "./shapes.js";
import { pushHistory } from "./history.js";

export function entryText(entry) {
  return entry.textNode || entry.node;
}

export function createTextNode(a) {
  const rawFont = a.fontFamily || (state.appState && state.appState.activeFontFamily) || FONTS.sans;
  const resolvedFont = FONTS[rawFont] || rawFont;
  const text = new window.Konva.Text({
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

  const group = new window.Konva.Group({
    x: a.x || 0,
    y: a.y || 0,
    rotation: a.rotation,
    scaleX: a.scaleX,
    scaleY: a.scaleY,
    opacity: a.opacity,
    draggable: true
  });
  const rect = new window.Konva.Rect({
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

export function layoutPill(node) {
  if (!node || !node.pillRect) return;
  const text = node.textNode;
  const rect = node.pillRect;
  const m = text.getClientRect();
  const w = m.width || text.width() || 20;
  const h = m.height || (text.fontSize() || 20);
  rect.width(w + PILL_PAD_X * 2);
  rect.height(h + PILL_PAD_Y * 2);
  rect.cornerRadius(Math.min(rect.height() / 2, 32));
}

export function startTextEdit(entry) {
  const node = entryText(entry);
  const pos = node.getAbsolutePosition();
  const scale = state.stage.scaleX();
  const hr = hostRect();
  const screenX = hr.left + pos.x;
  const screenY = hr.top + pos.y;
  const textW = node.width() || node.getClientRect().width || 200;

  const textarea = document.createElement("textarea");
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

  const doneBtn = document.createElement("button");
  doneBtn.id = "btn-text-done";
  doneBtn.type = "button";
  doneBtn.textContent = "✓ Done";
  document.body.appendChild(doneBtn);

  function positionDoneBtn() {
    const rect = textarea.getBoundingClientRect();
    const btnW = doneBtn.offsetWidth || 70;
    const btnH = doneBtn.offsetHeight || 26;
    const left = rect.right - btnW;
    let top = rect.top - btnH - 8;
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
    if (state.layer) state.layer.batchDraw();
    positionDoneBtn();
  }

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    node.text(textarea.value.replace(/\n$/, ""));
    layoutPill(entry.node);
    if (textarea.parentNode) textarea.remove();
    if (doneBtn.parentNode) doneBtn.remove();
    window.removeEventListener("keydown", onKey);
    selectNode(entry.id);
    if (state.layer) state.layer.batchDraw();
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

  doneBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  doneBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    textarea.blur();
    finish();
  });

  textarea.addEventListener("input", updateText);
  textarea.addEventListener("blur", () => {
    setTimeout(finish, 100);
  });
  window.addEventListener("keydown", onKey);
}

export function makeEditableText(initialText, x, y) {
  const node = createTextNode({
    x: x,
    y: y,
    text: initialText,
    fontSize: 64,
    fontFamily: (state.appState && state.appState.activeFontFamily) || FONTS.sans,
    fill: "#ffffff"
  });
  state.layer.add(node);
  const entry = addEntry("text", "Text", node, { textNode: node.textNode || node, background: null });
  entry.lockAspectRatio = false;
  startTextEdit(entry);
  selectNode(entry.id);
  return entry;
}

export function addTextTool() {
  const c = state.stage.getSize();
  makeEditableText("Double-click to edit", c.width / 2 - 180, c.height / 2 - 40);
}

export function selectedTextEntry() {
  if (!state.selectedId) return null;
  const e = state.layerMap.get(state.selectedId);
  if (!e || e.type !== "text") return null;
  return e;
}

export function normalizeColor(c, fallback) {
  if (typeof c === "string" && c.charAt(0) === "#" && (c.length === 4 || c.length === 7)) return c;
  return fallback || "#000000";
}

export function fontKeyFor(family) {
  for (const k in FONTS) {
    if (FONTS[k] === family) return k;
  }
  return "sans";
}

export function syncFontFamilySelect(family) {
  const textFontFamily = refs.textFontFamily;
  if (!textFontFamily) return;
  if (!family) {
    textFontFamily.value = "Inter, sans-serif";
    return;
  }
  for (let i = 0; i < textFontFamily.options.length; i++) {
    if (textFontFamily.options[i].value === family) {
      textFontFamily.value = family;
      return;
    }
  }
  const famLower = family.toLowerCase().replace(/['"\s]/g, "");
  for (let j = 0; j < textFontFamily.options.length; j++) {
    const optLower = textFontFamily.options[j].value.toLowerCase().replace(/['"\s]/g, "");
    if (optLower === famLower) {
      textFontFamily.value = textFontFamily.options[j].value;
      return;
    }
  }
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

export function hideTextToolbar() {
  if (refs.textToolbar) refs.textToolbar.hidden = true;
}

export function showTextToolbar(entry) {
  if (!refs.textToolbar) return;
  if (!entry || entry.type !== "text") {
    hideTextToolbar();
    return;
  }
  const text = entryText(entry);
  const bg = entry.node.pillRect ? (entry.background || {}) : null;
  const currentFont = text.fontFamily() || FONTS.sans;
  state.appState.activeFontFamily = currentFont;
  syncFontFamilySelect(currentFont);
  if (refs.ttFont && refs.ttFont !== refs.textFontFamily) {
    refs.ttFont.value = fontKeyFor(currentFont);
  }
  refs.ttSizeRange.value = text.fontSize() || 64;
  refs.ttSizeNum.value = text.fontSize() || 64;
  refs.ttFill.value = normalizeColor(text.fill(), "#ffffff");
  refs.ttStroke.value = normalizeColor(text.stroke(), "#000000");
  refs.ttStrokeWidth.value = text.strokeWidth() || 0;
  refs.ttPill.checked = !!bg;
  refs.ttPillColor.value = bg && bg.fill ? normalizeColor(bg.fill, "#4f8cff") : "#4f8cff";
  refs.ttShadow.checked = !!(text.shadowBlur() || text.shadowOffsetX() || text.shadowOffsetY());
  refs.ttShadowX.value = text.shadowOffsetX() || 0;
  refs.ttShadowY.value = text.shadowOffsetY() || 0;
  refs.ttShadowBlur.value = text.shadowBlur() || 0;
  refs.ttShadowColor.value = normalizeColor(text.shadowColor(), "#000000");
  refs.ttShadowControls.hidden = !refs.ttShadow.checked;
  refs.textToolbar.hidden = false;
}

export function applyTextStyle(changes) {
  const entry = selectedTextEntry();
  if (!entry) return;
  const text = entryText(entry);
  TEXT_ATTRS.forEach((k) => {
    if (k in changes && text[k]) text[k](changes[k]);
  });
  if ("fontFamily" in changes) {
    state.appState.activeFontFamily = changes.fontFamily;
    syncFontFamilySelect(changes.fontFamily);
  }
  if (entry.node.pillRect) {
    const bg = entry.background || { fill: "#4f8cff" };
    if ("bgFill" in changes) bg.fill = changes.bgFill;
    ["shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY"].forEach((k) => {
      if (k in changes && entry.node.pillRect[k]) entry.node.pillRect[k](changes[k]);
    });
    entry.node.pillRect.fill(bg.fill);
    layoutPill(entry.node);
  }
  if (state.stage) state.stage.batchDraw();
  if (state.layer) state.layer.batchDraw();
}

export function enablePill(entry) {
  if (!entry || entry.node.pillRect) return;
  const text = entry.node;
  const group = new window.Konva.Group({
    x: text.x(),
    y: text.y(),
    rotation: text.rotation(),
    scaleX: text.scaleX(),
    scaleY: text.scaleY(),
    opacity: text.opacity(),
    draggable: true
  });
  const bg = { fill: "#4f8cff" };
  const rect = new window.Konva.Rect({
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
  state.layer.add(group);
  group.id(entry.id);
  group.textNode = text;
  group.pillRect = rect;
  entry.node = group;
  entry.background = bg;
  state.layerMap.set(entry.id, entry);
  state.layers.forEach((e) => { if (e.id === entry.id) e.node = group; });
  wireHistoryEvents(group);
  layoutPill(group);
  if (state.transformer) state.transformer.attachTo(group);
  state.layer.batchDraw();
  renderLayers();
}

export function disablePill(entry) {
  if (!entry || !entry.node.pillRect) return;
  const group = entry.node;
  const text = entry.textNode;
  const node = createTextNode({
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
  state.layer.add(node);
  group.destroy();
  entry.node = node;
  entry.textNode = node;
  entry.background = null;
  state.layerMap.set(entry.id, entry);
  state.layers.forEach((e) => { if (e.id === entry.id) e.node = node; });
  wireHistoryEvents(node);
  if (state.transformer) state.transformer.attachTo(node);
  state.layer.batchDraw();
  renderLayers();
}
