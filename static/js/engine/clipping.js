// Media shape clipping masks (circle, star, squircle) for image, video, sticker layers

import { refs } from "./dom.js";
import { state } from "./state.js";

export function applyLayerClipMask(entry, maskType) {
  if (!entry || !entry.node) return;
  entry.clipMask = maskType || "none";
  const node = entry.node;

  if (entry.clipMask === "none") {
    node.clipFunc(null);
  } else if (entry.clipMask === "circle") {
    node.clipFunc(function (ctx) {
      const w = node.width();
      const h = node.height();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2, false);
      ctx.closePath();
    });
  } else if (entry.clipMask === "squircle") {
    node.clipFunc(function (ctx) {
      const w = node.width();
      const h = node.height();
      const r = Math.min(w, h) * 0.22; // Smooth squircle curve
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
      const w = node.width();
      const h = node.height();
      const cx = w / 2;
      const cy = h / 2;
      const outerR = Math.min(w, h) / 2;
      const innerR = outerR * 0.5;
      const points = 5;
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const r = (i % 2 === 0) ? outerR : innerR;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    });
  }
  if (state.layer) state.layer.batchDraw();
}

export function hideMediaMaskToolbar() {
  if (refs.mediaMaskToolbar) refs.mediaMaskToolbar.hidden = true;
}

export function showMediaMaskToolbar(entry) {
  if (!refs.mediaMaskToolbar) return;
  if (!entry || (entry.type !== "image" && entry.type !== "gif" && entry.type !== "sticker" && entry.type !== "video")) {
    hideMediaMaskToolbar();
    return;
  }
  const currentMask = entry.clipMask || "none";
  refs.mediaMaskToolbar.querySelectorAll(".mask-opt-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mask === currentMask);
  });
  refs.mediaMaskToolbar.hidden = false;
}
