# TODO.md — iyou_draw Roadmap & Milestones

---

## 🚀 Release v1.0 Milestone (Completed)

### Ecosystem & Network Sovereignty
- [x] **OIDC PKCE Auth Hardening & Secret Removal**: Secretless public client authentication via `PKCEAuthenticationBackend` in `apps/core/auth_pkce.py` with S256 code challenge exchange, DID provisioning (`did:key:...`), and sovereign admin elevation posture.
- [x] **Canonical IDP URL Routing**: `IDP_BASE_PUBLIC_URL` override enforcing `https://iyou.me` endpoint stability.
- [x] **Static Tailwind Asset Compilation (Rule 7)**: Compiled minified stylesheet (`static/css/output.css`) via Tailwind CLI, eliminating `cdn.tailwindcss.com` runtime compiler scripts.
- [x] **Sovereign Mesh Integration**: Top ecosystem navigation bar (`_ecosystem_bar.html`), standard brand header (`_standard_header.html`), and session cookie isolation (`draw_sessionid` / `draw_csrftoken`).
- [x] **Trailing-Slash & Slashless Save Routes**: Canonical regex `re_path(r"^api/projects/save/?$", ...)` supporting both POST routes without 301 redirects.
- [x] **Content-Addressed Asset Store**: Blossom BUD-01 SHA-256 client hashing and upload pipeline with Nostr NIP-94 kind:1063 metadata builder (`blossom_uploader.js`).
- [x] **Upstream Baba Sticker Integration**: Proxy endpoints for canonical sticker packs (`/canvas/api/stickers/baba/`) and authenticated user drawer packs (`/canvas/api/stickers/drawer/`) with IndexedDB fallback (`babaVault`).

### Canvas & Gesture Engine
- [x] **Two-Finger Touch Navigation**: Fluid 2-finger panning via midpoint calculation `(midX, midY)` and pinch-to-zoom scaling via Euclidean distance ratio.
- [x] **Desktop Panning Parity**: `Spacebar + Drag` navigation and middle-mouse button (`e.button === 1`) drag with `grab`/`grabbing` cursor states.
- [x] **Overscroll Freedom & Toolbar Clearance**: 300px bottom clearance on `.canvas-stage-wrap` guaranteeing vertical clearance (>160px) above floating bottom docks.
- [x] **Mobile Canvas Centering & Responsive Header Squish Prevention**: Flex-centered stage layout preventing viewport clipping and toolbar occlusion.
- [x] **Double-Tap Auto-Fit & Re-Center**: Smooth stage fitting and centering on two-finger double-tap or empty canvas double-click.
- [x] **Canvas-Tap Drawer Dismissal**: Auto-closing `#baba-panel` and `#shapes-panel` on canvas touch/click without creating stray brush strokes.
- [x] **Mobile Form Field Auto-Zoom Lock**: 16px minimum font size and manipulation touch action on all studio inputs, textareas, and `#canvas-text-editor` to prevent iOS Safari auto-zoom.

### Immersive Story Mode & Export
- [x] **Snapchat-Style Immersive Story Mode**: `.story-mode` state machine collapsing topbars, expanding 9:16 canvases full-bleed, snapping the bottom dock into a sleek floating right-hand vertical rail, and auto-entering mobile fullscreen.
- [x] **Auto-Engage Story Mode on Mobile Viewports with Session Memory**: Launches in `.story-mode` on portrait viewports ($\le 768\text{px}$) with zero-flash `<head>` script check and `sessionStorage` dismissal memory.
- [x] **Minimal Story Mode HUD**: Top floating glassmorphic pill (`#story-mode-hud`) with `✕ Exit Story`, `Undo`, and `Redo` controls.
- [x] **Isolated 1:1 Animated WebM Export Pipeline**: Offscreen recording canvas (`recCanvas`) matching native project resolution (`canvasW` × `canvasH`) with per-frame clear and selectable durations up to 60s.
- [x] **Mobile Web Share API Integration**: Native OS share sheet export ("Save Image" / "Save Video" to camera roll) via `navigator.canShare` with desktop download fallback.
- [x] **Server-Side Project Previews**: Binary preview generator (`/canvas/api/projects/<pk>/preview.png`) powering responsive artwork preview cards on `home.html`.

### Expressive Brush & Typographic Suite
- [x] **Curated 6-Font Typography Suite**: Integrated Google Fonts (`Inter`, `Playfair Display`, `Anton`, `Comic Neue`, `Caveat`, `Press Start 2P`) with `display=swap`.
- [x] **Mobile Text Done Accessory**: Floating `[ ✓ Done ]` button pinned to `#canvas-text-editor` for virtual keyboard dismissal.
- [x] **Neon Glow Brush**: Luminous tube strokes utilizing Konva `shadowBlur: 14`, `shadowColor: activeColor`, `shadowOpacity: 0.9`.
- [x] **Rainbow Pen**: Dynamic multi-colored strokes cycling through HSL spectrum grouped into atomic `Konva.Group` layers for unified transforms and history.

### Layer Manipulation & Sticker Forge
- [x] **Micro Selection Action Pill**: Glassmorphic floating pill `[ ▲ ] [ ▼ ] [ 🔒 ] [ ⤓ ] [ ⭐ ] [ ✕ ]` pinned 14px above selection bounding box.
- [x] **Aspect Ratio Guard & Proportions Toggle**: Default locked aspect ratio for media and proportional shapes, 4-corner vs. 8-handle transformer reconfiguration, and `[ 🔒 ]` / `[ 🔓 ]` toggle.
- [x] **Layer Merging ("Merge Down") Engine**: 1:1 offscreen union raster flattening replacing adjacent layers with a unified `Konva.Image` node with full Undo/Redo.
- [x] **"Bake to Baba Sticker" Forge Pipeline**: Isolated visual bounding-box extraction, transparent PNG generation, `#sticker-forge-modal`, and direct persistence to client IndexedDB `babaVault` (`baba_custom_vault`).

### Stabilization & Mobile Parity Hardening
- [x] **Centered Top HUD Capsule**: Unified floating capsule with Exit, Undo/Redo, direct Save, and Export triggers.
- [x] **Multi-Touch Pinch-to-Zoom Stabilization**: Intercepted two-finger touches to halt `Konva.DD` dragging and selection-gated layer dragging.
- [x] **Contextual Inspector Normalization**: Restored responsive text and shape property shelves with scale-normalized font sizing.
- [x] **Baba Vault Integration**: Unlocked the "🔒 My Vault" tab in `#baba-panel` for custom baked sticker placement.
- [x] **Anonymous Session Persistence**: Added `session_key` tracking to `CanvasProject` and enabled guest artwork display on `home.html`.
- [x] **iOS WebKit & PWA Stabilization**: Resolved mobile fullscreen runtime exceptions and cache-busted `sw.js`.
- [x] **Full Test Suite Baseline**: Stabilized at 85/85 tests green.

---

## 🔮 Future Backlog (v1.1+ & Creative Satellites)

### Advanced Canvas & Vector Tooling
- [ ] **Multi-Node Rubberband Lasso Grouping**: Box and lasso multi-selection across multiple artboard layers.
- [ ] **Shape Clipping Masks**: Circle & Star PIP video/image cutout masking.
- [ ] **Extended Vector Shape Library**: Additional geometric and decorative shapes (ellipses, polygons, arrows, speech balloons).
- [ ] **Gradient & Pattern Fills**: Linear and radial gradient fill controls in shape and brush toolbars.
- [ ] **Snap-to-Grid & Smart Alignment Guides**: Magnetic guide snapping for alignment (center, edges, distributed spacing).

### Creative Media Quartet Satellites (OMNI-MEDIA-STRATEGY-V1)
- [ ] **`iyou_toon` Cel Animation & Rotoscoping Satellite**:
  - Frame-by-frame transparent cel drafting with onion skinning.
  - Video rotoscoping pipeline importing mp4 frames and exporting transparent animated loops.
- [ ] **`iyou_clip` Multi-Track Video Sequencer Satellite**:
  - Non-linear video timeline with multi-track splicing, transitions, and subtitle burning.
  - Multi-channel audio mixing (music track + voiceover + SFX ducking).
- [ ] **`iyou_muse` Sovereign Visual Art Gallery**:
  - Exhibition and portfolio space decoupled from studio drafting tools.
  - Blossom BUD-01 content-addressed publishing with immutable Nostr Kind 1063 metadata and Web-of-Trust family ring-fencing.
