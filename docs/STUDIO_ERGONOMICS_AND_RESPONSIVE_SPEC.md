# Studio Ergonomics & Responsive UX Architectural Specification

**Role**: Senior UI/UX Architect & Systems Engineer, `iyou_draw`  
**Document**: `docs/STUDIO_ERGONOMICS_AND_RESPONSIVE_SPEC.md`  
**Status**: Authoritative Architectural Design & Implementation Specification  
**Target Codebase**: `templates/canvas/studio.html`, `static/css/studio.css`, `static/js/canvas_engine.js`

---

## 1. Executive Summary & Modern Ergonomic Paradigm

### 1.1 The Legacy Layout Problem
The initial implementation of `iyou_draw` adopted a desktop-first paradigm reminiscent of early-2000s desktop graphic suites (e.g. Photoshop CS2 / GIMP). The workspace suffered from interface congestion and severe viewport fragmentation:
1. **Vertical Space Attrition**:
   - `_ecosystem_bar.html` (~36px)
   - `_standard_header.html` (~56px)
   - Dual-row legacy `.topbar` (~110px) containing 18 distinct buttons, 4 numeric inputs, 2 color pickers, 16 color swatches, 2 range sliders, and badge indicators.
   - Total vertical non-canvas penalty: **~202px**, consuming >25% of a 13" laptop display (800px–900px height) before the artboard even begins.
2. **Horizontal Screen Squeezing**:
   - Fixed left sidebar `#toolbar` (64px)
   - Fixed right sidebar `#layers-panel` (260px)
   - Total horizontal non-canvas penalty: **324px**.
   - On a 13" MacBook (1280px or 1440px wide), the canvas was throttled to ~75% width.
   - On an iPad / tablet in portrait (768px wide), only **444px** remained (less than 58% of screen width), forcing extreme scale-downs.
   - On mobile viewports (375px–430px), horizontal overflow broke the viewport entirely, causing accidental panning, clipped buttons, and un-drawable canvas margins.

```
LEGACY DESKTOP LAYOUT (HIGH CROWDING, ~50-60% CANVAS AREA):
┌────────────────────────────────────────────────────────────────────────┐
│ Layer 0: Ecosystem Bar (36px)                                          │
├────────────────────────────────────────────────────────────────────────┤
│ Layer 1: Standard Navigation Header (56px)                             │
├────────────────────────────────────────────────────────────────────────┤
│ Topbar Row 1: Title | Ratio Pills (4) | Zoom (4) | Undo/Redo | Actions │
│ Topbar Row 2: Color Picker | 16 Swatches | Recent | Brush | Opacity    │
├──────────┬──────────────────────────────────────────────┬──────────────┤
│ Left     │ Center Workspace (Heavily Constrained)       │ Right        │
│ Toolbar  │                                              │ Layers Panel │
│ (64px)   │                   [Artboard]                 │ (260px fixed)│
│          │                                              │              │
└──────────┴──────────────────────────────────────────────┴──────────────┘
```

### 1.2 The Modern Canvas-First Paradigm
Drawing and creative applications such as **Procreate**, **Canva**, and **Figma** organize around a non-negotiable axiom: **the artboard is the hero**. Controls must recede into contextual overlays, floating islands, and slide-over drawers.

### 1.3 Core UX Invariant
> **The Canvas Artboard must command $\ge 90\%$ of active viewport real estate across mobile ($390\text{px}$), tablet ($768\text{px}$–$1024\text{px}$), and desktop ($1440\text{px}+$) displays.**

Key ergonomic tenets of the redesign:
- **Zero Horizontal Obstruction**: The canvas stage spans full viewport width. Sidebars are converted into off-canvas slide-over drawers.
- **Top Studio HUD**: Streamlined into a single, compact 44px bar beneath standard headers.
- **Bottom Floating Tool Dock**: Elevated, tactile pill centered at the bottom of the viewport, placed within natural thumb reach on touch devices.
- **Contextual Tool Shelf**: A floating sub-bar that appears directly above the tool dock only when the active tool requires parameter tuning (brush size, opacity, color swatches).
- **Consolidated Export Modal**: Replaces 4 sprawling topbar buttons with a single, clear modal.
- **Touch-First Accessibility**: Tap-outside dismissal for all drawers, minimum 44px touch targets on mobile, and zero horizontal scroll leaks.

```
MODERN ERGONOMIC STUDIO LAYOUT (≥90% CANVAS FOCUS):
┌────────────────────────────────────────────────────────────────────────┐
│ Layer 0: Ecosystem Bar (36px, preserved)                               │
├────────────────────────────────────────────────────────────────────────┤
│ Layer 1: Standard Navigation Header (56px, preserved)                  │
├────────────────────────────────────────────────────────────────────────┤
│ Top Studio HUD (44px): [Undo][Redo] [Title] | [Aspect ▾] | [Layers][⋯][Export ▾]│
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│                      CANVAS WORKSPACE (UNOBSTRUCTED)                   │
│                                                                        │
│                            [ ARTBOARD ]                                │
│                                                                        │
│                                                                        │
│              ┌──────────────────────────────────────────┐              │
│              │ Contextual Tool Shelf (Conditional)      │              │
│              └──────────────────────────────────────────┘              │
│         ┌────────────────────────────────────────────────────┐         │
│         │  [Select] [Brush] [Stickers] [Text] [Shapes] [🪣] [🧪]│         │
│         └────────────────────────────────────────────────────┘         │
└────────────────────────────────────────────────────────────────────────┘
  ▲                                                            ▲
  │ (Slide-Over from Left)              (Slide-Over from Right)│
  └─ Baba Stickers Drawer                Layers Manager Drawer ┘
```

---

## 2. Vertical Space & Layout Decomposition

### 2.1 Layer 0 & Layer 1: Preserved Ecosystem Headers
`iyou_draw` is part of the `iyou` suite. Brand continuity and global navigation are preserved identically in standard document flow:
1. **Layer 0 (`_ecosystem_bar.html`)**:
   - Fixed height: `36px` (`--ecosystem-bar-h`)
   - Container background: dark obsidian (`#0b0d11`)
   - Sits in regular document flow at top of viewport.
2. **Layer 1 (`_standard_header.html`)**:
   - Fixed height: `56px` (`--standard-header-h`)
   - Contains logo, app title, and user profile avatar / authentication links.
   - Sits directly beneath Layer 0 with zero vertical gap (`margin: 0; border-bottom: 1px solid var(--border)`).

Neither layer is removed or hidden in studio mode; the studio container (`.studio`) attaches seamlessly below Layer 1.

---

### 2.2 Top Studio HUD (Fixed Height: ~44px)
The top studio HUD replaces the sprawling two-tier topbar with an ultra-clean, 44px-tall mission-control bar.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [↩ Undo] [↪ Redo] [ ✎ Project Title ] │ [ 9:16 Portrait ▾ ] │ [ 📑 Layers (3) ] [ ⋯ ] [ Export ▾ ] │
└────────────────────────────────────────────────────────────────────────────────────────┘
  ◄──────────── Left ────────────►       ◄─── Center ───►      ◄──────────── Right ────────────►
```

#### Left Zone (History & Identity)
- **Undo Button (`#btn-undo`)**: Icon `↩`, disabled state when history index is at 0.
- **Redo Button (`#btn-redo`)**: Icon `↪`, disabled state when history index is at tip.
- **Title Input (`#project-title`)**: Inline seamless input, transparent background, auto-commits on blur or enter, max length 200 characters.

#### Center Zone (Canvas Format & Zoom)
- **Aspect Ratio Dropdown (`#aspect-select`)**:
  - Replaces the 4 separate `.btn-ratio` buttons and custom dimension inputs.
  - Native styled `<select>` or custom dropdown containing:
    - `9:16` — Portrait (1080 × 1920)
    - `1:1` — Square (1080 × 1080)
    - `16:9` — Landscape (1920 × 1080)
    - `custom` — Custom Dimensions... (opens modal / inline prompt)
  - Selecting an option triggers existing engine `applyRatio(ratio, w, h)`.
- **Zoom Quick Indicator / Fit Trigger (`#zoom-fit`, `#zoom-label`)**:
  - Compact badge displaying current zoom percentage (e.g. `100%`).
  - Clicking badge acts as `fitStage()`, restoring perfect fit-to-view.

#### Right Zone (Management & Output)
- **Layers Drawer Toggle (`#btn-toggle-layers`)**:
  - Pill button featuring icon `📑` and live count badge `<span id="layer-count">0</span>`.
  - Toggles the `#layers-panel` slide-over drawer.
- **Overflow Menu Trigger (`#btn-menu-overflow`)**:
  - Meatballs icon `⋯`.
  - Dropdown menu containing secondary administrative actions:
    - 🗑️ Clear Canvas (`#btn-clear`)
    - ☁️ Save Draft to Server (`#btn-save`)
    - Status indicator (`#save-status`)
- **Unified Export Button (`#btn-export-dropdown` / `#btn-open-export`)**:
  - Accent-colored button `[ Export ▾ ]`.
  - Opens `#export-modal`.

---

### 2.3 Slide-Over Drawers (Off-Canvas Overlays)

#### A. Layers Slide-Over Drawer (`#layers-panel`)
Previously, `#layers-panel` was a permanent 260px column occupying the right third of the screen.
- **Transformation**: Converted to an off-canvas drawer (`position: fixed; right: -320px; top: 0; width: 300px; height: 100vh; z-index: 50; transition: transform 0.25s ease;`).
- **Mobile Adaptive**: On viewports $< 640\text{px}$, transitions from a right-side drawer to a **bottom sheet** (`bottom: 0; left: 0; width: 100%; max-height: 60vh; border-radius: 16px 16px 0 0;`).
- **Preserved Internals**:
  - Head: Title "Layers", close button `✕` (`#btn-close-layers`), count badge (`#layer-count`).
  - List: `<ul id="layer-list" class="layer-list"></ul>`.
  - Empty state: `<p id="layers-empty">No layers yet.</p>`.
  - Controls: Move Up (`↑`), Move Down (`↓`), Lock/Unlock (`🔒`/`🔓`), Visibility (`👁`/`🚫`), Delete (`✕`).
  - All event listeners, drag-and-drop ordering, and z-index calculation functions remain 100% untouched.

#### B. Baba Stickers Drawer (`#baba-panel`)
Maintains its newly established architecture as an off-canvas slide-over drawer on the left side:
- **Desktop**: Floats over the canvas from left (`left: 0; width: 300px; max-height: 80vh;`).
- **Mobile**: Transforms to a bottom sheet (`bottom: 0; width: 100%; max-height: 60vh;`).
- **Preserved Internals**:
  - Tabs: Starter Pack (`[data-tab="catalog"]`) vs My Custom (`[data-tab="vault"]`).
  - Catalog Grid: `#baba-catalog-grid` populated via `/canvas/api/stickers/baba/`.
  - Custom Vault Grid: `#baba-vault-grid` powered by browser `IndexedDB`.
  - Custom Upload: `#baba-file-input` hidden file input.

#### C. Consolidated Export Modal (`#export-modal`)
Eliminates topbar clutter by grouping the 4 export buttons into a polished modal dialog:
- **Trigger**: `#btn-open-export` in top HUD.
- **Backdrop**: Translucent dark scrim (`rgba(0, 0, 0, 0.75)` with `backdrop-filter: blur(8px)`).
- **Modal Card**:
  - Header: "Export & Share Artwork" + Close button `✕`.
  - Option 1: 📸 **Download PNG** (`#btn-export-png`) — Crisp full-resolution transparent/flattened raster.
  - Option 2: 🎬 **Export Animated (WebM)** (`#btn-export-webm`) — 4-second animated video recording.
  - Option 3: ⚡ **Share as Nostr Media** (`#btn-nip94`) — Opens the NIP-94 Blossom event publisher.
  - Option 4: 💾 **Export Project JSON** (`#btn-export-json`) — Portable editable manifest.
- **Feedback**: Retains live rendering badge `#export-badge`.

---

### 2.4 Contextual Tool Shelf (Floating Sub-Bar)
The contextual tool shelf floats horizontally centered at `bottom: 84px` (directly above the bottom dock).
- **Visibility**: Dynamic. Controlled via CSS class `.active` or `hidden` attribute.
- **Behavior**: Opens automatically when a tool requiring parameters is selected; automatically hides when clicking `Select`, `Stickers`, or clicking the canvas.

```
CONTEXTUAL SHELF (WHEN BRUSH ACTIVE):
┌──────────────────────────────────────────────────────────────────────────────────┐
│ Brush: [ ▬▬▬●▬▬▬▬ ] 5px  │  Opacity: [ ▬▬▬▬▬▬● ] 100%  │  [Color] [○][●][●][●][●]│
└──────────────────────────────────────────────────────────────────────────────────┘
```

#### Content States:
1. **Brush / Eraser Active**:
   - Brush size range `#brush-size` + label `#brush-size-label`.
   - Opacity range `#opacity` + label `#opacity-label`.
   - Quick color picker `#primary-color-picker` + swatches container `#qp-swatches` + recent swatches `#qp-recent-swatches`.
2. **Text Selected / Active (`#text-toolbar`)**:
   - Font family select (`#tt-font`).
   - Font size slider (`#tt-size-range`, `#tt-size-num`).
   - Fill color (`#tt-fill`), Outline color (`#tt-stroke`), Outline width (`#tt-stroke-width`).
   - Pill background toggle (`#tt-pill`, `#tt-pill-color`).
   - Shadow toggle & controls (`#tt-shadow`, `#tt-shadow-x`, `#tt-shadow-y`, `#tt-shadow-blur`, `#tt-shadow-color`).
3. **Shape Selected / Active (`#shape-toolbar` & `#shapes-panel`)**:
   - Shape type selection: Rect, Circle, Star, Arrow, Bubble (`[data-shape]`).
   - Fill color (`#st-fill`).
   - Stroke color (`#st-stroke`) & Stroke width (`#st-stroke-width`).
4. **Image Selected Active (`#effects-toolbar`)**:
   - Brightness (`#ef-brightness`, `#ef-brightness-label`).
   - Contrast (`#ef-contrast`, `#ef-contrast-label`).
   - Blur (`#ef-blur`, `#ef-blur-label`).
   - Grayscale checkbox (`#ef-grayscale`).
   - Blend mode select (`#ef-blend`).
5. **Video Selected Active (`#video-toolbar`)**:
   - Play/Pause toggle (`#vt-play`).
   - Mute toggle (`#vt-mute`).
   - Replace Video source (`#vt-replace`).

---

### 2.5 Bottom Floating Tool Dock
The primary tool interface is anchored at the bottom center of the screen, elevated with dark glassmorphism.

```
┌────────────────────────────────────────────────────────────────────────────────┐
│  [↖ Select]  [✏️ Brush]  [🌟 Stickers]  [T Text]  [⬡ Shapes]  [🪣 Fill]  [🧪 Dropper] │
└────────────────────────────────────────────────────────────────────────────────┘
```

- **Styling**:
  ```css
  .bottom-tool-dock {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    background: rgba(15, 23, 42, 0.88);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(51, 65, 85, 0.7);
    border-radius: 20px;
    box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.05);
    z-index: 40;
  }
  ```
- **Included Tools**:
  1. `Select` (`#tool-select`, data-tool="select") — Hand / selection cursor.
  2. `Brush` (`#tool-brush`, data-tool="brush") — Freehand brush.
  3. `Eraser` (`#tool-eraser`, data-tool="eraser") — Destination-out eraser.
  4. `Stickers` (`#btn-tool-stickers` / `#tool-stickers`, data-tool="sticker") — Opens Baba sticker drawer.
  5. `Text` (`#tool-text`, data-tool="text") — Adds editable text layer.
  6. `Shapes` (`#tool-shapes`, data-tool="shapes") — Toggles shape drawer / preset menu.
  7. `Image` (`#tool-upload`) — Triggers file input `#file-input`.
  8. `Bucket` (`#tool-bucket`, data-tool="bucket") — Flood fill tool.
  9. `Eyedropper` (`#tool-eyedropper`, data-tool="eyedropper") — Sample color from canvas.

---

## 3. DOM ID & JavaScript Backward Compatibility Matrix

To guarantee that zero functional canvas engine logic, history recording, or Blossom network operations break during the layout migration, every single element queried by `canvas_engine.js` is mapped and preserved below.

### 3.1 Comprehensive Compatibility Table

| Existing DOM ID | Element Role | Legacy Location | Modern Ergonomic Location | JS Engine Reference & Contract |
|---|---|---|---|---|
| `project-manifest` | JSON Script data | Script tag in body | Unchanged | Read by `loadProject()` |
| `project-title` | Input | Topbar Row 1 | Top HUD Left Zone | Title synchronization & manifest serialization |
| `btn-undo` | Button | Topbar Row 1 | Top HUD Left Zone | History undo event listener |
| `btn-redo` | Button | Topbar Row 1 | Top HUD Left Zone | History redo event listener |
| `ratio-group` | Container | Topbar Row 1 | Top HUD Center (or Dropdown wrapper) | `applyRatio()` & button toggles |
| `custom-w` | Input | Topbar Row 1 | Custom Size Dialog/Dropdown | Sizing input for custom width |
| `custom-h` | Input | Topbar Row 1 | Custom Size Dialog/Dropdown | Sizing input for custom height |
| `apply-custom` | Button | Topbar Row 1 | Custom Size Dialog/Dropdown | Custom size apply click handler |
| `zoom-out` | Button | Topbar Row 1 | Top HUD Center (or Contextual zoom) | `zoomBy(1 / 1.2)` |
| `zoom-in` | Button | Topbar Row 1 | Top HUD Center (or Contextual zoom) | `zoomBy(1.2)` |
| `zoom-fit` | Button | Topbar Row 1 | Top HUD Center (or Zoom pill) | `fitStage()` |
| `zoom-label` | Span | Topbar Row 1 | Top HUD Center | Updated via `updateZoomLabel()` |
| `btn-clear` | Button | Topbar Row 1 | Top HUD Overflow Menu | Wipes layers & canvas |
| `btn-save` | Button | Topbar Row 1 | Top HUD Overflow Menu | HTTP POST to `/canvas/api/projects/save/` |
| `save-status` | Span | Topbar Row 1 | Top HUD Overflow Menu / HUD right | Status feedback for server saves |
| `export-badge` | Span | Topbar Row 1 | Inside Export Modal | Render & WebM progress badge |
| `btn-export-json` | Button | Topbar Row 1 | Inside Export Modal | `exportJson()` |
| `btn-export-png` | Button | Topbar Row 1 | Inside Export Modal | `exportPng()` |
| `btn-export-webm` | Button | Topbar Row 1 | Inside Export Modal | `exportAnimatedLoop()` |
| `btn-nip94` | Button | Topbar Row 1 | Inside Export Modal | `openNip94Modal()` |
| `primary-color-picker` | Color Input | Topbar Row 2 | Contextual Tool Shelf | `primaryColorPicker.value` updates |
| `qp-swatches` | Container | Topbar Row 2 | Contextual Tool Shelf | Palette swatch click delegation |
| `qp-recent` | Container | Topbar Row 2 | Contextual Tool Shelf | Recent swatches container |
| `qp-recent-swatches` | Container | Topbar Row 2 | Contextual Tool Shelf | Render target for recent colors |
| `brush-size` | Range Input | Topbar Row 2 | Contextual Tool Shelf | `brushSizeInput.value` updates |
| `brush-size-label` | Span | Topbar Row 2 | Contextual Tool Shelf | `brushSizeLabel.textContent` |
| `opacity` | Range Input | Topbar Row 2 | Contextual Tool Shelf | `opacityInput.value` updates |
| `opacity-label` | Span | Topbar Row 2 | Contextual Tool Shelf | `opacityLabel.textContent` |
| `text-toolbar` | Div | Below Topbar | Inside Contextual Shelf | Text property inspector |
| `tt-font` | Select | Text Toolbar | Contextual Shelf | Font family selection |
| `tt-size-range` | Range Input | Text Toolbar | Contextual Shelf | Font size range slider |
| `tt-size-num` | Number Input | Text Toolbar | Contextual Shelf | Font size direct number input |
| `tt-fill` | Color Input | Text Toolbar | Contextual Shelf | Text fill color |
| `tt-stroke` | Color Input | Text Toolbar | Contextual Shelf | Text stroke color |
| `tt-stroke-width` | Number Input | Text Toolbar | Contextual Shelf | Text outline thickness |
| `tt-pill` | Checkbox | Text Toolbar | Contextual Shelf | Text background pill toggle |
| `tt-pill-color` | Color Input | Text Toolbar | Contextual Shelf | Text pill background color |
| `tt-shadow` | Checkbox | Text Toolbar | Contextual Shelf | Text drop shadow toggle |
| `tt-shadow-controls` | Span | Text Toolbar | Contextual Shelf | Shadow sub-parameters container |
| `tt-shadow-x` | Number Input | Text Toolbar | Contextual Shelf | Shadow X offset |
| `tt-shadow-y` | Number Input | Text Toolbar | Contextual Shelf | Shadow Y offset |
| `tt-shadow-blur` | Number Input | Text Toolbar | Contextual Shelf | Shadow blur radius |
| `tt-shadow-color` | Color Input | Text Toolbar | Contextual Shelf | Shadow color picker |
| `shape-toolbar` | Div | Below Topbar | Inside Contextual Shelf | Shape parameter inspector |
| `st-fill` | Color Input | Shape Toolbar | Contextual Shelf | Shape fill color |
| `st-stroke` | Color Input | Shape Toolbar | Contextual Shelf | Shape outline color |
| `st-stroke-width` | Number Input | Shape Toolbar | Contextual Shelf | Shape outline width |
| `effects-toolbar` | Div | Below Topbar | Inside Contextual Shelf | Raster image effects inspector |
| `ef-brightness` | Range Input | Effects Toolbar | Contextual Shelf | Image brightness slider |
| `ef-brightness-label`| Span | Effects Toolbar | Contextual Shelf | Brightness value label |
| `ef-contrast` | Range Input | Effects Toolbar | Contextual Shelf | Image contrast slider |
| `ef-contrast-label` | Span | Effects Toolbar | Contextual Shelf | Contrast value label |
| `ef-blur` | Range Input | Effects Toolbar | Contextual Shelf | Image blur slider |
| `ef-blur-label` | Span | Effects Toolbar | Contextual Shelf | Blur value label |
| `ef-grayscale` | Checkbox | Effects Toolbar | Contextual Shelf | Grayscale filter toggle |
| `ef-blend` | Select | Effects Toolbar | Contextual Shelf | Canvas composite operation select |
| `video-toolbar` | Div | Below Topbar | Inside Contextual Shelf | Video playback inspector |
| `vt-play` | Button | Video Toolbar | Contextual Shelf | Video play/pause toggle |
| `vt-mute` | Button | Video Toolbar | Contextual Shelf | Video mute toggle |
| `vt-replace` | Button | Video Toolbar | Contextual Shelf | Video replacement trigger |
| `nip94-modal` | Modal Div | Body level | Body level (Modal) | NIP-94 dialog wrapper |
| `nip94-json` | Textarea | NIP-94 Modal | NIP-94 Modal | Raw JSON payload output |
| `nip94-copy` | Button | NIP-94 Modal | NIP-94 Modal | Copy to clipboard trigger |
| `nip94-close` | Button | NIP-94 Modal | NIP-94 Modal | Dismiss modal trigger |
| `toolbar` | Aside | Left sidebar | Bottom Floating Dock | Toolbar container queried by JS |
| `tool-text` | Button | Left sidebar | Bottom Floating Dock | Text tool activator |
| `tool-shapes` | Button | Left sidebar | Bottom Floating Dock | Shapes drawer toggle |
| `tool-stickers` | Button | Left sidebar | Bottom Floating Dock | Baba stickers drawer toggle |
| `btn-tool-stickers` | Button Alias | Left sidebar | Bottom Floating Dock | Baba sticker trigger alias |
| `tool-upload` | Button | Left sidebar | Bottom Floating Dock | Image/GIF upload trigger |
| `file-input` | File Input | Left sidebar | Bottom Floating Dock | Hidden image file input |
| `tool-video` | Button | Left sidebar | Bottom Floating Dock | Video upload trigger |
| `video-file-input` | File Input | Left sidebar | Bottom Floating Dock | Hidden video file input |
| `tool-brush` | Button | Left sidebar | Bottom Floating Dock | Brush tool toggle |
| `tool-eraser` | Button | Left sidebar | Bottom Floating Dock | Eraser tool toggle |
| `tool-bucket` | Button | Left sidebar | Bottom Floating Dock | Paint bucket flood-fill toggle |
| `tool-eyedropper` | Button | Left sidebar | Bottom Floating Dock | Eyedropper toggle |
| `shapes-panel` | Div | Left sidebar popover | Contextual Shelf / Floating Popover | Shape preset grid |
| `baba-panel` | Div | Left sidebar popover | Left Slide-Over Drawer | Baba stickers drawer |
| `btn-close-baba` | Button | Baba Panel | Baba Panel Header | Close stickers drawer trigger |
| `baba-catalog-tab` | Div | Baba Panel | Baba Panel Body | Starter pack tab container |
| `baba-vault-tab` | Div | Baba Panel | Baba Panel Body | Custom user vault tab container |
| `baba-file-input` | File Input | Baba Panel | Baba Panel Vault Bar | Upload custom sticker input |
| `baba-catalog-grid`| Div | Baba Panel | Baba Panel Catalog Tab | Starter stickers grid container |
| `baba-vault-grid` | Div | Baba Panel | Baba Panel Vault Tab | IndexedDB stickers grid container |
| `workspace` | Section | Center body | Center body (Full width) | Konva stage container & scroll host |
| `stage-wrap` | Div | Inside workspace | Inside workspace | Centered artboard padding container |
| `canvas-host` | Div | Inside stage-wrap | Inside stage-wrap | Konva container host DOM element |
| `drop-hint` | Div | Inside workspace | Inside workspace | Drag-over dropzone indicator |
| `layers-panel` | Aside | Right sidebar | Right Slide-Over Drawer | Layers manager container |
| `layer-count` | Span | Layers Panel Head | Top HUD Pill & Drawer Head | Live layer count indicator |
| `layer-list` | Ul | Layers Panel Body | Layers Panel Body | Dynamic layer stack container |
| `layers-empty` | Paragraph | Layers Panel Body | Layers Panel Body | Empty layer stack placeholder |

---

## 4. Responsive Viewport Strategy & Mobile Adaptation

### 4.1 Responsive Breakpoint Continuum

```
  Mobile (<640px)          Tablet (640px-1024px)          Desktop (>1024px)
┌──────────────────┐    ┌──────────────────────────┐    ┌──────────────────────────────┐
│ HUD: Minimal     │    │ HUD: Full                │    │ HUD: Full + Expanded Labels  │
│ Dock: Compressed │    │ Dock: Floating Pill      │    │ Dock: Floating Pill          │
│ Drawers: Bottom  │    │ Drawers: Slide-Over      │    │ Drawers: Slide-Over          │
│ Sheet            │    │ (Width: 320px)           │    │ (Width: 320px)               │
└──────────────────┘    └──────────────────────────┘    └──────────────────────────────┘
```

#### Breakpoint 1: Mobile Small / Standard ($< 640\text{px}$)
- **Top HUD**:
  - Title input contracts to 120px with ellipsis.
  - Undo/Redo collapse into icon-only buttons.
  - Aspect ratio pill displays compact ratio (e.g. `9:16`) without verbose "Portrait" text.
  - Overflow menu `⋯` absorbs Clear, Save, and Project details.
- **Bottom Tool Dock**:
  - Buttons use compact 36px touch targets.
  - Less-frequently used tools (e.g. Video, Upload) roll into an overflow `+` icon or contextual shelf.
- **Drawers (`#layers-panel`, `#baba-panel`)**:
  - Act as mobile bottom sheets (`bottom: 0; left: 0; right: 0; width: 100%; max-height: 70vh; border-radius: 20px 20px 0 0;`).
  - Swiping down or tapping the scrim dismisses the drawer.

#### Breakpoint 2: Tablet / iPad ($640\text{px} - 1024\text{px}$)
- Full Top HUD visible.
- Bottom Dock displays all 9 primary tools with 44px touch targets optimized for Apple Pencil or finger interaction.
- Contextual shelf floats centered with comfortable slider hit areas.
- Drawers slide from side with width 300px, leaving >60% of the tablet width visible even while layers or stickers are open.

#### Breakpoint 3: Desktop / Ultrawide ($> 1024\text{px}$)
- Canvas occupies 100% of workspace width.
- Tooltips display keyboard shortcuts (e.g. `B` for Brush, `E` for Eraser, `V` for Select, `Cmd+Z` for Undo).
- Drawers overlay cleanly over workspace margins with subtle drop shadows and backdrop filters.

---

## 5. Phased Implementation Roadmap

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1: Top HUD Consolidation & Export Modal                          │
│ ➔ Aspect Ratio select & Consolidated Export Modal                      │
├────────────────────────────────────────────────────────────────────────┤
│ Phase 2: Off-Canvas Slide-Over Drawers                                 │
│ ➔ Convert #layers-panel to slide-over & mobile bottom sheet            │
├────────────────────────────────────────────────────────────────────────┤
│ Phase 3: Bottom Floating Tool Dock & Contextual Shelf                  │
│ ➔ Dock bottom pill + floating parameters sub-bar                       │
├────────────────────────────────────────────────────────────────────────┤
│ Phase 4: Responsive Verification & Mobile Polish                        │
│ ➔ Touch target tuning, zero horizontal scrollbar validation            │
└────────────────────────────────────────────────────────────────────────┘
```

### Phase 1: Top HUD Consolidation & Export Modal
1. Create `#export-modal` template structure in `templates/canvas/studio.html` grouping PNG, WebM, Nostr Media, and JSON actions.
2. In `#topbar`, consolidate separate ratio buttons into an `#aspect-select` dropdown while maintaining `data-ratio` attributes for engine compatibility.
3. Replace the 4 raw export buttons with a unified `#btn-open-export` trigger.
4. Verify that `exportPng()`, `exportAnimatedLoop()`, `exportJson()`, and `openNip94Modal()` trigger cleanly from the modal.

### Phase 2: Off-Canvas Slide-Over Drawers
1. Remove `#layers-panel` from the static flex layout in `studio.html` and move it into an off-canvas overlay container.
2. Add `#btn-toggle-layers` pill to the Top HUD with dynamic `#layer-count` badge.
3. Update `studio.css` to animate `#layers-panel` as a slide-over drawer on desktop and bottom sheet on mobile.
4. Implement outside-click dismissal for both `#layers-panel` and `#baba-panel`.

### Phase 3: Bottom Floating Tool Dock & Contextual Shelf
1. Build `.bottom-tool-dock` markup anchoring Select, Brush, Stickers, Text, Shapes, Bucket, Eyedropper, and Uploads.
2. Build `.contextual-tool-shelf` floating directly above the bottom dock.
3. Relocate quick-palette swatches, brush size, opacity, and inspectors (Text, Shape, Effects, Video) into the contextual shelf.
4. In `canvas_engine.js`, wire active tool states to toggle contextual shelf tabs cleanly.

### Phase 4: Responsive Verification & Mobile Polish
1. Audit touch targets on iOS Safari and Android Chrome to confirm all buttons meet the 44×44px Apple Human Interface Guidelines.
2. Verify `#canvas-host` touch-action and gesture rejection during multi-touch canvas panning.
3. Test window resize across 390px, 768px, 1080px, and 1440px to ensure zero horizontal scrollbars on `#workspace` or `.studio`.
4. Run Django check and full regression test suite.

---

## 6. Verification & Architectural Invariants

Before any code modifications in Sprint 3, the implementation team must verify compliance with these non-negotiable invariants:
1. **DOM ID Preservation**: Every ID in Section 3.1 must exist in the new DOM. No ID may be deleted or renamed.
2. **Document Flow Integrity**: Layer 0 (`_ecosystem_bar.html`) and Layer 1 (`_standard_header.html`) must remain unmodified in normal document flow.
3. **Canvas Math Untouched**: `stagePointer()`, `zoomBy()`, `updateStageDimensions()`, and `floodFillImage()` math must remain identical and unaffected by DOM restructuring.
4. **Clean Git Trail**: Specification must be committed to `docs/STUDIO_ERGONOMICS_AND_RESPONSIVE_SPEC.md` prior to any code refactoring.
