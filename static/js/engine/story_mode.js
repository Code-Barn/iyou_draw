// Immersive Story Mode state machine, posture evaluation, dock flipping and collapse

import { refs, byId } from "./dom.js";
import { state } from "./state.js";
import { fitStage, centerStage } from "./viewport.js";
import { syncZOrderChips, hideZOrderChips, positionZOrderChips } from "./transformer.js";

export const DOCK_SIDE_KEY = "iyou_draw_dock_side";
export const DOCK_SWIPE_THRESHOLD = 32;

let dockSwipe = null;
let dockSwipeSuppressedUntil = 0;
let dockDismissSuppressedUntil = 0;

export function isStoryMode() {
  return document.body && document.body.classList.contains("story-mode");
}

export function isDockCollapsed() {
  return document.body && document.body.classList.contains("dock-collapsed");
}

export function readStoredDockSide() {
  try {
    const stored = localStorage.getItem(DOCK_SIDE_KEY);
    if (stored === "left" || stored === "right") return stored;
  } catch (e) {}
  return "right";
}

export function setDockSide(side, persist) {
  const next = side === "left" ? "left" : "right";
  if (document.body) {
    document.body.classList.toggle("dock-left", next === "left");
    document.body.classList.toggle("dock-right", next === "right");
  }
  if (refs.dockSideIcon) refs.dockSideIcon.textContent = "⇄";
  if (refs.btnDockSide) {
    refs.btnDockSide.title = next === "left"
      ? "Dock Tools to Right Edge"
      : "Dock Tools to Left Edge";
  }
  if (persist !== false) {
    try { localStorage.setItem(DOCK_SIDE_KEY, next); } catch (e) {}
  }
  positionZOrderChips();
}

export function flipDockSide() {
  if (!isStoryMode() || !document.body) return;
  setDockSide(document.body.classList.contains("dock-left") ? "right" : "left", true);
}

export function setDockCollapsed(collapsed) {
  const next = !!collapsed;
  if (document.body) {
    document.body.classList.toggle("dock-collapsed", next);
  }
  if (refs.dockCollapseIcon) refs.dockCollapseIcon.textContent = "✕";
  if (refs.btnDockBubble) {
    refs.btnDockBubble.setAttribute(
      "aria-label",
      next ? "Open Tools" : "Minimize Tools"
    );
  }
}

export function expandDock() {
  if (!isStoryMode()) return;
  setDockCollapsed(false);
}

export function collapseDock() {
  if (!isStoryMode() || isDockCollapsed()) return;
  setDockCollapsed(true);
}

export function suppressDockDismiss() {
  dockDismissSuppressedUntil = Date.now() + 250;
}

export function bindDockSwipe(el) {
  if (!el) return;
  el.addEventListener("pointerdown", (e) => {
    if (!isStoryMode() || e.button > 0) { dockSwipe = null; return; }
    dockSwipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
}

export function initDockGestures() {
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!dockSwipe || dockSwipe.id !== e.pointerId) return;
      const dx = e.clientX - dockSwipe.x;
      const dy = e.clientY - dockSwipe.y;
      if (Math.abs(dx) < DOCK_SWIPE_THRESHOLD) return;
      if (Math.abs(dx) <= Math.abs(dy)) { dockSwipe = null; return; }
      dockSwipe = null;
      dockSwipeSuppressedUntil = Date.now() + 350;
      setDockSide(dx < 0 ? "left" : "right", true);
    },
    true
  );
  document.addEventListener("pointercancel", () => { dockSwipe = null; }, true);

  if (refs.btnDockCollapse) {
    refs.btnDockCollapse.addEventListener("click", (e) => {
      e.stopPropagation();
      collapseDock();
    });
  }
  if (refs.btnDockBubble) {
    refs.btnDockBubble.addEventListener("click", (e) => {
      e.stopPropagation();
      if (Date.now() < dockSwipeSuppressedUntil) return;
      expandDock();
    });
    bindDockSwipe(refs.btnDockBubble);
  }
  if (refs.btnDockSide) {
    refs.btnDockSide.addEventListener("click", (e) => {
      e.stopPropagation();
      flipDockSide();
    });
  }

  const toolRail = byId("toolbar");
  if (toolRail) {
    toolRail.addEventListener("dblclick", (e) => {
      if (e.target.closest(".tool-btn")) return;
      flipDockSide();
    });
    bindDockSwipe(toolRail);
  }

  document.addEventListener("click", (e) => {
    if (!isStoryMode() || isDockCollapsed() || state.gestureState === "panning" || state.gestureJustFinished) return;
    if (Date.now() < dockDismissSuppressedUntil) return;
    const target = e.target;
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
}

export function evaluateMobileStoryPosture() {
  const isMobilePortrait = window.innerWidth <= 768 && window.innerHeight > window.innerWidth;
  if (!isMobilePortrait) {
    document.documentElement.classList.remove("preload-story-mode");
    return;
  }

  let isDismissed = false;
  try {
    isDismissed = sessionStorage.getItem("draw_story_mode_dismissed") === "true";
  } catch (e) {}
  const isNewProject = !window.PROJECT_ID || window.location.pathname.endsWith("/studio/") || !window.location.pathname.match(/\/studio\/\d+/);

  if (isNewProject && !isDismissed && !document.body.classList.contains("story-mode")) {
    toggleStoryMode(true);
  }
  document.documentElement.classList.remove("preload-story-mode");
}

export function toggleStoryMode(enable) {
  const isStory = (typeof enable === "boolean") ? enable : !document.body.classList.contains("story-mode");
  const storyHud = byId("story-mode-hud");
  if (isStory) {
    setDockSide(readStoredDockSide(), false);
    setDockCollapsed(false);
    document.body.classList.add("story-mode");
    if (storyHud) storyHud.classList.remove("hidden");
    syncZOrderChips();

    try {
      const el = document.documentElement;
      const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
      if (typeof rfs === 'function' && window.innerWidth <= 768) {
        const p = rfs.call(el);
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch (err) {}
  } else {
    document.body.classList.remove("story-mode");
    document.body.classList.remove("dock-collapsed");
    if (storyHud) storyHud.classList.add("hidden");
    hideZOrderChips();
    try {
      const efs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (typeof efs === 'function' && (document.fullscreenElement || document.webkitFullscreenElement)) {
        const p2 = efs.call(document);
        if (p2 && typeof p2.catch === 'function') p2.catch(() => {});
      }
    } catch (err) {}
  }
  fitStage();
  centerStage();
}
