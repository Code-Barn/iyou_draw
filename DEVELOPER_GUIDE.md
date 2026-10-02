# iyou_draw — Developer Guide & Canonical Architecture Reference

> **Single Source of Truth** for the architecture, authentication contracts, canvas engine, navigation mechanics, expressive brush suites, layer merging, sticker forge pipelines, and sovereign ecosystem standards of `iyou_draw`.

---

## 1. System Architecture & Tech Stack

`iyou_draw` is a multi-layer collage, sovereign sticker art, vector illustration, and animated composition studio built for the Sovereign Mesh Ecosystem.

| Subsystem | Technology | Architectural Role |
| :--- | :--- | :--- |
| **Backend Framework** | Django 5.2 (`uv`-managed) | ORM models, session auth, REST APIs, template hydration |
| **Package Management** | `uv` (`pyproject.toml`, `uv.lock`) | Hermetic, reproducible Python environment |
| **Database** | SQLite3 (default) / PostgreSQL | Persistence for `CanvasProject` records and user art |
| **Image Processing** | Pillow (PIL) | Server-side image decoding, thumbnail inspection, header verification |
| **Canvas Engine** | Konva.js 9.3 | Hardware-accelerated 2D scene graph, node transformations, event propagation |
| **GIF Pipeline** | `omggif` (bare `GifReader`) | Frame-accurate animated GIF decoding into `ImageData` buffers |
| **Media Export** | `MediaRecorder` + `HTMLCanvasElement.captureStream` | Client-side 1:1 native WebM animated recording & mobile Web Share |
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
- **Session Auto-Creation**: If an unauthenticated guest saves a project via [`/canvas/api/projects/save/?`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/views.py#L22), `request.session.save()` guarantees a persistent session key, associating the saved `CanvasProject` with `request.session.session_key`.
- **Seamless User Elevation**: If an unauthenticated user subsequently completes OIDC PKCE authentication, any project created within that session can be claimed by associating `project.user = request.user`.
- **Gallery Feed Filtering**: The home gallery ([`apps/core/views.py`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/core/views.py)) renders projects filtered by `user=request.user` for authenticated users, and `session_key=request.session.session_key` for guests, displaying their recent artwork cards on `home.html`.

---

## 3. Canvas Navigation & Gesture Engine

The canvas engine in [`static/js/canvas_engine.js`](file:///Users/macuser/CODE_BASE/iyou_draw/static/js/canvas_engine.js) delivers desktop and mobile touch parity with continuous panning, pinch-to-zoom, and floating dock clearance.

### 3.1 Two-Finger Pan & Pinch-to-Zoom
- **Multi-Touch Detection**: Touch listeners on `#workspace` check `e.touches.length === 2`:
  - Midpoint Calculation:
    $$\text{midX} = \frac{t_0.\text{clientX} + t_1.\text{clientX}}{2}, \quad \text{midY} = \frac{t_0.\text{clientY} + t_1.\text{clientY}}{2}$$
  - Distance Delta:
    $$\text{dist} = \sqrt{(t_1.\text{clientX} - t_0.\text{clientX})^2 + (t_1.\text{clientY} - t_0.\text{clientY})^2}$$
  - **Pan**: Translates `workspace.scrollLeft -= dx` and `workspace.scrollTop -= dy`.
  - **Zoom**: Multiplies current stage scale by $\text{factor} = \frac{\text{newDist}}{\text{prevDist}}$, anchored smoothly around `(midX, midY)`.
  - In-flight brush strokes are cleanly aborted on multi-touch start via `cancelDraw()`.
  - **Multi-Touch Gesture Interruption**: On two-finger `touchstart`, the gesture engine immediately invokes `Konva.DD._endDragBefore(e)` and `transformer.stopDrag()` alongside `cancelDraw()`. This completely breaks any in-flight single-finger node drag operations before the pinch-to-zoom calculation begins, eliminating layer displacement or touch lockups during zoom/pan gestures.
  - Single-finger touch (`e.touches.length === 1`) remains dedicated to drawing, selecting, and manipulating nodes.

### 3.2 Desktop Panning Parity
- **Spacebar + Drag**: Holding `Space` transforms the workspace cursor to `grab` / `grabbing`, dragging `workspace.scrollLeft` and `scrollTop` on mouse move.
- **Middle-Click Drag**: Middle-mouse button (`e.button === 1`) drag operates identically.
- Selection clearing is protected via `didPan` debouncing in `onStageClick`.

### 3.3 Overscroll Freedom & Toolbar Clearance
- `.canvas-stage-wrap` in [`static/css/studio.css`](file:///Users/macuser/CODE_BASE/iyou_draw/static/css/studio.css) maintains generous bottom padding:
  ```css
  .canvas-stage-wrap {
    padding: 80px 100px 300px 100px;
  }
  ```
- This 300px vertical buffer guarantees that a 9:16 portrait artboard can scroll upward well clear of the floating bottom dock (>160px clearance), eliminating tool obstruction.
- `fitStage()` calculates viewport dimensions and centers the artboard cleanly while preserving vertical scroll freedom.

### 3.4 Touch & Viewport Hardening
- **Flex-Centering Stage Layout**: `#workspace` and `#stage-wrap` utilize flex centering with responsive clearance to eliminate header squish and artboard clipping on compact mobile viewports.
- **Double-Tap Auto-Fit & Re-Center**: Rapid double-tap on `#workspace` (or double-click on empty canvas space) smoothly triggers `fitStage()` and `centerStage()`.
- **Canvas-Tap Drawer Dismissals**: Tapping or clicking empty canvas space automatically dismisses open side panels (`#baba-panel`, `#shapes-panel`) without creating stray brush strokes or unintended text nodes.
- **Brush Selection Safety Guard**: While a node is selected, pointer-down events on that node or its transformer handles suppress painting and delegate directly to transformer drag/resize.

### 3.5 Selection-Gated Dragging & Touch Defenses
- **Selection-Gated Dragging**: In [`static/js/canvas_engine.js`](file:///Users/macuser/CODE_BASE/iyou_draw/static/js/canvas_engine.js), layer nodes maintain `node.draggable(false)` by default. Only upon explicit selection (`selectNode(id)`) is `node.draggable(true)` assigned to the active node (`e.id === id && !e.locked`). When `deselect()` is called or when touching empty canvas space, all layer nodes revert to `node.draggable(false)`. This eliminates accidental drags while panning or freehand drawing.
- **Defensive Pointerdown Coordinates Guard**: `stage.on("pointerdown")`, `startDraw(pos)`, and `moveDraw()` strictly guard pointer coordinate calculations. If `stage.getPointerPosition()` or `rawPos` is undefined (such as during multi-finger touch cancel or WebKit synthetic touch dispatch), handlers return immediately, preventing runtime `TypeError` crashes.

---

## 4. Immersive Story Mode

Snapchat/Instagram-style full-bleed composing mode for vertical (9:16) creation.

### 4.1 State Machine & Centered Top HUD Capsule
- **Activation**: Toggled via `#btn-story-mode` in the Topbar, `#btn-exit-story-mode` in the floating HUD, or `Escape`.
- **Body Class**: Applies `.story-mode` to `document.body`.
- **Top Chrome Collapse**: `header.topbar`, `header`, and `#sovereign-ecosystem-topbar` are set to `display: none !important`.
- **Centered Top HUD Capsule**: `#story-mode-hud` appears as a unified floating glassmorphic capsule pinned at the top:
  `[ ✕ Exit ] | [ ↩ ] [ ↪ ] | [ 💾 Save ] [ ↗ Export ]`
  - Positioned via `position: fixed !important; top: 14px !important; left: 50% !important; right: auto !important; transform: translateX(-50%) !important; z-index: 100 !important;`.
  - Configured with `pointer-events: auto !important` on both capsule container and buttons, with `touch-action: manipulation !important` to ensure immediate responsiveness.
  - Bound to direct `click` and `touchend` event handlers for exit, undo, redo, direct save (`project_save`), and export actions.
- **Fullscreen API**: Automatically requests HTML5 Fullscreen on mobile devices ($\le 768\text{px}$).

### 4.2 Right-Edge Vertical Floating Tool Rail
- `#toolbar` / `.bottom-tool-dock` transitions from a bottom dock to a vertical floating rail along the right edge:
  ```css
  body.story-mode .bottom-tool-dock,
  body.story-mode #toolbar {
    top: 50% !important;
    right: 12px !important;
    transform: translateY(-50%) !important;
    flex-direction: column !important;
    border-radius: 9999px !important;
    padding: 6px !important;
    gap: 8px !important;
  }
  ```
- Tool buttons collapse into 40×40px circular action icons with labels hidden (`.label { display: none !important; }`).
- `fitStage()` automatically sets padding to `0px`, scaling 9:16 artboards edge-to-edge.

### 4.3 Mobile Auto-Story Mode Posture
- **Viewport Detection (`evaluateMobileStoryPosture`)**: On mobile portrait viewports ($\le 768\text{px}$ width and height > width), new collage projects automatically launch in Immersive Story Mode.
- **Zero-Flash `<head>` Preload**: Inline `<script>` in `<head>` applies `html.preload-story-mode` before DOM rendering to prevent visual reflow or layout jumps.
- **Session Dismissal Memory**: Explicit user exit from story mode records `sessionStorage.setItem('draw_story_mode_dismissed', 'true')`, respecting user choice for the remainder of the session.

### 4.4 iOS WebKit Fullscreen & Touch Defenses
- **Defensive Fullscreen Execution**: iOS Safari does not support `Element.requestFullscreen` on standard elements (throwing `TypeError: el.requestFullscreen is not a function`). In `toggleStoryMode(enable)`, fullscreen requests are defensively wrapped in vendor-prefixed feature detection (`webkitRequestFullscreen`, `mozRequestFullScreen`, `msRequestFullscreen`) inside a `try/catch` and safe promise rejection handler (`p.catch(function() {})`), ensuring PWA and mobile Safari users never experience runtime execution halt.
- **Null-Guarded Pointerdown Calculation**: Mobile WebKit touch sequences can fire pointerdown events with null pointer positions. Coordinates are sanitized before drawing starts, guaranteeing `startDraw(pos)` is never invoked with uninitialized coordinates.

---

## 5. Expressive Brush & Typographic Palette

### 5.1 Neon Glow Brush
- Renders glowing neon tube strokes utilizing Konva's native shadow blur and opacity pipeline:
  ```javascript
  shadowBlur: 14,
  shadowColor: activeColor,
  shadowOpacity: 0.9,
  lineCap: "round",
  lineJoin: "round"
  ```
- Persisted cleanly in project manifests with `brushStyle: "glow"`.

### 5.2 Rainbow Pen
- Draws dynamic multi-colored strokes that cycle through the full HSL color spectrum (`hsl(${hue}, 100%, 50%)`) as the pointer or touch moves.
- Groups continuous rainbow segments under an atomic `Konva.Group` layer entry (`type: "rainbow"`), ensuring selection, dragging, z-ordering, and undo/redo treat the stroke as a unified vector entity.

### 5.3 Curated 6-Font Typographic Palette
Loaded in `templates/canvas/studio.html` with `display=swap`:
1. **Inter** (`sans-serif`): Clean, modern UI standard.
2. **Playfair Display** (`serif`): Elegant editorial serif.
3. **Anton** (`impact`): Bold, punchy display caps for poster headlines.
4. **Comic Neue** (`casual`): Friendly, rounded casual comic typography.
5. **Caveat** (`handwriting`): Natural, expressive cursive script.
6. **Press Start 2P** (`pixel`): 8-bit retro arcade pixel lettering.

### 5.4 Floating Text Done Accessory (`#btn-text-done`)
While inline text editing is active on `#canvas-text-editor`, a floating `[ ✓ Done ]` accessory is pinned above the top-right corner of the textarea, allowing mobile users to dismiss the virtual keyboard and commit text changes with a single tap.

---

## 6. Layer Management & Selection Architecture

### 6.1 Selection Micro-Action Pill (`#selection-zorder-chips`)
Replaces verbose forward/backward buttons with an ergonomic glassmorphic floating pill pinned 14px directly above the active node's bounding rectangle:
`[ ▲ ] [ ▼ ] [ 🔒 ] [ ⤓ ] [ ⭐ ] [ ✕ ]`
- `[ ▲ ]` (Bring Forward): Nudges layer higher in the z-stack (`moveLayer(id, -1)`).
- `[ ▼ ]` (Send Backward): Nudges layer lower in the z-stack (`moveLayer(id, 1)`).
- `[ 🔒 ]` / `[ 🔓 ]`: Real-time aspect ratio constraint lock toggle.
- `[ ⤓ ]`: Merge selected layer down into the layer directly beneath it.
- `[ ⭐ ]`: Bake selected layer into an isolated Baba Sticker.
- `[ ✕ ]`: Delete layer with clean undo history.

### 6.2 Aspect Ratio Guard (`lockAspectRatio`)
Prevents accidental distortion during canvas transformations:
- **Default Constraints**:
  - `lockAspectRatio = true` for media (images, Baba stickers, GIFs, floating videos) and proportional shapes (`circle`, `star`).
  - `lockAspectRatio = false` for freeform shapes (`rect`, `bubble`, `arrow`, `line`) and wrapping text.
- **Transformer Reconfiguration**:
  - When locked (`🔒`): `transformer.keepRatio(true)` with 4 corner anchors only (`['top-left', 'top-right', 'bottom-left', 'bottom-right']`).
  - When unlocked (`🔓`): `transformer.keepRatio(false)` with all 8 resizing anchors enabled.
- **Visual Feedback**: `#btn-node-lock-ratio.unlocked` glows in warm amber (`#fbbf24`).
- **Persistence**: Persisted as `lockAspectRatio: Boolean(entry.lockAspectRatio)` in `serializeEntry()` and restored in `createNodeFromAttrs()`.

### 6.3 Layer Merging Engine (`mergeDown`)
Allows flattening a layer into the layer directly beneath it in the z-stack:
1. **Validation**: Guards against merging background plates or locked layers with toast feedback.
2. **Bounding Box Union**: Computes stage-coordinate bounding rectangle covering both `topNode` and `lowerNode`:
   $$\text{minX} = \min(\text{top.x}, \text{lower.x}), \quad \text{minY} = \min(\text{top.y}, \text{lower.y})$$
   $$\text{width} = \max(\text{top.right}, \text{lower.right}) - \text{minX}, \quad \text{height} = \max(\text{top.bottom}, \text{lower.bottom}) - \text{minY}$$
3. **Offscreen 1:1 Raster Flattening**:
   - Isolates the two layers and renders them onto an offscreen canvas at 1:1 pixel resolution with transparent background.
   - Generates PNG data URL: `mergeCanvas.toDataURL('image/png')`.
4. **Node Replacement**:
   - Destroys previous nodes and replaces them with a single `Konva.Image` node positioned at `(minX, minY)` with `width` and `height`.
   - Preserves z-stack ordering, selects the new merged node, and pushes to history for full undo/redo reversibility.

### 6.4 "Bake to Baba Sticker" Forge Pipeline (`bakeToSticker`)
Turns any canvas artwork or merged group into a standalone sticker:
1. **Tightly Cropped Bounding Box**: Calculates tight visual bounding rectangle with 8px padding.
2. **Isolated Render**: Renders the element on an offscreen transparent canvas and extracts a high-res transparent PNG blob.
3. **Sticker Forge Modal (`#sticker-forge-modal`)**:
   - Displays sticker preview over a transparency checkerboard background (`.sticker-forge-preview-wrap`).
   - Displays live pixel dimensions (`W × H px`).
   - Allows naming the custom sticker (`#forge-sticker-name`).
   - `[ Save to Device ]` (`#btn-forge-download`): Downloads `baba_sticker_<title>_<timestamp>.png` (delegates to mobile Web Share on supported devices).
   - `[ Send to Baba Vault ]` (`#btn-forge-vault`): Directly persists the sticker payload to client IndexedDB `babaVault` (`baba_custom_vault`), making it immediately usable in the Stickers panel.

---

## 7. Sovereign Sticker Ecosystem & Baba Integration

### 7.1 Upstream Catalogue & Drawer Proxying
`iyou_draw` communicates with `baba.iyou.me` (or configured `settings.BABA_BASE_URL`):
- `GET /canvas/api/stickers/baba/`: Proxies canonical default sticker pack with static fallback.
- `GET /canvas/api/stickers/drawer/`: Queries the authenticated user's sovereign subscribed sticker collections via `baba.iyou.me/api/v1/users/<did>/drawer/`.

### 7.2 Studio Sticker Picker Sub-Tabs (`#baba-panel`)
- **⭐ Essentials**: The canonical default starter sticker set.
- **Official Volumes**: Curated official themed sticker volumes.
- **📥 My Drawer**: The authenticated user's subscribed sticker packs from `iyou_baba`.
- **🔒 My Vault**: Active tab hydrating custom forged or uploaded stickers directly from client IndexedDB (`babaVault`).

### 7.3 IndexedDB Baba Vault (`babaVault`)
`babaVault` in [`static/js/canvas_engine.js`](file:///Users/macuser/CODE_BASE/iyou_draw/static/js/canvas_engine.js) manages `iyou_draw_stickers` (object store `baba_custom_vault`), guaranteeing offline sticker creation, retrieval, and deletion even when Blossom CDN or upstream servers are unreachable.
- Custom stickers baked via `#sticker-forge-modal` (`[ Send to Baba Vault ]`) are instantly committed to IndexedDB.
- The **🔒 My Vault** tab dynamically queries `babaVault.getAll()`, displaying user-forged stickers with visual previews, deletion triggers, and single-click stamp placement onto the active canvas.

---

## 8. Media & Export Pipeline

### 8.1 Isolated 1:1 Animated WebM Export (`exportAnimatedLoop`)
To eliminate viewport scale distortions (where a live 70% zoom view previously stamped onto an un-cleared canvas), the export engine uses an isolated offscreen canvas:
1. Allocates an offscreen recording canvas `recCanvas` matching the exact logical dimensions of the project (`canvasW` × `canvasH`, e.g. 1080×1920).
2. Captures stream at 30 FPS: `recCanvas.captureStream(30)`.
3. Detaches and hides transformer controls (`transformer.detach()`, `transformer.visible(false)`).
4. Temporarily normalizes stage dimensions and scale to true 1:1:
   ```javascript
   stage.scale({ x: 1, y: 1 });
   stage.position({ x: 0, y: 0 });
   stage.width(canvasW);
   stage.height(canvasH);
   stage.batchDraw();
   ```
5. In the pump loop, clears the buffer before every frame:
   ```javascript
   recCtx.clearRect(0, 0, canvasW, canvasH);
   var layerCanvas = stage.getLayers()[0].getCanvas()._canvas;
   recCtx.drawImage(layerCanvas, 0, 0, canvasW, canvasH);
   ```
6. Dynamic durations supported: `auto`, `4s`, `10s`, `15s`, `30s`, and up to `60s` with memory safety limits.
7. Upon recording completion or error, `cleanup()` restores original stage scale, position, dimensions, reattaches transformers, and re-renders.

### 8.2 Mobile Web Share API Integration (`dispatchExportFile`)
In `exportPng()`, `exportAnimatedLoop()`, and sticker forge download, the export dispatcher checks `navigator.canShare({ files: [file] })`:
- On supported mobile browsers (iOS Safari, Android Chrome), presents the native OS share sheet ("Save Image", "Save to Camera Roll", AirDrop, messaging).
- Automatically falls back to standard anchor download (`triggerNativeDownload`) on desktop.

### 8.3 Server-Side Project Previews
- **Endpoint**: [`/canvas/api/projects/<pk>/preview.png`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/urls.py#L12)
- **View**: `project_preview_image` in [`apps/canvas/views.py`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/views.py) decodes base64 thumbnails stored on `CanvasProject.thumbnail` and serves raw `image/png` or `image/jpeg` with `Cache-Control: public, max-age=86400`.
- **Card Previews**: [`templates/core/home.html`](file:///Users/macuser/CODE_BASE/iyou_draw/templates/core/home.html) renders responsive cards (`aspect-[4/3]`) loading artwork previews with lazy loading and fallback placeholders.

---

## 9. Static Asset Compilation (Ecosystem Rule 7)

`iyou_draw` strictly complies with **Sovereign Ecosystem Rule 7 (Elimination of Runtime CSS Compilers)**. Runtime compiler scripts like `https://cdn.tailwindcss.com` are completely barred.

### 9.1 Asset Pipeline Configuration
- **Source**: [`static/css/input.css`](file:///Users/macuser/CODE_BASE/iyou_draw/static/css/input.css) contains `@tailwind base; @tailwind components; @tailwind utilities;`.
- **Tailwind Config**: [`tailwind.config.js`](file:///Users/macuser/CODE_BASE/iyou_draw/tailwind.config.js) configured with `darkMode: 'class'`, content scanning across templates, JS, and Python views, and the ecosystem fuchsia palette.
- **Compiled Target**: Minified standalone stylesheet [`static/css/output.css`](file:///Users/macuser/CODE_BASE/iyou_draw/static/css/output.css).
- **Build Scripts** ([`package.json`](file:///Users/macuser/CODE_BASE/iyou_draw/package.json)):
  ```bash
  # Compile static output
  npm run build:css
  # or
  npx tailwindcss -i ./static/css/input.css -o ./static/css/output.css --minify

  # Watch mode during UI development
  npm run watch:css
  ```

### 9.2 Mobile Form Field Auto-Zoom Prevention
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
All studio templates lock viewport scale:
```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
```

### 9.3 PWA Service Worker & Cache Invalidation
- **Service Worker (`static/js/sw.js`)**: Registers a dedicated service worker with cache-busting timestamp keys (`CACHE_NAME = 'iyou-draw-v1.0.5-' + Date.now()`).
- **Immediate Cache Purge on Activation**: During worker activation, `caches.keys()` purges all legacy or stale caches before taking active control of clients via `self.clients.claim()`.
- **HTTP Cache Control & Meta Directives**: Studio endpoints in [`apps/canvas/views.py`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/views.py) serve strict `Cache-Control: no-cache, no-store, must-revalidate`, `Pragma: no-cache`, and `Expires: 0` headers, complemented by HTML `<meta http-equiv="Cache-Control">` tags in [`templates/canvas/studio.html`](file:///Users/macuser/CODE_BASE/iyou_draw/templates/canvas/studio.html) to eliminate stale asset caching on mobile WebKit browsers and PWAs.

---

## 10. URL Routing & API Contracts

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

## 11. Verification & Test Suite

Run system checks and the full automated test suite using `uv`:

```bash
# 1. Verify Django configuration and model checks (0 issues)
uv run python manage.py check

# 2. Run Django test suite (85 tests, green)
uv run python manage.py test

# 3. Run Pytest unit and integration test suite (62 tests, green)
PYTHONPATH=apps DJANGO_SETTINGS_MODULE=config.settings uv run pytest apps/canvas/tests/

# 4. Verify static CSS compilation (zero runtime CDN)
npm run build:css

# 5. Verify JavaScript syntax
node --check static/js/canvas_engine.js
```
