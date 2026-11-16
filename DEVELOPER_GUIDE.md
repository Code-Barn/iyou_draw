# iyou_draw — Developer Guide & Canonical Architecture Reference

> **Single Source of Truth** for the architecture, authentication contracts, native ES6 canvas engine, navigation mechanics, expressive brush suites, audio soundtrack bed, one-tap filter gallery, shape clipping masks, layer merging, sticker forge pipelines, and sovereign ecosystem standards of `iyou_draw`.

---

## 1. System Architecture & Tech Stack

`iyou_draw` is a multi-layer collage, sovereign sticker art, vector illustration, and animated composition studio built for the Sovereign Mesh Ecosystem.

| Subsystem | Technology | Architectural Role |
| :--- | :--- | :--- |
| **Backend Framework** | Django 5.2 (`uv`-managed) | ORM models, session auth, REST APIs, template hydration |
| **Package Management** | `uv` (`pyproject.toml`, `uv.lock`) | Hermetic, reproducible Python environment |
| **Database** | SQLite3 (default) / PostgreSQL | Persistence for `CanvasProject` records and user art |
| **Image Processing** | Pillow (PIL) | Server-side image decoding, thumbnail inspection, header verification |
| **Canvas Engine** | Konva.js 9.3 + Native ES6 Modules | Hardware-accelerated 2D scene graph, zero-bundler modular architecture, event propagation |
| **Audio Engine** | Web Audio API + MediaStream Audio | Zero-asset procedural synth loops & local audio playback multiplexed into animated WebM exports |
| **GIF Pipeline** | `omggif` (bare `GifReader`) | Frame-accurate animated GIF decoding into `ImageData` buffers |
| **Media Export** | `MediaRecorder` + `HTMLCanvasElement.captureStream` | Client-side 1:1 native WebM animated recording (video + audio multiplexing) & mobile Web Share |
| **Asset Sovereignty** | Blossom (BUD-01 PUT) + Web Crypto SHA-256 | Content-addressed blob store and Nostr NIP-94 metadata export |
| **Sticker Ecosystem** | Upstream `baba.iyou.me` API + IndexedDB Vault | Sovereign sticker catalogue, user drawer proxy, and local sticker vault |
| **CSS Architecture** | Tailwind CSS 3.4 CLI (Compiled) | Minified static stylesheet (`output.css`) complying with Ecosystem Rule 7 |
| **Authentication** | OIDC Authorization Code Flow with PKCE | Secretless public client posture against Sovereign IDP (`https://iyou.me`) |

---

## 2. Authentication & Identity Pipeline

### 2.1 Secretless PKCE Authentication (`apps/core/auth_pkce.py`)
`iyou_draw` operates as a sovereign public satellite client. In accordance with OAuth 2.1 and Sovereign Ecosystem specifications, client credentials do not use hardcoded or shared secrets.

- **Backend Architecture**: `PKCEAuthenticationBackend` in [`apps/core/auth_pkce.py`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/core/auth_pkce.py) subclasses Django's `ModelBackend`:
  ```python
  class PKCEAuthenticationBackend(ModelBackend):
      """OIDC Authorization Code Flow with PKCE for sovereign public clients."""
  ```
- **S256 Challenge & Verifier**:
  - The authorization step generates a cryptographically random 64-character `code_verifier`.
  - Computes `code_challenge = base64url(sha256(code_verifier))`.
  - Persists `pkce_code_verifier` in the Django session during the redirect cycle.
- **Token Exchange**:
  - Exchange endpoint submits `grant_type="authorization_code"`, `code`, `redirect_uri`, `client_id`, and `code_verifier`.
  - `client_secret` is omitted or empty.
- **Canonical IDP Routing (`IDP_BASE_PUBLIC_URL`)**:
  - Redirect URLs strictly target `settings.IDP_BASE_PUBLIC_URL` (`https://iyou.me`), preventing internal network leakage or malformed host loops.
- **DID-Based User Provisioning**:
  - Users authenticate with their Decentralized Identifier (`did:key:...`).
  - `get_or_create_user(claims)` maps the `sub` claim to Django `User.username`.
- **Sovereign Admin Elevation**:
  - `evaluate_sovereign_admin_posture(user)` dynamically checks `settings.ADMIN_DID`.
  - Sets `is_staff = True` and `is_superuser = True` without usable local passwords.
- **Session & Cookie Isolation**:
  - Sessions: `draw_sessionid`
  - CSRF: `draw_csrftoken`
  - Proxy header: `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")` (Rule 1).

### 2.2 Anonymous & Guest Session Persistence (`CanvasProject.session_key`)
To enable seamless collage creation without forcing upfront authentication, `iyou_draw` supports anonymous guest drafting:
- **Database Schema**: [`apps/canvas/models.py`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/models.py) introduces `session_key = models.CharField(max_length=64, blank=True, default="", db_index=True)` via migration `0003_canvasproject_session_key.py`.
- **Session Auto-Creation**: If an unauthenticated guest saves a project via [`/canvas/api/projects/save/?`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/views.py), `request.session.save()` guarantees a persistent session key, associating the saved `CanvasProject` with `request.session.session_key`.
- **Seamless User Elevation**: If an unauthenticated user subsequently completes OIDC PKCE authentication, any project created within that session can be claimed by associating `project.user = request.user`.
- **Gallery Feed Filtering**: The home gallery ([`apps/core/views.py`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/core/views.py)) renders projects filtered by `user=request.user` for authenticated users, and `session_key=request.session.session_key` for guests, displaying their recent artwork cards on `home.html`.

---

## 3. Zero-Bundler Native ES6 Engine Architecture (`static/js/engine/`)

The monolithic `canvas_engine.js` (~7,080 LOC) was decomposed into a lean, zero-bundler ES6 module hierarchy under [`static/js/engine/`](file:///Users/macuser/CODE_BASE/iyou_draw/static/js/engine/), coordinated by a lightweight orchestrator in [`static/js/canvas_engine.js`](file:///Users/macuser/CODE_BASE/iyou_draw/static/js/canvas_engine.js) (~76 LOC).

### 3.1 Module Inventory & Domain Responsibilities

| Module | LOC | Primary Domain & Responsibilities |
| :--- | :--- | :--- |
| **`dom.js`** | ~200 | Safe DOM query helpers (`byId`, `qs`, `qsa`), reactive element proxy registry (`refs`), error-tolerant accessor. |
| **`state.js`** | ~230 | Central deterministic state store (`state`), studio constants (`PRESETS`, `FONTS`), and deterministic gesture/dismissal flags. |
| **`viewport.js`** | ~135 | Stage initialization (`initStage`), coordinate conversion (`stagePointer`), scale-to-fit (`fitStage`), zoom, and aspect ratio handlers. |
| **`layers.js`** | ~430 | Layer stack CRUD, z-ordering (`reapplyZOrder`), visibility, locking, `mergeDown`, and DOM layer list renderer with filter triggers. |
| **`transformer.js`** | ~500 | `Konva.Transformer` setup, underdraw tap-cycling, selection micro-action pill (`#selection-zorder-chips`), and `< 400px` collapsible group. |
| **`drawing.js`** | ~190 | Freehand drawing engine (Standard, Neon Glow, Rainbow Pen HSL cycling, Eraser `destination-out`), color swatches, opacity sync. |
| **`bucket.js`** | ~280 | Flood fill raster engine (`floodFillImage`), Eyedropper pixel sampler (`handleEyedropperClick`), and canvas background color setter. |
| **`typography.js`** | ~285 | Inline text editor (`makeEditableText`), 6-font palette selector, auto-scaling pill container layout (`layoutPill`), scale normalization. |
| **`shapes.js`** | ~140 | Vector shape generators (`rect`, `circle`, `star`, `line`, `arrow`, `bubble`), shape toolbar bindings, and stroke/fill styling. |
| **`clipping.js`** | ~75 | Geometric clipping mask engine (`applyLayerClipMask`) supporting `none`, `circle`, `squircle`, and `star` cutouts for media/video. |
| **`baba.js`** | ~480 | Upstream `baba.iyou.me` API proxying, user drawer catalogue, client IndexedDB `babaVault`, and "Bake to Sticker" Forge pipeline. |
| **`effects.js`** | ~330 | Image filter controls, custom `Konva.Filters` (`Kaleidoscope`, `CyberNeon`, `RetroVHS`, `Duotone`, `Psychedelic`), and `#filter-preset-strip`. |
| **`video.js`** | ~125 | Video layer management (background plate vs floating PIP), playback/mute controls, and video mode import modal. |
| **`audio.js`** | ~360 | Single looping soundtrack bed (procedural synth loops `lofi`, `cyber`, `cosmic`, local file import, master gain routing, WebM export track). |
| **`history.js`** | ~860 | Undo/redo stack (`pushHistory`, `undo`, `redo`), manifest serialization (`buildManifest`, `serializeEntry`), autosave draft, clipboard. |
| **`export.js`** | ~470 | Isolated 1:1 animated WebM recorder with audio stream multiplexing (`exportAnimatedLoop`), PNG export, Web Share API, NIP-94 metadata. |
| **`story_mode.js`** | ~170 | Immersive Story Mode state machine, mobile posture auto-engagement, dock collapse/flip gestures, and fullscreen API defenses. |
| **`contextual_shelf.js`** | ~205 | Contextual tool shelf visibility, tool switching, drawer coordination, and unified drawer dismissal (`dismissDrawers`). |
| **`gestures.js`** | ~1240 | Multi-touch pan & pinch-to-zoom, desktop space/middle-click pan, stage click/dblclick routing, keyboard shortcuts, toolbar events. |
| **`canvas_engine.js`** | ~76 | Orchestrator entry point, global hooks (`window.applyLayerClipMask`, `PROJECT_ID`), and DOM lifecycle boot sequence. |

### 3.2 Deterministic State Machine (Elimination of Timeout Races)
The fragile timestamp deltas (`panelDismissedAt`, 350ms delta) and `setTimeout(..., 60)` gesture races were eliminated in favor of explicit state machine transitions on `state`:
- `state.gestureState: 'idle' | 'drawing' | 'panning' | 'pinching' | 'dragging-node'`
- `state.drawerJustDismissed: boolean` (set synchronously when a drawer/popover closes, consumed on the next canvas click)
- `state.gestureJustFinished: boolean` (set on touch/gesture completion to prevent false deselects)
- `state.transformerDownPos: { x, y }` (tracks clean taps for underdraw layer cycling)

### 3.3 Zero-Bundler Constraint & Syntax Validation
- Loaded in templates via `<script type="module" src="{% static 'js/canvas_engine.js' %}"></script>`.
- **Critical `package.json` Guard**: `"type": "module"` is intentionally **omitted** from `package.json` because `tailwind.config.js` uses CommonJS `module.exports = ...`. Adding `"type": "module"` would break `npm run build:css`.
- **Node Syntax Checking**: Because `package.json` lacks `"type": "module"`, all module files must be validated using stdin redirection:
  ```bash
  for f in static/js/canvas_engine.js static/js/engine/*.js; do node --input-type=module --check < "$f" || exit 1; done
  ```

---

## 4. Canvas Navigation, Mobile Safe Areas & Gesture Engine

The canvas engine delivers mobile touch and desktop parity with continuous panning, pinch-to-zoom, and floating dock clearance.

### 4.1 Two-Finger Pan & Pinch-to-Zoom
- **Multi-Touch Detection**: Touch listeners on `#workspace` check `e.touches.length === 2`:
  - Midpoint: $\text{midX} = \frac{t_0.\text{clientX} + t_1.\text{clientX}}{2}, \quad \text{midY} = \frac{t_0.\text{clientY} + t_1.\text{clientY}}{2}$
  - Distance: $\text{dist} = \sqrt{(t_1.\text{clientX} - t_0.\text{clientX})^2 + (t_1.\text{clientY} - t_0.\text{clientY})^2}$
  - **Pan**: Translates `workspace.scrollLeft -= dx` and `workspace.scrollTop -= dy`.
  - **Zoom**: Scales stage smoothly anchored around `(midX, midY)`.
  - In-flight strokes are cleanly aborted on multi-touch start via `cancelDraw()`.
  - **Multi-Touch Gesture Interruption**: On two-finger `touchstart`, the gesture engine immediately invokes `Konva.DD._endDragBefore(e)` and `transformer.stopDrag()` alongside `cancelDraw()`, eliminating node displacement or drag lockups during zoom/pan gestures.

### 4.2 Desktop Panning Parity
- **Spacebar + Drag**: Holding `Space` transforms cursor to `grab` / `grabbing`, dragging `workspace.scrollLeft` and `scrollTop` on mouse move.
- **Middle-Click Drag**: Middle-mouse button (`e.button === 1`) drag operates identically.

### 4.3 Mobile Safe Areas & Responsive Hierarchy (`static/css/studio.css`)
- **Safe-Area Insets**:
  - `#story-mode-hud`: Pinned with `top: max(14px, calc(env(safe-area-inset-top, 0px) + 8px)) !important;` to clear notches and Dynamic Islands.
  - `.bottom-tool-dock`: Positioned with `bottom: calc(12px + env(safe-area-inset-bottom, 0px)) !important;`.
  - Mobile bottom drawers (`#baba-panel`, `#shapes-panel`, `#layers-panel`): Given `padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));`.
- **Dock & Shelf Separation in Standard Mode**:
  In standard mode on mobile ($\le 768\text{px}$), `.contextual-tool-shelf` sits above `.bottom-tool-dock` at `bottom: calc(74px + env(safe-area-inset-bottom, 0px)) !important;`, preventing toolbar overlap. In story mode, it transitions to `bottom: calc(14px + env(safe-area-inset-bottom, 0px)) !important;`.
- **Unified 768px Breakpoint**: Merged disparate `767px` and `768px` media queries to guarantee consistent bottom-sheet styling across iPads and portrait tablets.
- **Overscroll Freedom**: `.canvas-stage-wrap` maintains generous bottom padding (80px 100px 300px 100px) so 9:16 portrait artboards scroll clear of bottom docks.

---

## 5. Immersive Story Mode

Snapchat/Instagram-style full-bleed composing mode for vertical (9:16) creation.

### 5.1 State Machine & Centered Top HUD Capsule
- **Activation**: Toggled via `#btn-story-mode` in the Topbar, `#btn-exit-story-mode` in the floating HUD, or `Escape`.
- **Body Class**: Applies `.story-mode` to `document.body`.
- **Top Chrome Collapse**: `header.topbar`, `header`, and `#sovereign-ecosystem-topbar` are set to `display: none !important`.
- **Centered Top HUD Capsule**: `#story-mode-hud` appears as a unified floating glassmorphic capsule pinned at the top:
  `[ ✕ Exit ] | [ ↩ ] [ ↪ ] | [ 💾 Save ] [ 🎵 ] [ ↗ Export ]`
  - Positioned via `position: fixed !important; top: max(14px, calc(env(safe-area-inset-top, 0px) + 8px)) !important; left: 50% !important; transform: translateX(-50%) !important; z-index: 100 !important;`.
  - Bound to direct `click` and `touchend` event handlers for exit, undo, redo, direct save (`project_save`), audio bed popover, and export actions.
- **Fullscreen API**: Automatically requests HTML5 Fullscreen on mobile devices ($\le 768\text{px}$) with safe vendor prefixes (`webkitRequestFullscreen`) and rejection guards.

### 5.2 Right-Edge Vertical Floating Tool Rail
- `.bottom-tool-dock` transitions from a bottom dock to a vertical floating rail along the right edge (`top: 50% !important; right: 12px !important; transform: translateY(-50%) !important; flex-direction: column !important;`).
- Tool buttons collapse into 40×40px circular action icons with labels hidden.
- `fitStage()` automatically sets padding to `0px`, scaling 9:16 artboards edge-to-edge.

### 5.3 Mobile Auto-Story Mode Posture
- **Viewport Detection (`evaluateMobileStoryPosture`)**: On mobile portrait viewports ($\le 768\text{px}$ width and height > width), new collage projects automatically launch in Immersive Story Mode.
- **Zero-Flash `<head>` Preload**: Inline `<script>` in `<head>` applies `html.preload-story-mode` before DOM rendering to prevent visual reflow.
- **Session Dismissal Memory**: Explicit user exit from story mode records `sessionStorage.setItem('draw_story_mode_dismissed', 'true')`, respecting user choice for the remainder of the session.

---

## 6. Layer Management, Underdraw Tap-Cycling & Selection Architecture

### 6.1 Selection Micro-Action Pill (`#selection-zorder-chips`) & `< 400px` Compact Mode
Replaces verbose buttons with an ergonomic glassmorphic floating pill positioned by `positionZOrderChips()` directly above or below the active selection bounding box:
`[ ▲ ] [ ▼ ] [ 🔒 ] [ ••• ] ( [ ⤓ ] [ ⭐ ] ) [ ✕ ]`
- `[ ▲ ]` (Bring Forward): Nudges layer higher in the z-stack (`moveLayer(id, -1)`).
- `[ ▼ ]` (Send Backward): Nudges layer lower in the z-stack (`moveLayer(id, 1)`).
- `[ 🔒 ]` / `[ 🔓 ]`: Real-time aspect ratio constraint lock toggle.
- `[ ✕ ]`: Delete layer with clean undo history.
- **Compact `< 400px` Overflow Grouping**:
  On viewports $< 400\text{px}$ (e.g. iPhone SE at 375px), secondary actions `[ ⤓ ]` (Merge Down) and `[ ⭐ ]` (Bake Sticker) collapse into `#selection-more-actions`, toggled by `[ ••• ]` (`#btn-node-more`). On screens $\ge 400\text{px}$, all 6 buttons remain inline with `#btn-node-more` hidden.
- **Dynamic Measurement**: `positionZOrderChips()` measures live `zOrderChips.getBoundingClientRect().width` whenever the overflow group toggles, guaranteeing exact edge clamping against vertical tool rails.

### 6.2 Underdraw Tap-Cycling Engine (`static/js/engine/transformer.js`)
Because `Konva.Transformer` uses `shouldOverdrawWholeArea: true`, tapping inside an active selection's bounding box previously swallowed hits meant for smaller layers underneath.
1. **Pointer-Down Coordinate Tracking**: When a touch or click lands on transformer chrome (`back` shape), `state.transformerDownPos` and `state.transformerDownStagePos` are recorded.
2. **Clean Tap Detection**: On release, if `Math.hypot(upPos.x - downPos.x, upPos.y - downPos.y) < 4`:
   - Queries `stage.getAllIntersections(rawPos)` and checks bounding boxes of unlocked visible layers.
   - Maps hits to layer entries in top-to-bottom z-order.
   - If 2 or more unlocked layers intersect, cycles selection to the next layer beneath `state.selectedId` (wrapping back to the top layer after the bottom-most hit).
   - Displays a brief, non-intrusive floating badge (`.layer-cycle-toast`): `Layer: <name> (<index>/<total>)`.

### 6.3 Shape Clipping Masks (`static/js/engine/clipping.js`)
Allows image, GIF, sticker, and floating video layers to be geometrically clipped:
- **Geometry Types**:
  - `none`: Default rectangular layer bounds.
  - `circle`: Elliptical/circular cutout matching layer dimensions (`ctx.arc`).
  - `squircle`: Smooth rounded squircle cutout (`ctx.roundRect` or cubic bezier curve fallback with $r = \min(w, h) \times 0.22$).
  - `star`: 5-pointed star clipping polygon.
- **Contextual Shelf Integration**: `#media-mask-toolbar` presents mask selector pills `[ None ] [ ⚪ Circle ] [ ▢ Squircle ] [ ⭐ Star ]`.
- **Persistence**: Persisted as `entry.clipMask` in `serializeEntry()` and restored in `createNodeFromAttrs()`.

### 6.4 Aspect Ratio Guard (`lockAspectRatio`)
- `lockAspectRatio = true` for media (images, stickers, GIFs, floating videos) and proportional shapes (`circle`, `star`).
- `lockAspectRatio = false` for freeform shapes (`rect`, `bubble`, `arrow`, `line`) and text.
- Reconfigures transformer between 4 corner anchors (locked) and 8 resizing anchors (unlocked).

### 6.5 Layer Merging Engine (`mergeDown`)
Flattens a layer into the layer directly beneath it:
1. Validates against merging background plates or locked layers.
2. Computes the stage-coordinate bounding box union of both nodes.
3. Renders the two layers onto an offscreen canvas at 1:1 pixel resolution with transparent background.
4. Replaces original nodes with a single `Konva.Image` node, preserving z-stack order and undo/redo reversibility.

### 6.6 "Bake to Baba Sticker" Forge Pipeline (`bakeToSticker`)
Extracts any canvas artwork or merged group into a standalone sticker:
1. Renders the element on an offscreen transparent canvas with 8px padding.
2. `#sticker-forge-modal` presents a transparency checkerboard preview, pixel dimensions, and naming input.
3. `[ Save to Device ]`: Downloads PNG via mobile Web Share or native anchor.
4. `[ Send to Baba Vault ]`: Persists the sticker payload directly into client IndexedDB `babaVault` (`baba_custom_vault`).

---

## 7. Expressive Brush & Typographic Palette

### 7.1 Neon Glow Brush
Renders glowing neon tube strokes utilizing Konva's native shadow blur and opacity pipeline (`shadowBlur: 14`, `shadowColor: activeColor`, `shadowOpacity: 0.9`). Persisted with `brushStyle: "glow"`.

### 7.2 Rainbow Pen
Draws dynamic multi-colored strokes that cycle through the full HSL color spectrum (`hsl(${hue}, 100%, 50%)`). Grouped under an atomic `Konva.Group` layer entry (`type: "rainbow"`), ensuring unified transforms and history.

### 7.3 Curated 6-Font Typographic Palette
Loaded in `templates/canvas/studio.html` with `display=swap`:
1. **Inter** (`sans-serif`): Clean modern UI standard.
2. **Playfair Display** (`serif`): Editorial serif.
3. **Anton** (`impact`): Bold poster headline caps.
4. **Comic Neue** (`casual`): Rounded comic typography.
5. **Caveat** (`handwriting`): Natural cursive script.
6. **Press Start 2P** (`pixel`): 8-bit retro arcade pixel lettering.

### 7.4 Floating Text Done Accessory (`#btn-text-done`)
Pinned above `#canvas-text-editor` during inline text editing, allowing mobile users to dismiss the virtual keyboard and commit changes in one tap.

---

## 8. Audio Soundtrack Bed & Filter Gallery

### 8.1 Single Looping Audio Soundtrack Bed (`static/js/engine/audio.js`)
Free of multi-track timeline bloat, `iyou_draw` provides a single looping soundtrack bed that plays in the background and multiplexes cleanly into WebM animated exports.

- **Audio Routing Architecture**:
  - Singleton `AudioContext` lazily initialized on first user gesture.
  - Master `GainNode` connected to **both**:
    1. `audioCtx.destination` (for speaker preview monitoring), and
    2. `streamDest = audioCtx.createMediaStreamDestination()` (for WebM recorder capture).
- **Procedural Web Audio Synth Loops (`PRESET_TRACKS`)**:
  Three 100% zero-asset, deterministic procedural loops pre-rendered into `AudioBuffer`s:
  1. `'lofi'` (*Lo-Fi Chill*): Warm low-pass triangle chord progression + soft pulse at 82 BPM.
  2. `'cyber'` (*Cyber Pulse*): Arpeggiated minor synth bassline + crisp hi-hat tick at 118 BPM.
  3. `'cosmic'` (*Cosmic Pad*): Detuned ambient fifths pad with continuous sinusoidal LFO sweep.
- **Local Audio File Import**: `loadAudioFile(file)` streams custom `.mp3` or `.wav` files via `<audio loop crossorigin="anonymous">` connected to a `MediaElementAudioSourceNode`.
- **Soundtrack UI Popover (`#audio-bed-popover`)**: Sleek glassmorphic popover featuring preset pills, file upload, volume slider, track title, and play/pause controls.
- **Manifest Persistence**: Serialized as `manifest.audioBed` (`{ mode, presetId, name, volume }`) and restored upon project reload.

### 8.2 One-Tap Filter Gallery & Custom Konva Pixel Filters (`static/js/engine/effects.js`)
Custom pixel-level filters registered directly on `window.Konva.Filters`:
- **`Kaleidoscope`**: Symmetrically mirrors the top-left quadrant (`0..w/2, 0..h/2`) into the top-right, bottom-left, and bottom-right quadrants of `imageData.data`.
- **`CyberNeon`**: Boosts contrast and shifts RGB channels toward vibrant magenta/cyan highlights with deep violet shadows.
- **`RetroVHS`**: Adds warm golden/magenta analog tint with subtle horizontal scanline modulation.
- **`Duotone`**: Maps luminance into a high-contrast deep violet-to-fuchsia/cyan duotone ramp.
- **`Psychedelic`**: Applies high-saturation channel rotation and solarized color inversion.
- **UI & Persistence**:
  - Horizontal preset strip `#filter-preset-strip` inside `#effects-toolbar` with 40px mobile touch targets.
  - Accessible via `[ ✨ Filters ]` in `#media-mask-toolbar`, `#video-toolbar`, and layer rows in `renderLayers()` (including locked background plates via `state.selectedFilterEntry`).
  - Persisted in project manifests via `entry.filterPreset`.

---

## 9. Media & Export Pipeline

### 9.1 Isolated 1:1 Animated WebM Export with Audio Multiplexing (`exportAnimatedLoop`)
1. Allocates an offscreen recording canvas `recCanvas` matching the exact logical dimensions of the project (`canvasW` × `canvasH`, e.g. 1080×1920).
2. Captures stream at 30 FPS: `const videoStream = recCanvas.captureStream(30)`.
3. **Audio Stream Multiplexing**: If `hasActiveAudioBed()` is true, starts audio playback via `startAudioForExport()`, extracts `audioTrack` from `streamDest`, and constructs `new MediaStream([videoTrack, audioTrack])`.
4. Selects audio-capable codecs (`video/webm;codecs=vp9,opus`, `video/webm;codecs=vp8,opus`, `video/webm`, `video/mp4`) with fallback to video-only if unsupported.
5. Detaches transformers and normalizes stage scale to 1:1.
6. Clears buffer and draws layer frames continuously into `recCanvas`.
7. In `cleanup()`, calls `stopAudioPlayback()` to halt background audio and restores original stage scale, dimensions, and selection.

### 9.2 Mobile Web Share API Integration (`dispatchExportFile`)
Checks `navigator.canShare({ files: [file] })`:
- Mobile devices (iOS Safari, Android Chrome) present the native OS share sheet ("Save Image", "Save Video", AirDrop, messaging).
- Automatically falls back to standard anchor download (`triggerNativeDownload`) on desktop.

### 9.3 Server-Side Project Previews
- **Endpoint**: [`/canvas/api/projects/<pk>/preview.png`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/urls.py)
- **View**: `project_preview_image` in [`apps/canvas/views.py`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/views.py) serves cached raw `image/png` or `image/jpeg` thumbnails.

---

## 10. Static Asset Compilation & PWA

`iyou_draw` strictly complies with **Sovereign Ecosystem Rule 7 (Elimination of Runtime CSS Compilers)**. Runtime compiler scripts like `https://cdn.tailwindcss.com` are completely barred.

### 10.1 Asset Pipeline Configuration
- **Source**: [`static/css/input.css`](file:///Users/macuser/CODE_BASE/iyou_draw/static/css/input.css)
- **Tailwind Config**: [`tailwind.config.js`](file:///Users/macuser/CODE_BASE/iyou_draw/tailwind.config.js) (CommonJS `module.exports`)
- **Compiled Target**: Minified standalone stylesheet [`static/css/output.css`](file:///Users/macuser/CODE_BASE/iyou_draw/static/css/output.css)
- **Build Scripts** ([`package.json`](file:///Users/macuser/CODE_BASE/iyou_draw/package.json)):
  ```bash
  # Compile static output
  npm run build:css

  # Watch mode during UI development
  npm run watch:css
  ```

### 10.2 Mobile Form Field Auto-Zoom Prevention
iOS Safari automatically zooms into the document when any form input has a computed `font-size < 16px`. In [`static/css/studio.css`](file:///Users/macuser/CODE_BASE/iyou_draw/static/css/studio.css):
```css
.studio input,
.studio textarea,
.studio select,
#canvas-text-editor,
.text-tool-input {
  font-size: 16px !important;
  touch-action: manipulation;
}
```

### 10.3 PWA Service Worker (`static/js/sw.js`)
- Cache version: `'iyou-draw-v1.2.0-' + Date.now()`
- Precaches all 19 ES6 engine modules under `/static/js/engine/` along with `/static/js/canvas_engine.js`.
- Automatically purges stale caches on activation and claims clients.

---

## 11. URL Routing & API Contracts

| Method | Path Pattern | Name | Handler View | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | `core:home` | `core.views.home` | Sovereign home gallery & authenticated project feed |
| `GET` | `/canvas/studio/` | `canvas:studio` | `canvas.views.studio` | Clean studio workspace for new collages |
| `GET` | `/canvas/studio/<pk>/` | `canvas:studio_project`| `canvas.views.studio` | Studio workspace loading existing project |
| `POST` | `/canvas/api/projects/save/?` | `canvas:project_save` | `canvas.views.project_save` | Dual trailing-slash/slashless save API |
| `GET` | `/canvas/api/projects/<pk>/` | `canvas:project_detail`| `canvas.views.project_detail` | Project manifest JSON payload |
| `GET` | `/canvas/api/projects/<pk>/preview.png` | `canvas:project_preview` | `canvas.views.project_preview_image` | Binary image preview thumbnail |
| `GET` | `/canvas/api/stickers/baba/` | `canvas:stickers_catalog` | `canvas.views.stickers_catalog` | Starter stickers catalog manifest |
| `GET` | `/canvas/api/stickers/drawer/` | `canvas:stickers_drawer` | `canvas.views.stickers_drawer` | Authenticated user's Baba drawer packs |
| `GET` | `/oidc/authenticate/` | `oidc_authentication_init` | `apps.core.auth_pkce.oidc_init` | PKCE authentication challenge initiator |
| `GET` | `/oidc/callback/` | `oidc_authentication_callback` | `apps.core.auth_pkce.oidc_callback` | Authorization code verifier exchange |
| `GET/POST` | `/oidc/logout/` | `oidc_logout` | `apps.core.auth_pkce.oidc_logout` | Session teardown & home redirection |

---

## 12. Verification & Test Suite

Run system checks, module syntax audits, and the full automated test suite using `uv`:

```bash
# 1. Verify Django configuration and model checks (0 issues)
uv run python manage.py check

# 2. Run Django test suite (88 tests, green)
uv run python manage.py test

# 3. Run Pytest unit and integration test suite (73 tests, green)
PYTHONPATH=apps DJANGO_SETTINGS_MODULE=config.settings uv run pytest apps/canvas/tests/

# 4. Verify static CSS compilation (zero runtime CDN)
npm run build:css

# 5. Verify JavaScript native ES6 module syntax (all 20 files)
for f in static/js/canvas_engine.js static/js/engine/*.js; do node --input-type=module --check < "$f" || exit 1; done
```
