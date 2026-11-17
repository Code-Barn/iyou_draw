# AGENT.md — iyou_draw Repository Rules

## Overview

`iyou_draw` is a Django 5.2 visual creation studio for multi-layer multimedia
collages, animated GIF compositions, vector drawing, and arbitrary canvas
ratios. Frontend canvas work runs on Konva.js 9 with an `omggif`-based GIF
decoder.

## Repository layout

```
config/            Django project config (settings, urls, wsgi, asgi)
apps/core/         Home / index app
apps/canvas/       CanvasProject model, studio views, JSON save/load API
templates/         Django templates (canvas/studio.html, core/home.html)
static/css/        Studio stylesheet (dark, high-contrast)
static/js/         canvas_engine.js — the Konva composition engine
manage.py          Django management entrypoint
pyproject.toml     uv-managed project (package = false)
```

## Rules

- Python is managed with **uv** — never `pip install` directly. Use `uv sync`,
  `uv add`, `uv remove`.
- The `apps/` directory is on `sys.path` via `config/settings.py`, so apps are
  installed and imported as bare names: `core`, `canvas`.
- All server-side canvas logic lives in `apps/canvas/`; all client-side canvas
  logic lives in `static/js/canvas_engine.js`.
- The frontend is plain ES5-style JS (no build step). Do not introduce npm or a
  bundler. New browser libs must be CDN `<script>` tags in `studio.html`.
- Keep the layer tree (`layerMap`/`layers` in `canvas_engine.js`) the single
  source of truth for what is rendered in the right-hand Layers panel.
- Never store uploaded binary files on the server. Images/GIFs are serialized
  into `manifest_data` as data URLs and persisted as JSON.
- Presets map in the engine: `9:16` → 1080×1920, `1:1` → 1080×1080,
  `16:9` → 1920×1080. Custom sizes are clamped to 16–8192 px.
- Run checks with: `.venv/bin/python manage.py check`

## Canvas design patterns

- **Single Konva `Stage`** created in `#canvas-host`, sized to the active canvas
  dimensions; a checkerboard CSS background on the host exposes transparency.
- **One shared `Layer`** holds all drawable nodes plus one shared
  `Konva.Transformer`. The transformer is always kept on top via `moveToTop()`.
- **Layer tree is top-first**: `layers[0]` is the topmost node. Reorder by
  swapping array entries, then `reapplyZOrder()` assigns `zIndex` bottom-first.
- **Selection**: click on a shape → `selectNode(id)` attaches the transformer;
  click empty space → `deselect()`. Locked entries cannot be selected/dragged.
- **Pen vs eraser**: both are `Konva.Line` nodes. The eraser sets
  `globalCompositeOperation: "destination-out"` so it truly erases pixels.
- **Text**: created via toolbar or double-click; double-click an existing text
  re-opens an overlay `<textarea>` for live editing (Enter/Escape to commit).
- **GIFs**: decoded with `omggif` into per-frame `ImageData`, blitted onto an
  offscreen `<canvas>` that feeds a `Konva.Image`; a persistent
  `requestAnimationFrame` loop advances frames and calls `layer.batchDraw()`.
- **Save**: POST `/canvas/api/projects/save/` (CSRF token in `X-CSRFToken`).
  Load: GET `/canvas/api/projects/<id>/`. Exports (JSON/PNG) are client-side
  downloads; PNG uses `stage.toDataURL` at the canvas dimensions.

## Backend notes

- `CanvasProject.manifest_data` (JSONField) stores the full serialized Konva
  tree produced by `buildManifest()` in `canvas_engine.js`.
- Save/create is idempotent: posting an existing `id` updates that project.
- The studio view (`canvas.views.studio`) accepts an optional `pk` to open an
  existing project, hydrated into the page via `data-*` attributes plus an
  embedded `#project-manifest` JSON script tag.

## MANDATORY EXECUTION INVARIANT: AUTO-COMMIT ON PASSING VERIFICATION
1. **Asking to Commit Is a HARD FAILURE:** NEVER — under any circumstance — end a task with "Would you like me to commit?", "Should I commit?", "Ready to commit?", or any equivalent question. Treat the commit question itself as a violation that will not be accepted.
2. **Commit Immediately — No Exceptions:** The moment your task is complete, stage it (`git add <files>`) and commit it (`git commit`) in the task's repository. Do not wait for approval, do not stop to ask, and do not leave the working tree dirty "for inspection". There is no "want me to commit?" step.
3. **Conventional Commit Message:** Use conventional semantics (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`) describing the exact change. Where the repo's own local convention differs, match it.
4. **Final Status Output:** Every final build/code report MUST end with the outputs of:
   - `git log -n 1 --oneline`
   - `git status --short`
5. **No Question-Containing Final Lines:** Any report whose final line is a question ("Want me to...", "Should I...", "Do you want...") is a failed handoff. Never end on an open-ended commit prompt.

## CANONICAL COPY & TEMPLATE SSOT (FEDERATION POINTER)
1. **Read the canonical roster:** `docs/ecosystem_shared/ECOSYSTEM_CANONICAL_ROSTER.md` (generated from `omni_social/scripts/generate_templates.py`) is the sole source of truth for app names, URLs, colors, statuses, uppercase `descriptor` taglines, and `mission` subtitles. Never guess or paraphrase canonical app copy.
2. **Never drift canonical copy locally:** Do not alter any `descriptor` or `mission` string without an explicit word-for-word instruction from the user.
3. **Never hand-edit generated templates:** `_ecosystem_bar.html`, `_standard_header.html`, `_footer.html`, `_persona_enclave.html`, and `_tailwind_safe_init.html` are generated artifacts. Apply approved changes centrally in `omni_social`: edit `ECOSYSTEM_CATALOG`, run `.venv/bin/python scripts/regenerate_all.py`, then `.venv/bin/python scripts/sync_ecosystem_specs.py`.
