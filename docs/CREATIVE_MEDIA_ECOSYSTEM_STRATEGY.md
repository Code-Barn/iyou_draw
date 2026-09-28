# Creative Media Ecosystem Strategy: The Omni-Social Studio Stack
**Document Identifier:** OMNI-MEDIA-STRATEGY-V1  
**Hub Coordination:** omni_social / iyou_draw / iyou_baba  
**Status:** Living Canonical Strategy  

---

## 1. Architectural Philosophy: The Spatial vs. Temporal Boundary

Creative software excels when it does not attempt to solve every medium simultaneously. The Omni-Social media ecosystem partitions creative tooling into dedicated, interoperable instruments communicating over content-addressed storage (Blossom BUD-01) and Nostr metadata (Kind 1063):

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       THE CREATIVE MEDIA QUARTET                            │
│                                                                             │
│  iyou_draw             iyou_toon              iyou_clip         iyou_muse   │
│  (Spatial Canvas)      (Cel Animation)        (Video Timeline)  (Exhibition)│
│  - 2D Artboard         - Frame-by-Frame       - Multi-Track     - BUD-01    │
│  - Doodles & Brushes   - Onion Skinning       - Cuts & Splices  - WoT Safe  │
│  - Sticker Forge       - Video Rotoscoping    - Audio Mixing    - Portfolios│
│  - Silent Instrument   - Transparent Loops    - Transitions     - No Noise  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 1.1 The Inviolable Scope of `iyou_draw`
- **Spatial Composition Only:** Operates on an $(x, y)$ coordinate space with z-order stacking.
- **Silent Instrument:** Contains zero audio decoding, playback, or synchronization logic. Keeping `draw` silent avoids playheads, waveform renderers, and timeline bloat.
- **Continuous Loops & Plates:** Videos and GIFs are treated strictly as dynamic visual plates or floating picture-in-picture cutouts—not editable sequences.

---

## 2. The Creative Quartet Matrix

| Application | Core Medium | Time Model | Audio Model | Primary User Action |
| :--- | :--- | :--- | :--- | :--- |
| **`iyou_draw`** | Spatial 2D Artboard | Continuous Loop / Static | Silent | Paint, collage, stamp, typography, bake stickers. |
| **`iyou_toon`** | Flipbook / Cel Animation | Frame-by-Frame ($t$ = frame index) | Scratch / Guide Track | Onion-skin doodling, frame tracing, character movement, stop-motion. |
| **`iyou_clip`** | Multi-Track Video Timeline | Sequential Tracks ($t$ = clock time) | Multi-Channel (Music + Mic + SFX) | Splice, trim, order clips, add transitions, audio ducking, subtitle burns. |
| **`iyou_muse`** | Exhibition & Discovery | Rendered Artifacts (BUD-01) | Playback Only | Public art sharing, portfolio galleries, clean artist attribution. |

---

## 3. The Video Dilemma: Rotoscoping vs. Collaging

When users combine video with drawing, the intent branches into two distinct workflows:

### 3.1 Collaging (`iyou_draw`)
- A single drawing session creates a persistent static overlay atop a looping background video.
- Example: Drawing neon horns or sunglasses on a 10-second selfie video. The illustration does not track or morph across frames; it acts as a spatial frame or graphic plate.

### 3.2 Rotoscoping (`iyou_toon`)
- An imported video is sampled into discrete image frames at a set cadence (e.g., 12 fps or 24 fps).
- The user draws frame-by-frame on individual transparent cels with **onion skinning** (semi-transparent previews of adjacent frames).
- Produces true hand-animated overlays that move dynamically with the video footage.
- Exported as transparent WebM or GIF loops consumable by `iyou_draw` as stickers or `iyou_clip` as overlays.

---

## 4. Client-Side Browser Memory Physics & Duration Limits

Video rendering and animated exports are executed client-side via JavaScript, HTML5 Canvas `captureStream`, WebCodecs, and `MediaRecorder`. Duration limits are governed by browser memory constraints, not artistic gatekeeping:

1. **Client-Side RAM Ceiling:**
   - Uncompressed 1080×1920 RGBA frames at 30 fps consume ~248 MB per second of raw canvas buffer memory.
   - Mobile WebKit (iOS) and Chromium (Android) terminate browser tabs exceeding 1.5 GB to 2.0 GB of memory pressure.
2. **Thermal & Battery Protection:**
   - Encoding client-side streams pushes mobile GPUs to peak TDP. Sustained rendering beyond 60s risks frame drops and thermal throttling.
3. **Canonical Duration Tiers:**
   - **4s / 10s:** Looping animated stickers and social graphics.
   - **15s / 30s:** Short-form story and reel standards.
   - **60s:** Maximum client-side rendering ceiling with memory health safeguards.
   - Longer productions belong in desktop-class non-linear workflows with chunked disk caches.

---

## 5. Sovereign Sharing & Safety (`iyou_muse`)

1. **Decoupled Creation vs. Exhibition:**
   - `iyou_draw` remains a distraction-free studio with no social feeds, comment sections, or algorithmic feeds.
2. **Attribution-First Gallery (`iyou_muse`):**
   - Renders published Blossom BUD-01 hashes with immutable Nostr Kind 1063 metadata: Title, Artist DID, Date, and License.
3. **Inherited Web-of-Trust Ring-Fencing:**
   - Minor accounts (`dep.bracket`) inherit parental distance boundaries ($\le 1$), ensuring child creations are visible only to verified family rings.
   - `iyou_safe` monitors public broadcasts with NIP-36 blur shields, keeping discovery safe without central censorship.
