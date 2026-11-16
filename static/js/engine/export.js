// Export pipelines: PNG, isolated 1:1 WebM MediaRecorder, JSON manifest, and NIP-94 Nostr metadata

import { refs } from "./dom.js";
import { state, clamp } from "./state.js";
import { findActiveVideoElement } from "./video.js";
import { buildManifest, saveProject } from "./history.js";
import { startAudioForExport, stopAudioPlayback, hasActiveAudioBed } from "./audio.js";

export const RECORD_DURATION = 4000;

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

export function triggerNativeDownload(blob, filename) {
  downloadBlob(blob, filename);
}

export function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(",");
  const mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/png";
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

export function dispatchExportFile(blob, fileName, mimeType) {
  mimeType = mimeType || blob.type || "application/octet-stream";
  try {
    if (typeof navigator !== "undefined" && typeof File !== "undefined" && navigator.canShare && window.innerWidth <= 768) {
      const file = new File([blob], fileName, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        navigator.share({
          files: [file],
          title: fileName,
        }).catch((err) => {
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

export function exportJson() {
  const manifest = buildManifest();
  const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
  downloadBlob(blob, ((refs.titleInput && refs.titleInput.value.trim()) || "collage") + ".json");
}

export function exportPng() {
  const savedScale = state.stage.scale();
  const savedPos = state.stage.position();
  const savedW = state.stage.width();
  const savedH = state.stage.height();
  const prevTransVis = state.transformer ? state.transformer.visible() : false;
  try {
    if (state.transformer) state.transformer.visible(false);
    state.stage.scale({ x: 1, y: 1 });
    state.stage.position({ x: 0, y: 0 });
    state.stage.width(state.canvasW);
    state.stage.height(state.canvasH);
    const snapCanvas = state.layer.toCanvas({
      pixelRatio: 1,
      x: 0,
      y: 0,
      width: state.canvasW,
      height: state.canvasH,
    });
    const dataUrl = snapCanvas.toDataURL("image/png");
    const fileName = ((refs.titleInput && refs.titleInput.value.trim()) || "collage") + ".png";
    const blob = dataUrlToBlob(dataUrl);
    dispatchExportFile(blob, fileName, "image/png");
  } finally {
    if (state.transformer) state.transformer.visible(prevTransVis);
    state.stage.scale(savedScale);
    state.stage.position(savedPos);
    state.stage.width(savedW);
    state.stage.height(savedH);
    if (state.layer) state.layer.batchDraw();
  }
}

export function exportTimestamp() {
  const d = new Date();
  const p = (n) => (n < 10 ? "0" : "") + n;
  return "" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
    "_" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

export function recorderMime() {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return null;
  const candidates = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  for (let i = 0; i < candidates.length; i++) {
    if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
  }
  return "";
}

export function showExportBadge(text, isError) {
  if (!refs.exportBadge) return;
  refs.exportBadge.textContent = text;
  refs.exportBadge.hidden = false;
  refs.exportBadge.classList.toggle("error", !!isError);
}

export function hideExportBadge() {
  if (refs.exportBadge) refs.exportBadge.hidden = true;
}

export function showExportProgress(percent, duration) {
  if (refs.exportProgress) refs.exportProgress.hidden = false;
  if (refs.exportProgressFill) {
    refs.exportProgressFill.style.width = clamp(percent, 0, 100) + "%";
  }
  if (refs.exportDurationSelect && duration) refs.exportDurationSelect.disabled = true;
}

export function hideExportProgress() {
  if (refs.exportProgress) refs.exportProgress.hidden = true;
  if (refs.exportProgressFill) refs.exportProgressFill.style.width = "0%";
  if (refs.exportDurationSelect) refs.exportDurationSelect.disabled = false;
}

export function formatDuration(ms) {
  const total = Math.round(ms / 1000);
  if (total < 60) return total + "s";
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s ? m + "m " + s + "s" : m + "m";
}

export function updateExportDurationHint() {
  if (!refs.exportDurationHint || !refs.exportDurationSelect) return;
  if (refs.exportDurationSelect.value !== "auto") {
    refs.exportDurationHint.textContent = "";
    return;
  }
  const v = findActiveVideoElement();
  if (v && isFinite(v.duration) && v.duration > 0) {
    refs.exportDurationHint.textContent =
      "Auto matches the longest video on the canvas (" + formatDuration(v.duration * 1000) + ").";
  } else {
    refs.exportDurationHint.textContent = "No video on the canvas — Auto records a 4s loop.";
  }
}

export function resolveExportDuration(target) {
  const MAX_AUTO = 60000;
  const MAX_FULL = 180000;
  if (target === "full") {
    const fullVideo = findActiveVideoElement();
    if (fullVideo && isFinite(fullVideo.duration) && fullVideo.duration > 0) {
      return Math.min(Math.round(fullVideo.duration * 1000), MAX_FULL);
    }
    return RECORD_DURATION;
  }
  if (!target || target === "auto") {
    const activeVideo = findActiveVideoElement();
    if (activeVideo && activeVideo.duration && isFinite(activeVideo.duration)) {
      return Math.min(Math.round(activeVideo.duration * 1000), MAX_AUTO);
    }
    return RECORD_DURATION;
  }
  const parsed = parseInt(target, 10);
  if (!parsed || !isFinite(parsed) || parsed <= 0) return RECORD_DURATION;
  return clamp(parsed, 500, 300000);
}

export function restoreTransformerAfterRecording(nodeId) {
  const entry = nodeId && state.layerMap.get(nodeId);
  if (entry && state.transformer) {
    state.transformer.attachTo(entry.node);
    state.transformer.moveToTop();
  }
}

export function exportAnimatedLoop(targetDuration) {
  if (state.videoRecording) return;

  if (typeof MediaRecorder === "undefined" || !window.MediaRecorder) {
    showExportBadge("Animated export isn't supported by this browser", true);
    setTimeout(hideExportBadge, 4000);
    return;
  }

  const mime = recorderMime();
  if (mime === null) {
    showExportBadge("Animated export isn't supported by this browser", true);
    setTimeout(hideExportBadge, 4000);
    return;
  }

  const duration = resolveExportDuration(targetDuration);

  const recCanvas = document.createElement("canvas");
  recCanvas.width = state.canvasW;
  recCanvas.height = state.canvasH;
  const recCtx = recCanvas.getContext("2d");
  if (!recCtx || typeof recCanvas.captureStream !== "function") {
    showExportBadge("Animated export isn't supported by this browser", true);
    setTimeout(hideExportBadge, 4000);
    return;
  }

  const videoStream = recCanvas.captureStream(30);
  const videoTrack = (videoStream && typeof videoStream.getVideoTracks === "function")
    ? videoStream.getVideoTracks()[0]
    : null;

  let stream = videoStream;
  let startedAudio = false;

  if (hasActiveAudioBed()) {
    const audioTrack = startAudioForExport();
    if (audioTrack && videoTrack && typeof window.MediaStream === "function") {
      startedAudio = true;
      stream = new MediaStream([videoTrack, audioTrack]);
      const audioCandidates = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4",
      ];
      for (let i = 0; i < audioCandidates.length; i++) {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(audioCandidates[i])) {
          mime = audioCandidates[i];
          break;
        }
      }
    }
  }

  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: 10000000,
  });
  const chunks = [];
  const startedAt = performance.now();
  let timer = null;
  let pumpId = null;
  const prevSelected = state.selectedId;

  const savedScale = state.stage.scale();
  const savedPos = state.stage.position();
  const savedW = state.stage.width();
  const savedH = state.stage.height();
  const prevTransVis = state.transformer ? state.transformer.visible() : false;

  state.videoRecording = true;
  if (state.transformer) {
    state.transformer.detach();
    state.transformer.visible(false);
  }

  state.stage.scale({ x: 1, y: 1 });
  state.stage.position({ x: 0, y: 0 });
  state.stage.width(state.canvasW);
  state.stage.height(state.canvasH);
  state.stage.batchDraw();

  function cleanup() {
    clearInterval(timer);
    if (pumpId) cancelAnimationFrame(pumpId);
    state.videoRecording = false;
    if (startedAudio) {
      stopAudioPlayback();
    }
    if (state.transformer) {
      state.transformer.visible(prevTransVis);
    }
    state.stage.scale(savedScale);
    state.stage.position(savedPos);
    state.stage.width(savedW);
    state.stage.height(savedH);
    restoreTransformerAfterRecording(prevSelected);
    state.stage.batchDraw();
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
    const type = mime || "video/webm";
    const blob = new Blob(chunks, { type: type });
    if (blob.size > 0) {
      const videoFileName = "iyou_draw_export_" + exportTimestamp() + ".webm";
      dispatchExportFile(blob, videoFileName, type);
      showExportBadge("✓ Exported " + formatDuration(duration));
      setTimeout(hideExportBadge, 3000);
    } else {
      showExportBadge("Recording produced no frames", true);
      setTimeout(hideExportBadge, 4000);
    }
  };

  function pump() {
    state.stage.draw();
    recCtx.clearRect(0, 0, state.canvasW, state.canvasH);
    const layerCanvas = state.stage.getLayers()[0].getCanvas()._canvas;
    recCtx.drawImage(layerCanvas, 0, 0, state.canvasW, state.canvasH);
    pumpId = requestAnimationFrame(pump);
  }

  showExportProgress(0, duration);
  showExportBadge("Recording " + formatDuration(0) + " / " + formatDuration(duration) + " (0%)");

  try {
    recorder.start();
    pumpId = requestAnimationFrame(pump);
    timer = setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const progress = Math.min(100, Math.round((elapsed / duration) * 100));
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

export function mediaEntryForNip94() {
  const selected = state.selectedId && state.layerMap.get(state.selectedId);
  if (selected && (selected.type === "image" || selected.type === "gif" || selected.type === "video")) {
    return selected;
  }
  for (let i = 0; i < state.layers.length; i++) {
    const t = state.layers[i].type;
    if (t === "image" || t === "gif" || t === "video") return state.layers[i];
  }
  return null;
}

export function openNip94Modal() {
  if (refs.exportModal) refs.exportModal.hidden = true;
  if (!refs.nip94Modal || !window.BlossomUploader) return;
  const entry = mediaEntryForNip94();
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
  let width = entry.naturalW;
  let height = entry.naturalH;
  if (!width || !height) {
    const rect = entry.node.getClientRect();
    width = width || Math.round(rect.width);
    height = height || Math.round(rect.height);
  }
  const event = window.BlossomUploader.buildNip94({
    url: entry.blossom.url,
    sha256: entry.blossom.sha256,
    mime: entry.mime || entry.blossom.mime || "application/octet-stream",
    width: width,
    height: height,
    alt: entry.name || "iyou_draw media",
    size: entry.blossom.size,
  });
  refs.nip94Json.value = JSON.stringify(event, null, 2);
  refs.nip94Modal.hidden = false;
}

export function closeNip94Modal() {
  if (refs.nip94Modal) refs.nip94Modal.hidden = true;
}

export function copyNip94Json() {
  if (!refs.nip94Json || !refs.nip94Json.value) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(refs.nip94Json.value).then(() => {
      showExportBadge("✓ Copied event JSON");
      setTimeout(hideExportBadge, 2000);
    }).catch(() => {});
  } else {
    refs.nip94Json.select();
    document.execCommand("copy");
  }
}

export function copyShareLinkToClipboard(url) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => {
      showExportBadge("Share link copied to clipboard!");
      setTimeout(hideExportBadge, 4000);
    }).catch(() => {
      fallbackCopyShareLink(url);
    });
  } else {
    fallbackCopyShareLink(url);
  }
}

export function fallbackCopyShareLink(url) {
  const ta = document.createElement("textarea");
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

export function handleShareLink() {
  const proceedShare = function (id) {
    const shareUrl = window.location.origin + "/canvas/studio/" + id + "/";
    if (navigator.share) {
      navigator.share({
        title: (refs.titleInput && refs.titleInput.value.trim()) || "Collage",
        text: "Check out my collage on iyou_draw!",
        url: shareUrl,
      }).then(() => {
        showExportBadge("Artwork shared!");
        setTimeout(hideExportBadge, 4000);
      }).catch((err) => {
        if (err && err.name !== "AbortError") {
          copyShareLinkToClipboard(shareUrl);
        }
      });
    } else {
      copyShareLinkToClipboard(shareUrl);
    }
  };

  if (!state.projectId) {
    showExportBadge("Saving project to generate share link…");
    saveProject().then((data) => {
      if (data && data.project_id) {
        proceedShare(data.project_id);
      }
    }).catch(() => {
      showExportBadge("Save failed; unable to share", true);
      setTimeout(hideExportBadge, 4000);
    });
  } else {
    saveProject().catch(() => {});
    proceedShare(state.projectId);
  }
}

export function openExportModal() {
  if (refs.exportModal) refs.exportModal.hidden = false;
  updateExportDurationHint();
}

export function closeExportModal() {
  if (refs.exportModal) refs.exportModal.hidden = true;
}
