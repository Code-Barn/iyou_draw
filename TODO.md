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

### Canvas & Gesture Engine
- [x] **Two-Finger Touch Navigation**: Fluid 2-finger panning via midpoint calculation `(midX, midY)` and pinch-to-zoom scaling via Euclidean distance ratio.
- [x] **Desktop Panning Parity**: `Spacebar + Drag` navigation and middle-mouse button (`e.button === 1`) drag with `grab`/`grabbing` cursor states.
- [x] **Overscroll Freedom & Toolbar Clearance**: 300px bottom clearance on `.canvas-stage-wrap` guaranteeing vertical clearance (>160px) above floating bottom docks.
- [x] **Centered Canvas Fit**: HUD "Fit" button with aspect-ratio adaptive scaling via `fitStage()`.
- [x] **Mobile Form Field Auto-Zoom Lock**: 16px minimum font size and manipulation touch action on all studio inputs, textareas, and `#canvas-text-editor` to prevent iOS Safari auto-zoom.
- [x] **Sticker Drawer Popups & Close Button**: Protected keyboard shortcuts against modifier collisions (`Cmd+S` / `Ctrl+S`), eliminated duplicate touch/click handlers on `#baba-close` and `#shapes-close`.

### Immersive Story Mode & Export
- [x] **Snapchat-Style Immersive Story Mode**: `.story-mode` state machine collapsing topbars, expanding 9:16 canvases full-bleed, snapping the bottom dock into a sleek floating right-hand vertical rail, and auto-entering mobile fullscreen.
- [x] **Minimal Story Mode HUD**: Top floating glassmorphic pill (`#story-mode-hud`) with `✕ Exit Story`, `Undo`, and `Redo` controls.
- [x] **1:1 Animated WebM Export Pipeline**: Isolated offscreen recording canvas (`recCanvas`) matching native project resolution (`canvasW` × `canvasH`) with per-frame `recCtx.clearRect()` to eliminate 70% live viewport stamp artifacts.
- [x] **Server-Side Project Previews**: Binary preview generator (`/canvas/api/projects/<pk>/preview.png`) powering responsive artwork preview cards on `home.html`.
- [x] **Automated Test Suite**: 42 unit and integration tests passing green across authentication, PWA tags, Rule 7 compliance, stickers, story mode, and canvas APIs.

---

## 🔮 Future Backlog (v1.1+)

### Advanced Vector & Composition Tools
- [ ] **Extended Vector Shape Library**: Additional geometric and decorative shapes (ellipses, triangles, hexagons, polygons, stars).
- [ ] **Gradient & Pattern Fills**: Linear and radial gradient fill controls in the shape/brush toolbar.
- [ ] **Multi-Layer Mask Composition**: Alpha clipping masks and layer clipping paths for composite stencil art.
- [ ] **Snap-to-Grid & Smart Alignment Guides**: Magnetic guide snapping for alignment (center, edges, distributed spacing).

### Sovereign Media & Nostr Integration
- [ ] **NIP-07 Browser Extension Signing**: Direct client-side Nostr event signing via `window.nostr` for seamless Blossom NIP-94 publishing.
- [ ] **Deduplication Check-Before-Upload**: Blossom `HEAD` check to skip uploading already-stored blob hashes.
- [ ] **Multi-Image Bulk Import**: Batch file upload with auto-grid or staggered contact sheet layout.

### Video & Animation Studio
- [ ] **Scrubber & Timeline Transport**: Interactive timeline scrubber for multi-layer GIF and video animations.
- [ ] **Client-Side Animated GIF Export**: High-quality palette-quantized GIF encoding directly in browser.
- [ ] **Audio Track Layering**: Optional background audio track attachment for WebM video exports.
