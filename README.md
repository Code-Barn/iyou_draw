# iyou_draw 🎨

> Sovereign Multi-Layer Collage, Animated Composition, and Vector Illustration Studio.

Part of the **Sovereign Mesh Ecosystem** (`https://draw.iyou.me`).

---

## Highlights & Capabilities

- 🎨 **Multi-Layer Scene Graph**: Hardware-accelerated composition engine powered by Konva.js with rich text editing, vector shapes, brush/eraser drawing, and GIF/video base layers.
- 📱 **Two-Finger Pan & Pinch-to-Zoom**: Fluid touch gesture engine with Euclidean distance zoom anchoring, midpoint panning, spacebar-drag desktop parity, and overscroll clearance above floating tool docks.
- 🎬 **Immersive Story Mode**: Snapchat-style vertical drafting mode that collapses browser chrome, transforms the tool dock into a sleek floating right-hand rail, and snaps 9:16 artboards full-bleed edge-to-edge with mobile fullscreen.
- 📹 **1:1 Native WebM Export**: Isolated offscreen recording pipeline capturing crisp, un-zoomed animated sequences at native resolution without live viewport inset glitches.
- ⚡ **Sovereign Ecosystem Rule 7 Compliant**: Precompiled static Tailwind CSS (`output.css`) via standalone Tailwind CLI — completely free of runtime compilers or external CDN dependencies.
- 🔑 **Secretless OIDC PKCE Authentication**: Secure public satellite client posture with S256 code challenge exchange and DID-based user provisioning (`did:key:...`).
- 🌸 **Blossom & Nostr Sovereignty**: SHA-256 content-addressed media storage (BUD-01 PUT) and Nostr NIP-94 kind:1063 metadata event builder.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Django 5.2, `django-environ`, Pillow |
| **Tooling & Env** | `uv` package manager, Python 3.12+ |
| **Frontend** | Konva.js 9.3, `omggif`, Vanilla JS (Modular IIFE) |
| **Styles** | Tailwind CSS 3.4 CLI, Custom Studio CSS |
| **Auth** | OIDC Authorization Code Flow with PKCE (`ModelBackend`) |

---

## Quickstart

### Prerequisites
- Python $\ge$ 3.12
- `uv` installed (`curl -LsSf https://astral.sh/uv/install.sh | sh`)
- Node.js $\ge$ 20 (for Tailwind CLI build)

### Installation & Run

```bash
# 1. Clone repository
git clone https://github.com/iyou-me/iyou_draw.git
cd iyou_draw

# 2. Sync Python environment & install dependencies
uv sync

# 3. Apply database migrations
uv run python manage.py migrate

# 4. Compile static Tailwind stylesheet (Rule 7)
npm install
npm run build:css

# 5. Start development server
uv run python manage.py runserver 127.0.0.1:8011
```

Visit [`http://127.0.0.1:8011/`](http://127.0.0.1:8011/) in your browser.

---

## Project Structure

```
iyou_draw/
├── apps/
│   ├── core/                  # Home gallery, OIDC PKCE authentication backend & views
│   │   ├── auth_pkce.py       # PKCEAuthenticationBackend, S256 verification, DID provisioning
│   │   └── views.py           # Home gallery endpoint
│   └── canvas/                # Studio canvas domain
│       ├── models.py          # CanvasProject model (manifest_data, thumbnail, aspect_ratio)
│       ├── views.py           # Studio editor, JSON detail, save API, preview generator
│       └── urls.py            # Studio & API routes (dual save trailing-slash regex)
├── templates/
│   ├── core/home.html         # Project cards with lazy preview thumbnails
│   ├── canvas/studio.html     # Studio canvas workspace & Immersive Story Mode HUD
│   └── includes/              # Sovereign ecosystem topbar, standard header, Tailwind init
├── static/
│   ├── css/
│   │   ├── input.css          # Tailwind source directive
│   │   ├── output.css         # Compiled, minified static stylesheet (Rule 7)
│   │   └── studio.css         # Studio page layout, stage wraps, dark themes, story mode
│   └── js/
│       ├── canvas_engine.js   # Konva scene graph, gestures, tools, export engine
│       ├── blossom_uploader.js# Blossom BUD-01 SHA-256 uploader & NIP-94 builder
│       └── theme.js           # Safe, observer-free dark/light toggle
├── DEVELOPER_GUIDE.md         # Canonical developer and architectural specification
├── TODO.md                    # Roadmap, milestones, and backlog
└── pyproject.toml             # uv configuration and dependencies
```

---

## Automated Test Suite

Run system checks and the complete automated unit test suite:

```bash
# System checks
uv run python manage.py check

# Run all 42 automated tests
uv run python manage.py test
```

---

## Canonical Documentation

- [`DEVELOPER_GUIDE.md`](./DEVELOPER_GUIDE.md): Comprehensive architectural reference manual covering auth, gesture mathematics, export pipelines, and CSS specs.
- [`TODO.md`](./TODO.md): Roadmap tracking and future milestone backlog.
- [`AGENT.md`](./AGENT.md): Repository operating rules and conventions.
