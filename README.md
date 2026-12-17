<div align="center">

# Virtual VJ

**Virtual VJ** turns your webcam and the music into live DJ visuals on a projector — 123 GPU styles, BPM-synced strobe, MIDI Learn. No install.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-online-ffd60a?style=for-the-badge&logo=githubpages&logoColor=black)](https://manoelpiovesan.github.io/virtual-vj/)
[![Pages](https://img.shields.io/github/deployments/manoelpiovesan/virtual-vj/github-pages?style=for-the-badge&label=pages&logo=github)](https://github.com/manoelpiovesan/virtual-vj/actions)
[![Latest Release](https://img.shields.io/github/v/release/manoelpiovesan/virtual-vj?style=for-the-badge)](https://github.com/manoelpiovesan/virtual-vj/releases/latest)
[![WebGL2](https://img.shields.io/badge/WebGL-2.0-990000?style=for-the-badge&logo=webgl&logoColor=white)](https://developer.mozilla.org/docs/Web/API/WebGL2RenderingContext)
[![JavaScript](https://img.shields.io/badge/JavaScript-no%20build-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)](index.html)
[![No install](https://img.shields.io/badge/Install-none-3cf2ff?style=for-the-badge)](https://manoelpiovesan.github.io/virtual-vj/)
[![Platform](https://img.shields.io/badge/Platform-Chrome%20%7C%20Edge%20%7C%20Windows-black?style=for-the-badge)](https://github.com/manoelpiovesan/virtual-vj/releases/latest)
[![Ko-Fi](https://img.shields.io/badge/Support-Ko--Fi-ff5f5f?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/L3L61SRB88)

<br>

[Live demo](https://manoelpiovesan.github.io/virtual-vj/) •
[Download](https://github.com/manoelpiovesan/virtual-vj/releases/latest) •
[Usage](#usage) •
[Guia em português](LEIA-ME.md) •
[Support](#support-the-project)

</div>

![Virtual VJ control panel](docs/interface.png)

## Features

- **123 styles**: ASCII, digital rain, neon edges, neon bloom, neon chroma, glitch, tunnel, VHS, pop art, terminal, hex dump, ANSI, infinite feedback, datamosh, terrain, contour map, hex mosaic, stained glass, oscilloscope, Lissajous, LED wall, video wall, tiny planet, op art, zoom blur, cel shade, pixel sort, starfield, synthwave, hologram, droste, shatter, night vision, block glitch, fine-line sketch…
- **Made for black-background loops**: CGA DOS, Teletext, Braille, Code Object, Echo Trails, Fire Aura, Electric Arc, Aura Rings, Laser Scan, Clone Burst, Light Rays, Signal Tear, Pixel Dust, Edge ASCII, Extrude 3D, Shockwave, Mandala, Light Drip, Sparks, Liquid Chrome, Constellation, Anaglyph 3D, Neon Stripes, Pocket LCD, ZX Clash, DOS Windows, Circuit Board, Target HUD, Barcode, Voxels, Point Cloud, Plasma Fill, Nebula Fill, Slice Explode, Mirror Floor, Laser Web, Bubbles, EQ Fill, Blob Tracker, Reticle Lock, Zoom Inspector, Scan Metrics, Mesh Lock, Brick Handheld, Virtual Red, VFD Display, Plasma Panel and Color Handheld keep black black and act on the object (tune with Threshold and Exposure)
- **Scene names**: name each scene in its dialog (pencil button to rename); the thumbnail shows the name
- **Resizable preview**: drag the handle between the preview and the scenes to shrink the preview and get bigger scene thumbnails; double-click to go back to automatic
- **24 scenes, each with its own background**: click an empty slot to add a scene and pick its background (webcam, abstract shapes, a video or image file, or animated text), set it up live, and save it together with the style, image controls, colors and logo. Recall it with one click or a MIDI pad; ◀ ▶ (next to the Scenes), the arrow keys and auto-switch cycle the saved scenes
- **21 color gradings**: Matrix, Neon, Fire, Ice, Rainbow, White, Sunset, Vaporwave, Cyberpunk, Teal & Orange, Toxic, Lava, Ocean, Blacklight, Infrared, Pastel, Blood, Gold, Sepia, Noir red and the real camera colors, with hue shift and animated colors
- **Scene collections**: up to 12 named sets of 24 scenes each, switched with one click (or a MIDI pad) on the tabs above the slots; rename, add and delete them there
- **Scene transitions**: cut, fade, dip to black, white flash, wipe (sideways or up), slide (sideways or up), zoom, shrink, spin, flip, circle, diamond, doors, clock, blinds, blocks, pixelate, glitch, blur or random, with adjustable time (MIDI-mappable), saved per collection; the outgoing frame holds until the next background has loaded
- **Audio-reactive**: mic/line-in beat detection, or manual BPM with tap tempo
- **Image controls**: exposure, contrast and threshold for dim cameras or dark venues
- **Strobe knob**: off → 1 bar → 1/32, locked to the beat
- **Text background**: type a word, a name or a drop message and run it through any style with 23 beat-reactive motions (glitch, VHS, typo wall, diagonal wall, poster, slit shift, cut, grid flash, echo, 3D extrude / carousel / runway / spin, plus pulse, slam, word flash, wave, bounce, scatter, orbit, tunnel, flip, marquee) or let **Auto** cycle them. Load your own font (`.ttf`, `.otf`, `.woff`, `.woff2`): it is kept in the app, sent to the projector and remembered per scene
- **Compact panel**: preview and scenes fit without scrolling (the preview shrinks to the space left; turn **Panel preview** off and the scene slots fill that area with all 24 as large thumbnails, no scrolling), one-line toolbar, and collapsible sections in the right column
- **Project files** (⚙ Settings → Project, `Ctrl+S` / `Ctrl+O`): save everything — scenes, settings, MIDI map, scene videos and images, logo and fonts — into one `.vvj` file and open it later or on another computer (or drop it on the window)
- **Interface styles** (⚙ Settings): six real looks, not just colors, each with a **dark and a light mode** (or follow the system) — **Hardware** (the default: rack gear with metal, screws, amber LCD and faders), Retro Paint (neo-brutalist, the original), Studio (flat dark, pro app), Terminal (green-phosphor monospace console), Booth (inspired by rekordbox: charcoal panels with title bars, ticked faders, blue and cue orange) and Crate (inspired by Serato: pure black, borderless, playhead sliders, red and cyan). The projector output is never affected
- **Randomize** (dice button or `R`, MIDI-mappable): picks an effect and shuffles intensity, detail, exposure, contrast, threshold, palette, hue and animated colors, keeping the background, logo and everything else
- **No FX / bypass**: a button (or `N`) to drop the effect and show the raw video / webcam
- **MIDI Learn**: map any pad, knob or fader
- **Output opacity**: a fader on the toolbar for the whole output (effects, video, text and logo), MIDI-mappable; it is not part of the scenes and goes back to 100% when the app is reopened
- **Keystone**: drag 4 corners to fit a tilted projector
- **Projection mask** (inside Keystone → Mask): show only a rectangle, square or circle of the projection and keep the rest black — drag and resize it on a mini preview, live on the projector
- **Abstract shapes background**: no webcam? Feed the effects with wireframe squares, diamonds, hexagons, stars or 3D cubes
- **Video / image backgrounds**: a file per scene (videos loop, images fill the frame); drop a video on the window to create a scene for it, switch clips live by switching scenes. **Size and position** are adjustable per scene (the rest of the frame stays black) and MIDI-mappable
- **Logo overlay**: drop a PNG on top of the visuals, or mix it into the camera so it gets the effect too, and animate it (spin 360° continuously or on every beat, pump, breathe, bounce, shake, blink, wobble, float, orbit, flip) with a MIDI-mappable speed; **Mirror** flips the logo along with the background
- **Light**: one HTML file, WebGL2 shaders, ~0.1 ms CPU per frame

![Some of the styles](docs/styles.png)

## Usage

1. Extend your desktop to the projector (`Win + P`).
2. Open the [live demo](https://manoelpiovesan.github.io/virtual-vj/), or double-click `Iniciar Virtual VJ.bat` to run offline (Chrome/Edge).
3. Click the **▶ play button** (top right, "Open output"), move the window to the projector and press `F` for fullscreen.

| Key | Action |
|---|---|
| `1`–`0`, `Shift`/`Alt` + number | Pick a style |
| `Space` / `B` | Flash / blackout |
| `T` | Tap tempo |
| `G` | Keystone grid |

> The interface screenshot shows the default Hardware style with the abstract shapes background; with a webcam the visuals follow you.

## Support the Project

If you enjoy the project and want to support future development:

<p align="left">
  <a href="https://ko-fi.com/L3L61SRB88">
    <img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-Fi">
  </a>
</p>
