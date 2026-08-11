# TODO.md — iyou_draw Roadmap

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

## Phase 2 — Milestones

### Animated GIF / WebM export
- [ ] Frame-by-frame animation timeline UI (scrubber, frame add/duplicate/delete)
- [ ] GIF encoder client-side (omggif `GifWriter` or `gif.js`) from the shared
      RAF frame pipeline
- [ ] WebM export via `MediaRecorder` capturing the Konva stage
- [ ] Export dialog: fps, duration, loop, background color

### Video base layer
- [ ] `<video>` element as a Konva base layer (`Konva.Image` fed by a video
      element, drawn on `timeupdate`)
- [ ] Play/pause/scrub transport controls synced with the stage
- [ ] Video frame-accurate capture to bitmap for transform operations

### Undo/Redo stack
- [ ] History stack of manifest snapshots (or action-based ops)
- [ ] Keyboard shortcuts (⌘Z / ⌘⇧Z / ⌘Y)
- [ ] Debounced snapshotting for drag/transform/draw strokes

### Rich Text styling
- [ ] Font family/size/style panel (inline styling per run)
- [ ] Color picker, letter-spacing, line-height, alignment, padding
- [ ] Multi-run rich text (Konva `RichText`-style or tspan composition)

### Blossom asset hashing
- [ ] Content-addressed asset store (SHA-256 of bytes) instead of raw data
      URLs in `manifest_data`
- [ ] Deduplication, cache-busting, and storage backend (local / S3)
- [ ] `manifest_data` v2 schema migration in `restoreManifest()` via `version`

## Phase 3 — Backlog

### Editing tools
- [ ] Stroke/fill color picker and brush-size slider
- [ ] Shape picker (rect, ellipse, triangle, line, star, arrow)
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
- [ ] User auth + per-user project ownership
- [ ] Project list with live thumbnails (rendered via Pillow)
- [ ] Server-side PNG/export endpoint (Pillow rendering of manifest)
- [ ] Git/JSON versioning of `manifest_data`
- [ ] Tests for the save/detail API and studio view

### Polish
- [ ] Mobile/touch support for Konva events
- [ ] Onboarding tooltips and empty-state illustration
- [ ] Performance: layer thumbnail caching, lazy GIF decode
