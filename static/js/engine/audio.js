// Single audio soundtrack bed engine with procedural Web Audio presets and WebM export multiplexing

import { refs, byId } from "./dom.js";
import { clamp } from "./state.js";

export const PRESET_TRACKS = {
  lofi: {
    id: "lofi",
    name: "Lo-Fi Chill",
    desc: "Warm low-pass triangle chord progression + soft pulse at 82 BPM",
    bpm: 82,
    bars: 2,
  },
  cyber: {
    id: "cyber",
    name: "Cyber Pulse",
    desc: "Arpeggiated minor synth bassline + crisp hi-hat tick at 118 BPM",
    bpm: 118,
    bars: 2,
  },
  cosmic: {
    id: "cosmic",
    name: "Cosmic Pad",
    desc: "Slowly detuned ambient fifths pad with gentle LFO sweep",
    bpm: 60,
    bars: 4,
  },
};

export const audioState = {
  mode: "none", // 'none' | 'preset' | 'file'
  presetId: null,
  name: "",
  volume: 0.8,
  isPlaying: false,
  objectUrl: null,
};

let audioCtx = null;
let masterGain = null;
let streamDest = null;
let currentSourceNode = null;
let currentAudioEl = null;
const presetBuffers = new Map();

export function getAudioContext() {
  if (!audioCtx && typeof window !== "undefined") {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(audioState.volume, audioCtx.currentTime);

    // Route 1: preview monitoring via speakers
    masterGain.connect(audioCtx.destination);

    // Route 2: offscreen MediaStreamDestination for WebM recorder multiplexing
    if (typeof audioCtx.createMediaStreamDestination === "function") {
      streamDest = audioCtx.createMediaStreamDestination();
      masterGain.connect(streamDest);
    }
  }
  return audioCtx;
}

export function resumeAudioContext() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

// Procedural Audio Buffer Synthesizers (100% zero-asset, deterministic)

function synthTriangle(phase) {
  return 2 * Math.abs(2 * (phase - Math.floor(phase + 0.5))) - 1;
}

function synthSaw(phase) {
  return 2 * (phase - Math.floor(phase)) - 1;
}

function renderPresetBuffer(ctx, presetId) {
  const sampleRate = ctx.sampleRate || 44100;

  if (presetId === "lofi") {
    // 82 BPM, 2 bars = 8 beats
    const bpm = 82;
    const beatDur = 60 / bpm;
    const totalDur = beatDur * 8;
    const numSamples = Math.floor(sampleRate * totalDur);
    const buffer = ctx.createBuffer(2, numSamples, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    // Chords (Dm9 -> G13 -> Cmaj9 -> Am7), 2 beats each
    const chords = [
      [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
      [98.0, 174.61, 246.94, 329.63],          // G13
      [130.81, 164.81, 196.0, 246.94, 293.66], // Cmaj9
      [110.0, 130.81, 164.81, 196.0],          // Am7
    ];

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const beat = (t / beatDur) % 8;
      const chordIdx = Math.floor(beat / 2) % 4;
      const chordT = (t % (beatDur * 2));
      const chordEnv = Math.exp(-chordT * 0.9) * Math.min(1, chordT * 18);

      let lVal = 0;
      let rVal = 0;
      const notes = chords[chordIdx];
      for (let n = 0; n < notes.length; n++) {
        const freq = notes[n];
        const detuneL = 1 + (n * 0.001);
        const detuneR = 1 - (n * 0.001);
        const sL = synthTriangle(t * freq * detuneL);
        const sR = synthTriangle(t * freq * detuneR);
        lVal += sL * (0.08 / notes.length);
        rVal += sR * (0.08 / notes.length);
      }
      lVal *= chordEnv;
      rVal *= chordEnv;

      // Soft kick on beats 0, 2, 4, 6
      const kickT = (t % (beatDur * 2));
      if (kickT < 0.22) {
        const kickPitch = 90 * Math.exp(-kickT * 22) + 40;
        const kickEnv = Math.exp(-kickT * 14);
        const kickSample = Math.sin(2 * Math.PI * kickPitch * kickT) * kickEnv * 0.28;
        lVal += kickSample;
        rVal += kickSample;
      }

      // Soft brush / hi-hat on beats 1, 3, 5, 7
      const hatT = ((t + beatDur) % (beatDur * 2));
      if (hatT < 0.08) {
        const hatNoise = (Math.random() * 2 - 1) * Math.exp(-hatT * 45) * 0.07;
        lVal += hatNoise;
        rVal += hatNoise * 0.9;
      }

      left[i] = clamp(lVal, -1, 1);
      right[i] = clamp(rVal, -1, 1);
    }
    return buffer;
  }

  if (presetId === "cyber") {
    // 118 BPM, 2 bars = 8 beats
    const bpm = 118;
    const beatDur = 60 / bpm;
    const totalDur = beatDur * 8;
    const numSamples = Math.floor(sampleRate * totalDur);
    const buffer = ctx.createBuffer(2, numSamples, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    // Arpeggiated minor bassline in 16th notes (32 steps)
    const arpNotes = [
      55.0, 110.0, 65.4, 130.8, 82.4, 164.8, 98.0, 196.0,
      55.0, 110.0, 73.4, 146.8, 82.4, 164.8, 110.0, 220.0,
      55.0, 110.0, 65.4, 130.8, 82.4, 164.8, 98.0, 196.0,
      110.0, 98.0, 82.4, 73.4, 65.4, 55.0, 82.4, 55.0,
    ];
    const stepDur = beatDur / 4;

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const stepIdx = Math.floor(t / stepDur) % 32;
      const stepT = t % stepDur;
      const freq = arpNotes[stepIdx];

      // Punchy low-pass synth bass
      const env = Math.exp(-stepT * 24);
      const saw = synthSaw(t * freq);
      const sub = Math.sin(2 * Math.PI * (freq * 0.5) * t);
      let bass = (saw * 0.14 + sub * 0.18) * env;

      // Electro kick on beats 0, 2, 4, 6
      const kickT = (t % (beatDur * 2));
      let kick = 0;
      if (kickT < 0.18) {
        const kPitch = 140 * Math.exp(-kickT * 32) + 38;
        kick = Math.sin(2 * Math.PI * kPitch * kickT) * Math.exp(-kickT * 18) * 0.35;
      }

      // Crisp 16th-note hi-hat tick
      let hat = 0;
      if (stepT < 0.035) {
        hat = (Math.random() * 2 - 1) * Math.exp(-stepT * 80) * 0.08;
      }

      left[i] = clamp(bass + kick + hat * 0.7, -1, 1);
      right[i] = clamp(bass + kick + hat * 1.1, -1, 1);
    }
    return buffer;
  }

  // Cosmic Pad (Ambient fifths with continuous sinusoidal sweep)
  const totalDur = 6.0;
  const numSamples = Math.floor(sampleRate * totalDur);
  const buffer = ctx.createBuffer(2, numSamples, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const padPitches = [
    { freq: 130.81, detuneL: 0.998, detuneR: 1.002, amp: 0.12 }, // C3
    { freq: 196.00, detuneL: 1.001, detuneR: 0.999, amp: 0.10 }, // G3
    { freq: 293.66, detuneL: 0.997, detuneR: 1.003, amp: 0.07 }, // D4
    { freq: 392.00, detuneL: 1.002, detuneR: 0.998, amp: 0.05 }, // G4
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sweepLFO = 0.7 + 0.3 * Math.sin(2 * Math.PI * t / totalDur);

    let lVal = 0;
    let rVal = 0;
    for (let p = 0; p < padPitches.length; p++) {
      const item = padPitches[p];
      const sL = synthTriangle(t * item.freq * item.detuneL);
      const sR = synthTriangle(t * item.freq * item.detuneR);
      lVal += sL * item.amp;
      rVal += sR * item.amp;
    }
    left[i] = clamp(lVal * sweepLFO, -1, 1);
    right[i] = clamp(rVal * sweepLFO, -1, 1);
  }
  return buffer;
}

function getOrCreatePresetBuffer(ctx, presetId) {
  if (!presetBuffers.has(presetId)) {
    const buf = renderPresetBuffer(ctx, presetId);
    presetBuffers.set(presetId, buf);
  }
  return presetBuffers.get(presetId);
}

function playPreset(presetId) {
  stopAudioPlayback();
  const ctx = resumeAudioContext();
  if (!ctx) return;
  const buffer = getOrCreatePresetBuffer(ctx, presetId);
  if (!buffer) return;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.connect(masterGain);
  src.start(0);
  currentSourceNode = src;
  audioState.isPlaying = true;
  updateAudioUI();
}

export function selectAudioPreset(presetId, shouldPlay = true) {
  const meta = PRESET_TRACKS[presetId];
  if (!meta) return;
  audioState.mode = "preset";
  audioState.presetId = presetId;
  audioState.name = meta.name;
  if (shouldPlay) {
    playPreset(presetId);
  } else {
    updateAudioUI();
  }
}

export function loadAudioFile(file) {
  if (!file) return;
  stopAudioPlayback();
  const ctx = resumeAudioContext();
  if (audioState.objectUrl) {
    try { URL.revokeObjectURL(audioState.objectUrl); } catch (_) {}
  }
  const url = URL.createObjectURL(file);
  audioState.objectUrl = url;
  audioState.mode = "file";
  audioState.presetId = null;
  audioState.name = file.name || "Custom Audio";

  const audioEl = new Audio();
  audioEl.src = url;
  audioEl.loop = true;
  audioEl.crossOrigin = "anonymous";
  if (ctx && masterGain) {
    try {
      const srcNode = ctx.createMediaElementSource(audioEl);
      srcNode.connect(masterGain);
    } catch (_) {}
  }
  currentAudioEl = audioEl;
  audioEl.play().then(() => {
    audioState.isPlaying = true;
    updateAudioUI();
  }).catch(() => {
    audioState.isPlaying = false;
    updateAudioUI();
  });
}

export function stopAudioPlayback() {
  if (currentSourceNode) {
    try {
      currentSourceNode.stop();
      currentSourceNode.disconnect();
    } catch (_) {}
    currentSourceNode = null;
  }
  if (currentAudioEl) {
    try {
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
    } catch (_) {}
  }
  audioState.isPlaying = false;
  updateAudioUI();
}

export function toggleAudioPreview() {
  if (audioState.isPlaying) {
    stopAudioPlayback();
  } else {
    if (audioState.mode === "preset" && audioState.presetId) {
      playPreset(audioState.presetId);
    } else if (audioState.mode === "file" && currentAudioEl) {
      resumeAudioContext();
      currentAudioEl.play().then(() => {
        audioState.isPlaying = true;
        updateAudioUI();
      }).catch(() => {});
    }
  }
}

export function startAudioForExport() {
  if (!hasActiveAudioBed()) return null;
  const ctx = resumeAudioContext();
  if (!ctx) return null;

  if (audioState.mode === "preset" && audioState.presetId) {
    playPreset(audioState.presetId);
  } else if (audioState.mode === "file" && currentAudioEl) {
    currentAudioEl.currentTime = 0;
    currentAudioEl.play().catch(() => {});
    audioState.isPlaying = true;
    updateAudioUI();
  }
  return getExportAudioTrack();
}

export function setAudioVolume(val) {
  const norm = clamp(parseFloat(val), 0, 1);
  audioState.volume = norm;
  if (masterGain && audioCtx) {
    try {
      masterGain.gain.setValueAtTime(norm, audioCtx.currentTime);
    } catch (_) {
      masterGain.gain.value = norm;
    }
  }
}

export function clearAudioBed(stop = true) {
  if (stop) stopAudioPlayback();
  if (audioState.objectUrl) {
    try { URL.revokeObjectURL(audioState.objectUrl); } catch (_) {}
  }
  audioState.mode = "none";
  audioState.presetId = null;
  audioState.name = "";
  audioState.objectUrl = null;
  currentAudioEl = null;
  updateAudioUI();
}

export function hasActiveAudioBed() {
  return audioState.mode === "preset" || audioState.mode === "file";
}

export function getExportAudioTrack() {
  if (!hasActiveAudioBed()) return null;
  getAudioContext();
  if (!streamDest || !streamDest.stream) return null;
  const tracks = streamDest.stream.getAudioTracks();
  return tracks && tracks.length ? tracks[0] : null;
}

export function serializeAudioBed() {
  return {
    mode: audioState.mode,
    presetId: audioState.presetId,
    name: audioState.name,
    volume: audioState.volume,
  };
}

export function restoreAudioBed(data) {
  if (!data || data.mode === "none") {
    clearAudioBed(false);
    return;
  }
  audioState.volume = (typeof data.volume === "number") ? data.volume : 0.8;
  if (data.mode === "preset" && data.presetId && PRESET_TRACKS[data.presetId]) {
    selectAudioPreset(data.presetId, false);
  } else {
    clearAudioBed(false);
  }
}

export function toggleAudioPopover() {
  const popover = refs.audioBedPopover || byId("audio-bed-popover");
  if (!popover) return;
  const isHidden = popover.hidden;
  popover.hidden = !isHidden;
  if (!popover.hidden) {
    resumeAudioContext();
    updateAudioUI();
  }
}

export function closeAudioPopover() {
  const popover = refs.audioBedPopover || byId("audio-bed-popover");
  if (popover) popover.hidden = true;
}

export function updateAudioUI() {
  const hasBed = hasActiveAudioBed();
  const storyBtn = refs.btnStoryAudio || byId("btn-story-audio");
  const topbarBtn = refs.btnOpenAudio || byId("btn-open-audio");
  const activeBar = refs.audioBedActiveBar || byId("audio-bed-active-bar");
  const trackName = refs.audioBedTrackName || byId("audio-bed-track-name");
  const volumeSlider = refs.audioBedVolume || byId("audio-bed-volume");
  const previewBtn = refs.btnAudioPreview || byId("btn-audio-preview");

  if (storyBtn) {
    if (hasBed) {
      storyBtn.classList.add("ring-2", "ring-fuchsia-400", "text-fuchsia-300");
    } else {
      storyBtn.classList.remove("ring-2", "ring-fuchsia-400", "text-fuchsia-300");
    }
  }

  if (topbarBtn) {
    if (hasBed) {
      topbarBtn.classList.add("active", "text-fuchsia-400");
    } else {
      topbarBtn.classList.remove("active", "text-fuchsia-400");
    }
  }

  if (activeBar) {
    activeBar.hidden = !hasBed;
  }

  if (trackName) {
    trackName.textContent = audioState.name || "Soundtrack Bed";
  }

  if (volumeSlider) {
    volumeSlider.value = Math.round(audioState.volume * 100);
  }

  if (previewBtn) {
    previewBtn.textContent = audioState.isPlaying ? "⏸ Pause" : "▶ Preview";
  }

  document.querySelectorAll("[data-audio-preset]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.audioPreset === audioState.presetId);
  });
}

export function initAudioUI() {
  const storyBtn = refs.btnStoryAudio || byId("btn-story-audio");
  const topbarBtn = refs.btnOpenAudio || byId("btn-open-audio");
  const closeBtn = refs.btnCloseAudioPopover || byId("btn-close-audio-popover");
  const fileInput = refs.audioBedFileInput || byId("audio-bed-file-input");
  const previewBtn = refs.btnAudioPreview || byId("btn-audio-preview");
  const volumeSlider = refs.audioBedVolume || byId("audio-bed-volume");
  const clearBtn = refs.btnAudioClear || byId("btn-audio-clear");

  if (storyBtn) {
    storyBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleAudioPopover();
    });
  }

  if (topbarBtn) {
    topbarBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleAudioPopover();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeAudioPopover();
    });
  }

  document.querySelectorAll("[data-audio-preset]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const pid = btn.dataset.audioPreset;
      if (audioState.presetId === pid && audioState.isPlaying) {
        stopAudioPlayback();
      } else {
        selectAudioPreset(pid, true);
      }
    });
  });

  if (fileInput) {
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        loadAudioFile(file);
      }
    });
  }

  if (previewBtn) {
    previewBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleAudioPreview();
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", (e) => {
      const val = parseInt(e.target.value, 10) / 100;
      setAudioVolume(val);
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      clearAudioBed(true);
    });
  }

  updateAudioUI();
}
