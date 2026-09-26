# iyou_draw — Developer Guide & Canonical Architecture Reference

> **Single Source of Truth** for the architecture, authentication contracts, canvas engine, navigation mechanics, export pipelines, and sovereign ecosystem standards of `iyou_draw`.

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
| **Media Export** | `MediaRecorder` + `HTMLCanvasElement.captureStream` | Client-side 1:1 native WebM animated recording |
| **Asset Sovereignty** | Blossom (BUD-01 PUT) + Web Crypto SHA-256 | Content-addressed blob store and Nostr NIP-94 metadata export |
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

---

## 4. Immersive Story Mode

Snapchat/Instagram-style full-bleed composing mode for vertical (9:16) creation.

### 4.1 State Machine & HUD Collapse
- **Activation**: Toggled via `#btn-story-mode` in the Topbar, `#btn-exit-story-mode` in the floating HUD, or `Escape`.
- **Body Class**: Applies `.story-mode` to `document.body`.
- **Top Chrome Collapse**: `header.topbar`, `header`, and `#sovereign-ecosystem-topbar` are set to `display: none !important`.
- **Minimal Story HUD**: `#story-mode-hud` appears as a glassmorphic floating top pill (`z-index: 50`) providing `✕ Exit Story` and quick `Undo`/`Redo` buttons.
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

---

## 5. Media & Export Pipeline

### 5.1 Isolated 1:1 Animated WebM Export (`exportAnimatedLoop`)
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
6. Upon recording completion or error, `cleanup()` restores original stage scale, position, dimensions, reattaches transformers, and re-renders.

### 5.2 Server-Side Project Previews
- **Endpoint**: [`/canvas/api/projects/<pk>/preview.png`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/urls.py#L12)
- **View**: `project_preview_image` in [`apps/canvas/views.py`](file:///Users/macuser/CODE_BASE/iyou_draw/apps/canvas/views.py#L95) decodes the base64 thumbnail stored on `CanvasProject.thumbnail` and serves raw `image/png` or `image/jpeg` with `Cache-Control: public, max-age=86400`.
- **Card Previews**: [`templates/core/home.html`](file:///Users/macuser/CODE_BASE/iyou_draw/templates/core/home.html) renders responsive cards (`aspect-[4/3]`) loading artwork previews with lazy loading and fallback placeholders.

---

## 6. Static Asset Compilation (Ecosystem Rule 7)

`iyou_draw` strictly complies with **Sovereign Ecosystem Rule 7 (Elimination of Runtime CSS Compilers)**. Runtime compiler scripts like `https://cdn.tailwindcss.com` are completely barred.

### 6.1 Asset Pipeline Configuration
- **Source**: [`static/css/input.css`](file:///Users/macuser/CODE_BASE/iyou_draw/static/css/input.css) contains `@tailwind base; @tailwind components; @tailwind utilities;`.
- **Tailwind Config**: [`tailwind.config.js`](file:///Users/macuser/CODE_BASE/iyou_draw/tailwind.config.js) configured with `darkMode: 'class'`, content scanning across templates, JS, and Python views, and the ecosystem fuchsia palette.
- **Compiled Target**: Minified standalone stylesheet [`static/css/output.css`](file:///Users/macuser/CODE_BASE/iyou_draw/static/css/output.css) (33KB).
- **Build Scripts** ([`package.json`](file:///Users/macuser/CODE_BASE/iyou_draw/package.json)):
  ```bash
  # Compile static output
  npm run build:css
  # or
  npx tailwindcss -i ./static/css/input.css -o ./static/css/output.css --minify

  # Watch mode during UI development
  npm run watch:css
  ```

### 6.2 Mobile Form Field Auto-Zoom Prevention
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

---

## 7. URL Routing & API Contracts

| Method | Path Pattern | Name | Handler View | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | `core:home` | `core.views.home` | Sovereign home gallery & authenticated project feed |
| `GET` | `/canvas/studio/` | `canvas:studio` | `canvas.views.studio` | Clean studio workspace for new collages |
| `GET` | `/canvas/studio/<pk>/` | `canvas:studio_project`| `canvas.views.studio` | Studio workspace loading existing project |
| `POST` | `/canvas/api/projects/save/?` | `canvas:project_save` | `canvas.views.project_save` | Dual trailing-slash/slashless save API |
| `GET` | `/canvas/api/projects/<pk>/` | `canvas:project_detail`| `canvas.views.project_detail` | Project manifest JSON payload |
| `GET` | `/canvas/api/projects/<pk>/preview.png` | `canvas:project_preview` | `canvas.views.project_preview_image` | Binary image preview thumbnail |
| `GET` | `/canvas/api/stickers/baba/` | `canvas:stickers_catalog` | `canvas.views.stickers_catalog` | Starter stickers catalog manifest |
| `GET` | `/oidc/authenticate/` | `oidc_authentication_init` | `apps.core.auth_pkce.oidc_init` | PKCE authentication challenge initiator |
| `GET` | `/oidc/callback/` | `oidc_authentication_callback` | `apps.core.auth_pkce.oidc_callback` | Authorization code verifier exchange |
| `GET/POST` | `/oidc/logout/` | `oidc_logout` | `apps.core.auth_pkce.oidc_logout` | Session teardown & home redirection |

---

## 8. Verification & Test Suite

Run system checks and the full automated test suite using `uv`:

```bash
# 1. Verify Django configuration and model checks (0 issues)
uv run python manage.py check

# 2. Run all unit tests (42 tests, green)
uv run python manage.py test

# 3. Verify static CSS compilation (zero runtime CDN)
npm run build:css
```
