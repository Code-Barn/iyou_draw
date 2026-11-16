// HTML5 video base and floating layers, playback sync, and video toolbar

import { refs } from "./dom.js";
import { state, clamp } from "./state.js";
import { addEntry } from "./layers.js";
import { selectNode } from "./transformer.js";
import { showExportBadge, hideExportBadge, updateExportDurationHint } from "./export.js";
import { fitToCanvas, attachBlossom, tick } from "./baba.js";

export function sizeFloatingVideo(videoNode, vw, vh) {
  if (!vw || !vh) return;
  const cx = videoNode.x() + videoNode.width() / 2;
  const cy = videoNode.y() + videoNode.height() / 2;
  const scale = fitToCanvas(vw, vh);
  const w = vw * scale;
  const h = vh * scale;
  videoNode.width(w);
  videoNode.height(h);
  videoNode.x(Math.round(cx - w / 2));
  videoNode.y(Math.round(cy - h / 2));
}

export function addVideoLayer(fileOrUrl, file, buffer, isBackground) {
  const asBackground = isBackground !== false;
  if (typeof fileOrUrl !== "string") {
    const srcFile = fileOrUrl;
    srcFile.arrayBuffer().then((buf) => {
      const reader = new FileReader();
      reader.onload = function () {
        addVideoLayer(reader.result, srcFile, buf, asBackground);
      };
      reader.readAsDataURL(srcFile);
    }).catch(() => {
      showExportBadge("Failed to read video file", true);
      setTimeout(hideExportBadge, 4000);
    });
    return;
  }

  const video = document.createElement("video");
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.crossOrigin = "anonymous";
  video.src = fileOrUrl;
  video.load();

  const videoNode = new window.Konva.Image({
    image: video,
    x: 0,
    y: 0,
    width: asBackground ? state.canvasW : Math.round(state.canvasW * 0.6),
    height: asBackground ? state.canvasH : Math.round(state.canvasH * 0.6),
    draggable: !asBackground,
    listening: !asBackground,
  });
  if (!asBackground) {
    videoNode.x(Math.round((state.canvasW - videoNode.width()) / 2));
    videoNode.y(Math.round((state.canvasH - videoNode.height()) / 2));
  }
  state.layer.add(videoNode);

  let entryRef = null;
  video.addEventListener("play", () => {
    if (state.rafId === null) state.rafId = requestAnimationFrame(tick);
  });
  video.addEventListener("loadeddata", () => {
    if (!entryRef) return;
    entryRef.naturalW = video.videoWidth;
    entryRef.naturalH = video.videoHeight;
    if (!asBackground) sizeFloatingVideo(videoNode, video.videoWidth, video.videoHeight);
    video.play().catch(() => {});
    if (state.layer) state.layer.batchDraw();
    updateExportDurationHint();
  });
  video.addEventListener("error", () => {
    showExportBadge("Could not load video", true);
    setTimeout(hideExportBadge, 4000);
  });

  const entry = addEntry("video", asBackground ? "Video Base" : "Video", videoNode, {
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
  state.videos.set(entry.id, entry);
  video.addEventListener("play", () => { if (state.selectedId === entry.id) showVideoToolbar(entry); });
  video.addEventListener("pause", () => { if (state.selectedId === entry.id) showVideoToolbar(entry); });
  if (!asBackground) selectNode(entry.id);
  if (state.layer) state.layer.batchDraw();
  return entry;
}

export function findActiveVideoElement() {
  let longest = null;
  let longestSecs = -1;
  state.videos.forEach((entry) => {
    if (!entry || !entry.video || !entry.visible) return;
    const d = entry.video.duration;
    if (!d || !isFinite(d) || d <= 0) return;
    if (d > longestSecs) {
      longestSecs = d;
      longest = entry.video;
    }
  });
  return longest;
}

export function selectedVideoEntry() {
  if (!state.selectedId) return null;
  const e = state.layerMap.get(state.selectedId);
  if (!e || e.type !== "video") return null;
  return e;
}

export function hideVideoToolbar() {
  if (refs.videoToolbar) refs.videoToolbar.hidden = true;
}

export function showVideoToolbar(entry) {
  if (!refs.videoToolbar) return;
  if (!entry || entry.type !== "video" || !entry.video) {
    hideVideoToolbar();
    return;
  }
  refs.vtPlay.textContent = entry.video.paused || entry.video.ended ? "Play" : "Pause";
  refs.vtMute.textContent = entry.video.muted ? "Unmute" : "Mute";
  refs.videoToolbar.hidden = false;
}

export function openVideoModePrompt(file) {
  state.pendingVideoFile = file || null;
  if (refs.videoModeModal) refs.videoModeModal.hidden = false;
}

export function closeVideoModePrompt() {
  state.pendingVideoFile = null;
  if (refs.videoModeModal) refs.videoModeModal.hidden = true;
}

export function commitVideoMode(isBackground) {
  const file = state.pendingVideoFile;
  closeVideoModePrompt();
  if (!file) return;
  addVideoLayer(file, null, null, isBackground);
}
