// Image effects, filters (brightness, contrast, blur, grayscale), and blend modes

import { refs } from "./dom.js";
import { state, clamp } from "./state.js";

export function selectedImageEntry() {
  if (!state.selectedId) return null;
  const e = state.layerMap.get(state.selectedId);
  if (!e || e.type !== "image") return null;
  return e;
}

export function hideEffectsToolbar() {
  if (refs.effectsToolbar) refs.effectsToolbar.hidden = true;
}

export function hasFilter(node, filter) {
  const flt = (node && typeof node.filters === "function" && node.filters()) || [];
  return flt.indexOf(filter) !== -1;
}

export function showEffectsToolbar(entry) {
  if (!refs.effectsToolbar) return;
  if (!entry || entry.type !== "image") {
    hideEffectsToolbar();
    return;
  }
  const node = entry.node;
  refs.efBrightness.value = Math.round((node.brightness() || 0) * 100);
  refs.efBrightnessLabel.textContent = refs.efBrightness.value;
  refs.efContrast.value = Math.round(node.contrast() || 0);
  refs.efContrastLabel.textContent = refs.efContrast.value;
  refs.efBlur.value = Math.round(node.blurRadius() || 0);
  refs.efBlurLabel.textContent = refs.efBlur.value;
  refs.efGrayscale.checked = window.Konva && window.Konva.Filters && hasFilter(node, window.Konva.Filters.Grayscale);
  refs.efBlend.value = node.globalCompositeOperation() || "source-over";
  refs.effectsToolbar.hidden = false;
}

export function imageFiltersFromControls() {
  const flt = [];
  if (!window.Konva || !window.Konva.Filters) return flt;
  const b = parseInt(refs.efBrightness.value, 10) / 100;
  const c = parseInt(refs.efContrast.value, 10);
  const blur = parseInt(refs.efBlur.value, 10);
  if (b !== 0) flt.push(window.Konva.Filters.Brighten);
  if (c !== 0) flt.push(window.Konva.Filters.Contrast);
  if (blur > 0) flt.push(window.Konva.Filters.Blur);
  if (refs.efGrayscale && refs.efGrayscale.checked) flt.push(window.Konva.Filters.Grayscale);
  return flt;
}

export function applyImageEffects() {
  const entry = selectedImageEntry();
  if (!entry) return;
  const node = entry.node;
  const filters = imageFiltersFromControls();
  const brightness = clamp(parseInt(refs.efBrightness.value, 10) || 0, -100, 100) / 100;
  const contrast = clamp(parseInt(refs.efContrast.value, 10) || 0, -100, 100);
  const blur = clamp(parseInt(refs.efBlur.value, 10) || 0, 0, 30);
  node.filters(filters);
  node.brightness(brightness);
  node.contrast(contrast);
  node.blurRadius(blur);
  if (refs.efBlend && refs.efBlend.value) node.globalCompositeOperation(refs.efBlend.value);
  if (filters.length) {
    node.cache();
  } else {
    node.clearCache();
  }
  if (state.layer) state.layer.batchDraw();
}

export function applyImageEffectAttrs(node, a) {
  const flt = [];
  if (!window.Konva || !window.Konva.Filters) return;
  if (a.brightness !== undefined && a.brightness !== 0) flt.push(window.Konva.Filters.Brighten);
  if (a.contrast) flt.push(window.Konva.Filters.Contrast);
  if (a.blurRadius) flt.push(window.Konva.Filters.Blur);
  if (a.grayscale) flt.push(window.Konva.Filters.Grayscale);
  node.filters(flt);
  if (a.brightness !== undefined) node.brightness(a.brightness);
  if (a.contrast !== undefined) node.contrast(a.contrast);
  if (a.blurRadius !== undefined) node.blurRadius(a.blurRadius);
  if (a.globalCompositeOperation) node.globalCompositeOperation(a.globalCompositeOperation);
  if (flt.length) node.cache();
}
