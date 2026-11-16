// Image effects, filters (brightness, contrast, blur, grayscale), and custom filter gallery

import { refs, byId } from "./dom.js";
import { state, clamp } from "./state.js";
import { pushHistory } from "./history.js";

export function registerCustomKonvaFilters() {
  if (typeof window === "undefined" || !window.Konva) return;
  if (!window.Konva.Filters) window.Konva.Filters = {};

  // 1. Kaleidoscope: mirrors top-left quadrant symmetrically into TR, BL, BR
  if (!window.Konva.Filters.Kaleidoscope) {
    window.Konva.Filters.Kaleidoscope = function (imageData) {
      const w = imageData.width;
      const h = imageData.height;
      const d = imageData.data;
      const halfW = Math.floor(w / 2);
      const halfH = Math.floor(h / 2);

      for (let y = 0; y < halfH; y++) {
        const oppY = h - 1 - y;
        for (let x = 0; x < halfW; x++) {
          const oppX = w - 1 - x;
          const iTL = (y * w + x) * 4;
          const r = d[iTL];
          const g = d[iTL + 1];
          const b = d[iTL + 2];
          const a = d[iTL + 3];

          // Top-right
          const iTR = (y * w + oppX) * 4;
          d[iTR] = r; d[iTR + 1] = g; d[iTR + 2] = b; d[iTR + 3] = a;

          // Bottom-left
          const iBL = (oppY * w + x) * 4;
          d[iBL] = r; d[iBL + 1] = g; d[iBL + 2] = b; d[iBL + 3] = a;

          // Bottom-right
          const iBR = (oppY * w + oppX) * 4;
          d[iBR] = r; d[iBR + 1] = g; d[iBR + 2] = b; d[iBR + 3] = a;
        }
      }
    };
  }

  // 2. CyberNeon: boosts contrast and shifts RGB towards vibrant magenta/cyan highlights
  if (!window.Konva.Filters.CyberNeon) {
    window.Konva.Filters.CyberNeon = function (imageData) {
      const d = imageData.data;
      const len = d.length;
      for (let i = 0; i < len; i += 4) {
        let r = (d[i] - 128) * 1.35 + 128;
        let g = (d[i + 1] - 128) * 1.35 + 128;
        let b = (d[i + 2] - 128) * 1.35 + 128;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 110) {
          r = Math.min(255, r * 1.25);
          b = Math.min(255, b * 1.35 + 20);
          g = Math.min(255, g * 0.9);
        } else {
          r = Math.max(0, r * 0.8 + 15);
          g = Math.max(0, g * 0.7);
          b = Math.max(0, b * 1.1 + 25);
        }
        d[i] = r < 0 ? 0 : (r > 255 ? 255 : r);
        d[i + 1] = g < 0 ? 0 : (g > 255 ? 255 : g);
        d[i + 2] = b < 0 ? 0 : (b > 255 ? 255 : b);
      }
    };
  }

  // 3. RetroVHS: warm golden/magenta analog tint with subtle scanline modulation
  if (!window.Konva.Filters.RetroVHS) {
    window.Konva.Filters.RetroVHS = function (imageData) {
      const w = imageData.width;
      const h = imageData.height;
      const d = imageData.data;
      for (let y = 0; y < h; y++) {
        const scanline = (y % 3 === 0) ? 0.85 : 1.0;
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          d[idx] = Math.min(255, (d[idx] * 1.15 + 15) * scanline);
          d[idx + 1] = Math.min(255, (d[idx + 1] * 0.95 + 5) * scanline);
          d[idx + 2] = Math.min(255, (d[idx + 2] * 0.8) * scanline);
        }
      }
    };
  }

  // 4. Duotone: deep violet-to-fuchsia/cyan luminance ramp
  if (!window.Konva.Filters.Duotone) {
    window.Konva.Filters.Duotone = function (imageData) {
      const d = imageData.data;
      const len = d.length;
      for (let i = 0; i < len; i += 4) {
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        if (lum < 0.5) {
          const t = lum * 2;
          d[i] = 30 + t * (236 - 30);
          d[i + 1] = 8 + t * (72 - 8);
          d[i + 2] = 60 + t * (153 - 60);
        } else {
          const t = (lum - 0.5) * 2;
          d[i] = 236 + t * (34 - 236);
          d[i + 1] = 72 + t * (211 - 72);
          d[i + 2] = 153 + t * (238 - 153);
        }
      }
    };
  }

  // 5. Psychedelic: high-saturation channel rotation / solarized color inversion
  if (!window.Konva.Filters.Psychedelic) {
    window.Konva.Filters.Psychedelic = function (imageData) {
      const d = imageData.data;
      const len = d.length;
      for (let i = 0; i < len; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        const nr = (g > 128) ? 255 - g : g * 2;
        const ng = (b > 128) ? 255 - b : b * 2;
        const nb = (r > 128) ? 255 - r : r * 2;
        d[i] = nr < 0 ? 0 : (nr > 255 ? 255 : nr);
        d[i + 1] = ng < 0 ? 0 : (ng > 255 ? 255 : ng);
        d[i + 2] = nb < 0 ? 0 : (nb > 255 ? 255 : nb);
      }
    };
  }
}

export function isFilterableEntry(entry) {
  if (!entry) return false;
  return entry.type === "image" || entry.type === "gif" || entry.type === "video" ||
    entry.type === "sticker" || !!entry.isBackground || (entry.node && typeof entry.node.filters === "function");
}

export function selectedImageEntry() {
  if (state.selectedFilterEntry && isFilterableEntry(state.selectedFilterEntry)) {
    return state.selectedFilterEntry;
  }
  if (!state.selectedId) return null;
  const e = state.layerMap.get(state.selectedId);
  if (!e || !isFilterableEntry(e)) return null;
  return e;
}

export function hideEffectsToolbar() {
  if (refs.effectsToolbar) refs.effectsToolbar.hidden = true;
  state.selectedFilterEntry = null;
}

export function hasFilter(node, filter) {
  const flt = (node && typeof node.filters === "function" && node.filters()) || [];
  return flt.indexOf(filter) !== -1;
}

export function updateFilterPresetButtons(activePreset) {
  const current = activePreset || "none";
  document.querySelectorAll("[data-filter-preset]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filterPreset === current);
  });
}

export function showEffectsToolbar(entry) {
  if (!refs.effectsToolbar) return;
  const target = entry || selectedImageEntry();
  if (!target || !isFilterableEntry(target)) {
    hideEffectsToolbar();
    return;
  }
  state.selectedFilterEntry = target;
  const node = target.node;
  if (node) {
    if (refs.efBrightness && typeof node.brightness === "function") {
      refs.efBrightness.value = Math.round((node.brightness() || 0) * 100);
      if (refs.efBrightnessLabel) refs.efBrightnessLabel.textContent = refs.efBrightness.value;
    }
    if (refs.efContrast && typeof node.contrast === "function") {
      refs.efContrast.value = Math.round(node.contrast() || 0);
      if (refs.efContrastLabel) refs.efContrastLabel.textContent = refs.efContrast.value;
    }
    if (refs.efBlur && typeof node.blurRadius === "function") {
      refs.efBlur.value = Math.round(node.blurRadius() || 0);
      if (refs.efBlurLabel) refs.efBlurLabel.textContent = refs.efBlur.value;
    }
    if (refs.efGrayscale) {
      refs.efGrayscale.checked = window.Konva && window.Konva.Filters && hasFilter(node, window.Konva.Filters.Grayscale);
    }
    if (refs.efBlend && typeof node.globalCompositeOperation === "function") {
      refs.efBlend.value = node.globalCompositeOperation() || "source-over";
    }
  }
  updateFilterPresetButtons(target.filterPreset || "none");
  refs.effectsToolbar.hidden = false;
}

export function imageFiltersFromControls() {
  const flt = [];
  if (!window.Konva || !window.Konva.Filters) return flt;
  if (refs.efBrightness) {
    const b = parseInt(refs.efBrightness.value, 10) / 100;
    if (b !== 0 && window.Konva.Filters.Brighten) flt.push(window.Konva.Filters.Brighten);
  }
  if (refs.efContrast) {
    const c = parseInt(refs.efContrast.value, 10);
    if (c !== 0 && window.Konva.Filters.Contrast) flt.push(window.Konva.Filters.Contrast);
  }
  if (refs.efBlur) {
    const blur = parseInt(refs.efBlur.value, 10);
    if (blur > 0 && window.Konva.Filters.Blur) flt.push(window.Konva.Filters.Blur);
  }
  if (refs.efGrayscale && refs.efGrayscale.checked && window.Konva.Filters.Grayscale) {
    flt.push(window.Konva.Filters.Grayscale);
  }
  return flt;
}

export function applyFilterPreset(entry, presetName, recordHistory = true) {
  const target = entry || selectedImageEntry();
  if (!target || !target.node) return;
  const node = target.node;
  target.filterPreset = presetName || "none";

  registerCustomKonvaFilters();
  const flt = imageFiltersFromControls();

  if (window.Konva && window.Konva.Filters) {
    if (target.filterPreset === "kaleidoscope" && window.Konva.Filters.Kaleidoscope) {
      flt.push(window.Konva.Filters.Kaleidoscope);
    } else if (target.filterPreset === "cyber" && window.Konva.Filters.CyberNeon) {
      flt.push(window.Konva.Filters.CyberNeon);
    } else if (target.filterPreset === "vhs" && window.Konva.Filters.RetroVHS) {
      flt.push(window.Konva.Filters.RetroVHS);
    } else if (target.filterPreset === "duotone" && window.Konva.Filters.Duotone) {
      flt.push(window.Konva.Filters.Duotone);
    } else if (target.filterPreset === "psychedelic" && window.Konva.Filters.Psychedelic) {
      flt.push(window.Konva.Filters.Psychedelic);
    }
  }

  if (typeof node.filters === "function") {
    node.filters(flt);
  }
  if (flt.length) {
    try { node.cache(); } catch (_) {}
  } else {
    try { node.clearCache(); } catch (_) {}
  }

  if (state.layer) state.layer.batchDraw();
  if (state.stage) state.stage.batchDraw();
  updateFilterPresetButtons(target.filterPreset);

  if (recordHistory) {
    pushHistory();
  }
}

export function applyImageEffects() {
  const entry = selectedImageEntry();
  if (!entry || !entry.node) return;
  const node = entry.node;
  registerCustomKonvaFilters();
  const filters = imageFiltersFromControls();

  if (entry.filterPreset && window.Konva && window.Konva.Filters) {
    if (entry.filterPreset === "kaleidoscope" && window.Konva.Filters.Kaleidoscope) {
      filters.push(window.Konva.Filters.Kaleidoscope);
    } else if (entry.filterPreset === "cyber" && window.Konva.Filters.CyberNeon) {
      filters.push(window.Konva.Filters.CyberNeon);
    } else if (entry.filterPreset === "vhs" && window.Konva.Filters.RetroVHS) {
      filters.push(window.Konva.Filters.RetroVHS);
    } else if (entry.filterPreset === "duotone" && window.Konva.Filters.Duotone) {
      filters.push(window.Konva.Filters.Duotone);
    } else if (entry.filterPreset === "psychedelic" && window.Konva.Filters.Psychedelic) {
      filters.push(window.Konva.Filters.Psychedelic);
    }
  }

  const brightness = refs.efBrightness ? clamp(parseInt(refs.efBrightness.value, 10) || 0, -100, 100) / 100 : 0;
  const contrast = refs.efContrast ? clamp(parseInt(refs.efContrast.value, 10) || 0, -100, 100) : 0;
  const blur = refs.efBlur ? clamp(parseInt(refs.efBlur.value, 10) || 0, 0, 30) : 0;

  if (typeof node.filters === "function") node.filters(filters);
  if (typeof node.brightness === "function") node.brightness(brightness);
  if (typeof node.contrast === "function") node.contrast(contrast);
  if (typeof node.blurRadius === "function") node.blurRadius(blur);
  if (refs.efBlend && refs.efBlend.value && typeof node.globalCompositeOperation === "function") {
    node.globalCompositeOperation(refs.efBlend.value);
  }
  if (filters.length) {
    try { node.cache(); } catch (_) {}
  } else {
    try { node.clearCache(); } catch (_) {}
  }
  if (state.layer) state.layer.batchDraw();
  if (state.stage) state.stage.batchDraw();
}

export function applyImageEffectAttrs(node, a) {
  if (!window.Konva || !window.Konva.Filters || !node) return;
  registerCustomKonvaFilters();
  const flt = [];
  if (a.brightness !== undefined && a.brightness !== 0 && window.Konva.Filters.Brighten) {
    flt.push(window.Konva.Filters.Brighten);
  }
  if (a.contrast && window.Konva.Filters.Contrast) flt.push(window.Konva.Filters.Contrast);
  if (a.blurRadius && window.Konva.Filters.Blur) flt.push(window.Konva.Filters.Blur);
  if (a.grayscale && window.Konva.Filters.Grayscale) flt.push(window.Konva.Filters.Grayscale);

  if (a.filterPreset) {
    if (a.filterPreset === "kaleidoscope" && window.Konva.Filters.Kaleidoscope) {
      flt.push(window.Konva.Filters.Kaleidoscope);
    } else if (a.filterPreset === "cyber" && window.Konva.Filters.CyberNeon) {
      flt.push(window.Konva.Filters.CyberNeon);
    } else if (a.filterPreset === "vhs" && window.Konva.Filters.RetroVHS) {
      flt.push(window.Konva.Filters.RetroVHS);
    } else if (a.filterPreset === "duotone" && window.Konva.Filters.Duotone) {
      flt.push(window.Konva.Filters.Duotone);
    } else if (a.filterPreset === "psychedelic" && window.Konva.Filters.Psychedelic) {
      flt.push(window.Konva.Filters.Psychedelic);
    }
  }

  if (typeof node.filters === "function") node.filters(flt);
  if (a.brightness !== undefined && typeof node.brightness === "function") node.brightness(a.brightness);
  if (a.contrast !== undefined && typeof node.contrast === "function") node.contrast(a.contrast);
  if (a.blurRadius !== undefined && typeof node.blurRadius === "function") node.blurRadius(a.blurRadius);
  if (a.globalCompositeOperation && typeof node.globalCompositeOperation === "function") {
    node.globalCompositeOperation(a.globalCompositeOperation);
  }
  if (flt.length) {
    try { node.cache(); } catch (_) {}
  }
}

export function initEffectsToolbar() {
  registerCustomKonvaFilters();

  document.querySelectorAll("[data-filter-preset]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const preset = btn.dataset.filterPreset;
      applyFilterPreset(selectedImageEntry(), preset, true);
    });
  });

  const closeBtn = refs.btnCloseEffectsToolbar || byId("btn-close-effects-toolbar");
  if (closeBtn) {
    closeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideEffectsToolbar();
    });
  }

  const mediaFiltersBtn = refs.btnMediaOpenFilters || byId("btn-media-open-filters");
  if (mediaFiltersBtn) {
    mediaFiltersBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const entry = selectedImageEntry();
      if (entry) showEffectsToolbar(entry);
    });
  }

  const videoFiltersBtn = refs.btnVideoOpenFilters || byId("btn-video-open-filters");
  if (videoFiltersBtn) {
    videoFiltersBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const entry = selectedImageEntry();
      if (entry) showEffectsToolbar(entry);
    });
  }
}
