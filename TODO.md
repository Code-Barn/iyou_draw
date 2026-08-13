# TODO.md — iyou_draw Roadmap

## Ecosystem Onboarding (mesh integration — active)

- [x] Registered as `draw` (fuchsia) in ecosystem roster (14 apps)
- [x] Layer 0 `_ecosystem_bar.html` generated + wired into home.html
- [x] `_standard_header.html` + `_tailwind_safe_init.html` generated in `templates/includes/`
- [x] `docs/ecosystem_shared/` populated via `sync_ecosystem_specs.py` (incl. `auth_pkce.py`)
- [x] `SECURE_PROXY_SSL_HEADER` (Rule 1), cookie isolation (`draw_sessionid` / `draw_csrftoken`) in settings
- [ ] Wire `_standard_header.html` into templates once OIDC routes exist
- [ ] Add `mozilla-django-oidc` dependency + wire PKCE backend (`docs/ecosystem_shared/auth_pkce.py`)
- [ ] Add OIDC url routes (authorize, callback, logout) to `config/urls.py`
- [ ] Compile Tailwind CSS → `static/css/output.css` (Rule 7)
- [ ] Test full OIDC login → callback → session flow

## Phase 1 — Initial Scaffolding & Studio MVP (done)

- [x] Django 5.2 project under `config/` with `apps/core` + `apps/canvas`
- [x] uv-managed `pyproject.toml` (django, pillow, django-environ)
- [x] `CanvasProject` model (title, width, height, aspect_ratio,
      manifest_data JSON, timestamps) + migrations + admin
- [x] Studio UI: top control bar, left toolbar, checkerboard workspace,
      right layers panel
- [x] Preset ratios (9:16, 1:1, 16:9) + custom size, zoom in/out/fit + wheel
- [x] Add text (toolbar + double-click creation, live textarea editing)
- [x] Add shapes, upload/drop images, animated GIF support (omggif decoder)
- [x] Brush / eraser freehand drawing (globalCompositeOperation)
- [x] Layers panel: reorder, lock, visibility, delete, select-to-node
- [x] Save to server, load existing project, export JSON / PNG
- [x] JSON manifest tree serializer (`buildManifest` / `restoreManifest`)
- [x] `DRAW_DEVELOPER_GUIDE.md` canonical reference manual
- [x] `python manage.py check` passes cleanly

## Phase 2 — Media & Network Sovereignty (mostly complete)

### Video base layer — DONE
- [x] `<video>` element as a Konva base layer (`Konva.Image` fed by a video
      element, redrawn on the rAF tick loop)
- [x] Play/pause + mute/unmute transport controls + replace-video, synced with
      the stage (video-toolbar)

### Blossom asset hashing — DONE
- [x] Content-addressed asset store (SHA-256 of bytes, `blossom_uploader.js`,
      PUT to Blossom endpoint, CDN URL `<origin>/<sha>.<ext>`)
- [x] `manifest_data` stores `sha256`/`mime`/`naturalW/H` + Blossom `src` per
      image/GIF/video layer
- [x] Automatic base64 manifest purging for Blossom-backed GIFs (`frames: []`)

### NIP-94 exporter — DONE
- [x] NIP-94 kind:1063 event builder (`BlossomUploader.buildNip94`) with `url`,
      `x`, `m`, `dim`, `alt`, `size` tags
- [x] Share modal with unsigned event JSON + copy button (nip94-modal)

### Shapes & stickers — DONE
- [x] Shape picker (rect, circle, star, arrow, speech bubble) via `addShape`
- [x] Sticker badges (hex core, caution, signal lost, danger zone) via `addSticker`
- [x] Shape toolbar (fill / stroke / stroke-width) synced via `applyShapeStyle`

### Undo/Redo stack — DONE
- [x] History stack of manifest snapshots (`pushHistory`/`undo`/`redo`)
- [x] Keyboard shortcuts (⌘Z / ⌘⇧Z / ⌘Y)
- [x] Snapshotting on dragend / transformend / draw-stroke end

### Rich Text styling — PARTIAL (single-run styling done)
- [x] Text toolbar: font family (sans/serif/mono/script), size slider+num,
      fill color, outline (stroke + width), pill background, shadow (x/y/blur/color)
- [ ] Alignment, letter-spacing, line-height, padding controls
- [ ] Multi-run rich text (Konva `RichText`-style or tspan composition)

### Backend test suite — DONE
- [x] `apps/canvas/tests/` model + view unit tests (16 cases, green)
- [x] `python manage.py check` clean, `ruff check apps/canvas/` clean

## Phase 2.5 — Remaining Phase 2 refinements

### Animated GIF / WebM export
- [x] WebM export via `MediaRecorder` capturing the Konva stage (`exportAnimatedLoop`)
- [ ] Export dialog: fps, duration, loop, background color
- [ ] Frame-by-frame animation timeline UI (scrubber, frame add/duplicate/delete)
- [ ] GIF encoder client-side (omggif `GifWriter` or `gif.js`) from the shared
      RAF frame pipeline

### Video base layer (extras)
- [ ] Video frame-accurate capture to bitmap for transform operations
- [ ] Scrubber / seekbar transport controls

### Blossom (extras)
- [ ] Deduplication check-before-upload, cache-busting, and storage backend
      (local / S3)
- [ ] `manifest_data` v2 schema migration in `restoreManifest()` via `version`

### Nostr export (extras)
- [ ] NIP-07 signer integration to sign + publish the kind:1063 event

## Phase 3 — Backlog

### Editing tools
- [ ] Brush-size slider (brush size is hardcoded; color already wired)
- [ ] Shape picker extras: ellipse, triangle, polygon
- [ ] Copy / duplicate / duplicate-in-place selected node
- [ ] Alignment + distribute tools (left/center/right/top/middle/bottom)
- [ ] Snap-to-grid and smart guides

### Layers & composition
- [ ] Layer group / nesting with collapsible tree
- [ ] Duplicate and duplicate-down layer actions
- [ ] Blend modes per layer
- [ ] Keyboard shortcuts panel (arrows for nudge)

### Media
- [ ] Multi-image bulk upload (grid/contact-sheet insert)
- [ ] Background color / gradient fill per canvas
- [ ] Asset library / saved media with thumbnails

### Backend & data
- [x] Tests for the save/detail API and studio view (`apps/canvas/tests/`)
- [ ] User auth + per-user project ownership
- [ ] Project list with live thumbnails (rendered via Pillow)
- [ ] Server-side PNG/export endpoint (Pillow rendering of manifest)
- [ ] Git/JSON versioning of `manifest_data`
- [ ] API contract tests for the `{status, project_id}` save response

### Polish
- [ ] Mobile/touch support for Konva events
- [ ] Onboarding tooltips and empty-state illustration
- [ ] Performance: layer thumbnail caching, lazy GIF decode
