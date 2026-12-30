<div align="center">

<img src="docs/icon.png" alt="Virtual VJ icon" width="96">

# Virtual VJ

**Live visuals for DJs, right in your browser.**

Point a webcam at the crowd or load a video. Virtual VJ turns it into visuals on a projector that move with the music. You do not need to install anything.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-online-ffd60a?style=for-the-badge&logo=githubpages&logoColor=black)](https://manoelpiovesan.github.io/virtual-vj/)
[![Latest Release](https://img.shields.io/github/v/release/manoelpiovesan/virtual-vj?style=for-the-badge)](https://github.com/manoelpiovesan/virtual-vj/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/manoelpiovesan/virtual-vj/total?style=for-the-badge&logo=github)](https://github.com/manoelpiovesan/virtual-vj/releases)
[![WebGL2](https://img.shields.io/badge/WebGL-2.0-990000?style=for-the-badge&logo=webgl&logoColor=white)](https://developer.mozilla.org/docs/Web/API/WebGL2RenderingContext)
[![No install](https://img.shields.io/badge/Install-none-3cf2ff?style=for-the-badge)](https://manoelpiovesan.github.io/virtual-vj/)
[![Ko-Fi](https://img.shields.io/badge/Support-Ko--Fi-ff5f5f?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/L3L61SRB88)

[Live demo](https://manoelpiovesan.github.io/virtual-vj/) •
[Download](https://github.com/manoelpiovesan/virtual-vj/releases/latest) •
[Quick start](#quick-start) •
[Guia em português](LEIA-ME.md)

</div>

![The Virtual VJ control panel](docs/interface.png)

## Why use it

Most VJ software costs money, needs a strong computer, or takes hours to learn. Virtual VJ is different:

- **It is free and runs in Chrome or Edge.** Open the web page, or copy the folder to a USB stick and run it offline.
- **It follows the beat.** It listens to a microphone or line-in, finds the beat, and makes the visuals pulse, flash and change with it. You can also tap the tempo by hand.
- **It is light.** All effects run on the graphics card (GPU). The app uses about 0.1 ms of CPU time per frame, so your DJ software keeps the processor.
- **You can play it like an instrument.** Connect any USB MIDI controller and map its pads, knobs and faders to the app in a few clicks.

Here is what you get:

| | |
|---|---|
| **149 styles** | ASCII, digital rain, neon edges, glitch, VHS, tunnel, feedback, datamosh, pixel sort, synthwave, hologram and many more. 68 of them are made for videos with a black background. |
| **24 scenes per collection** | A scene saves a full look: background, style, colors and logo. You can keep up to 100 collections. |
| **4 kinds of background** | Webcam, abstract shapes, a video or image file, or animated text. |
| **22 color palettes** | Matrix, Neon, Fire, Vaporwave, Cyberpunk, the real camera colors, and more. Make and save your own in the palette editor. |
| **Scene transitions** | Cut, fade, wipe, slide, zoom, glitch, blur and others, about 20 in total. |
| **Flash** | A full white flash, or a **Glow** flash that lights up only the bright areas and keeps black black. Pick it with the button next to **Flash**, with an intensity slider. A **Glow** slider, below **Strobe**, blinks the glow in time with the music. |
| **Palette or style for a whole collection** | Right-click a color palette or a style to add it to every slot of the collection, then Save or Undo (`Ctrl+Z` also works). |
| **Chroma key** | In a video or image scene, turn a green or blue screen black, with key color and tolerance. |
| **Cutout person** | In a webcam scene, keep only the people and turn the background black. Needs the Windows app and a good graphics card. |
| **Two decks** (optional) | Load a scene on deck A and another on deck B, and mix them with the crossfader. Both stay alive while effects, colors and sliders blend. |
| **Projector tools** | Fix a tilted projector with 4 corners. Show only a rectangle or circle and keep the rest black. |
| **Logo overlay** | Put your logo on top of the visuals, or mix it into the image so it gets the effect too. |
| **Project files** | Save all your scenes, settings and media into one `.vvj` file. |

![Some of the styles](docs/styles.png)

## Quick start

### What you need

- Google Chrome or Microsoft Edge with WebGL2. Most computers from the last ten years have it.
- A projector or a second screen.
- A webcam and a microphone (or line-in). Both are optional. Without a camera, the app shows a demo animation.

### Run it

You can run Virtual VJ in three ways:

- **Windows app:** download `VirtualVJ.exe` from the [latest release](https://github.com/manoelpiovesan/virtual-vj/releases/latest) and double-click it. It is one file and you do not install anything. It opens the app in Edge or Chrome. It also includes the [phone remote](#phone-remote).
- **Online:** open the [live demo](https://manoelpiovesan.github.io/virtual-vj/). This version has no phone remote.
- **Offline from the folder:** download the source code from the latest release, unzip it, and double-click `Iniciar Virtual VJ.bat`. This version has no phone remote either.

> [!TIP]
> The Windows app and the `.bat` file both open Chrome or Edge in a small app window. They also give the app camera and microphone access without asking each time. Because of this, they are the best ways to run a show.

> [!NOTE]
> Things to know about `VirtualVJ.exe`:
> - The file is not signed, so Windows may show a blue "Windows protected your PC" screen. Click **More info**, then **Run anyway**.
> - The first time, Windows Firewall asks if the app can use the network. Allow **private networks**. The phone remote needs this.
> - Your scenes and settings are saved in `%LOCALAPPDATA%\Virtual VJ`. To keep them next to the file instead, for example on a USB stick, start the app with `--portable`.
> - It needs Edge or Chrome. Edge comes with Windows 10 and 11.

### Your first show

1. Connect the projector as an **extended** screen. On Windows, press `Win + P` and choose *Extend*.
2. Open the app. The control panel appears on your laptop.
3. Click the **▶ play button** at the top right ("Open output"). The output window opens and tries to move to the second screen. If it does not move, drag it to the projector.
4. Click once in the output window, or press `F`, to make it full screen.
5. Under *Video & performance*, pick your camera. Under *Audio*, pick the microphone or line-in.
6. Click an empty scene slot (**+**) to make your first scene. Then choose a style on the left.

### Keyboard shortcuts

Use these keys in the control panel. The **?** button in the app shows the same list.

| Key | What it does |
|---|---|
| `1`–`9`, `0` | Pick styles 1 to 10 |
| `Shift` + number | Pick styles 11 to 20 |
| `Alt` + number | Pick styles 21 to 30 |
| `←` / `→` | Go to the previous or next scene |
| `Space` | Flash |
| `B` | Blackout |
| `N` | No FX: show the raw video with no effect |
| `R` | Randomize the effect and its settings |
| `T` | Tap the tempo |
| `G` | Show the keystone grid |
| `F` | Full screen (in the output window) |
| `Ctrl+S` / `Ctrl+O` | Save or open a project |

## Main controls

### Scenes and collections

A **scene** is a snapshot of the whole look. It stores the background, the style, the image controls, the colors and the logo. Click a saved scene, press a MIDI pad, or use the arrow keys to bring it back.

Deleted or overwrote a scene by mistake? Press `Ctrl+Z` or click **↶ undo** to bring it back. It also works for **clear** and for deleted collections. The app remembers the last 20 changes until you close it.

Give scenes a **color** to find them fast, for example by mood. Pick it in the scene window, or right-click a slot to step through the colors. The color also shows on the phone remote.

The tabs above the slots are **collections**. Each one holds 24 scenes and its own transition. For example, you can keep one collection for each part of the night. The **⧉** button duplicates the open collection with all its scenes and files, and the copy is independent.

The **Transition** menu sets how one scene changes into the next. The knob next to it sets the time, from 0.15 to 2 seconds.

Want to mix two scenes like a DJ? Open **⚙ Settings → Decks** and pick **2 decks** (the default is **1 deck**). Below the preview you get two **decks**, **A** and **B**, with a **crossfader** between them. The output is the mix of the two. Drag a scene to a deck to load it there. A click on a scene (or a MIDI pad, the arrow keys or the phone) loads it on the deck that is most on air, with the transition you picked. Loading the deck that is off air is invisible, so you can prepare the next scene there.

Unlike a transition, both scenes keep moving, and their sliders, colors and effects mix on the way. The control panel follows the deck that is most on air, and what you change stays on that deck without changing the saved scene. While the fader is between two different styles or backgrounds, the app draws both, so it needs more from the graphics card.

### Backgrounds

Each scene has its own background. The style is drawn on top of it.

- **Webcam**: the live camera.
- **Abstract shapes**: outlines of squares, stars, hexagons or 3D cubes. They grow on the beat. This is useful when you have no camera.
- **File**: a video that loops, or an image. You can change its size, position and playback speed (**Video speed**, 0.25× to 2×, saved with the scene). Drop a video on the window to make a new scene with it.
- **Text**: type a word, like your DJ name. Choose one of 23 motions that follow the beat, or choose **Auto** to cycle through them. You can load your own font file (`.ttf`, `.otf`, `.woff` or `.woff2`).

### Look and feel

- **Intensity** sets how hard the visuals react to the beat. **Detail** sets the size of the characters, dots or blocks.
- **Exposure**, **Contrast** and **Threshold** help when the room or the camera is dark. Double-click any slider to reset it.
- **Strobe** flashes in time with the beat, from once per bar up to 1/32 notes.
- **Opacity** on the toolbar fades the whole output. It is not saved in scenes.

> [!NOTE]
> The 68 black-background styles keep black areas black and only change the object. If the background is not fully black, raise **Threshold**. If the object disappears, raise **Exposure**.

### Shadertoy shaders

Copy the whole code of the **Image** tab on [shadertoy.com](https://www.shadertoy.com), click **+ Add shader**, paste it and click **Add pasted code**. It shows up at the end of the Styles list with an **ST** badge, with **Speed** and **Colors** (original or the app palette) controls. For `iChannel0`–`iChannel3` you pick the scene background, noise or audio, and `iMouse` becomes a control. If the shader has a **Common** tab, paste its code first and the Image code below it. Buffer tabs, sound shaders, cubemaps and the site's own textures are not supported. Each shader keeps its author's license (CC BY-NC-SA 3.0 when none is written).

### ISF shaders

Virtual VJ runs **ISF** shaders. ISF (Interactive Shader Format) is a shader file with a small JSON header, and thousands of them are free at [isf.video](https://isf.video). A shader you add shows up at the end of the Styles list. It also goes to the projector and is saved in your project.

1. Click **+ Add shader** above the Styles list.
2. Choose one or more `.fs` files, or a `.zip` with many shaders (every shader inside is added, the rest of the pack is ignored), or paste the code. You can also drop them on the window.
3. Click the new card. Its controls show up on the right, under **Shader**.

Good to know:
- A shader has its own controls. Intensity, Detail and the palette do not change it.
- The first 8 sliders of a shader can go to a MIDI knob. In MIDI Learn they are called "Shader: …".
- A scene keeps the shader and its settings. Buttons (events) work for one frame, like in other ISF apps.
- An `image` input gets the scene background (camera, video, shapes or text). An `audio` or `audioFFT` input gets the sound from your microphone. With no microphone it gets a version made from the BPM.
- Multi-pass shaders work, with `TARGET`, `PERSISTENT` and `FLOAT` buffers and `WIDTH` and `HEIGHT` formulas such as `$WIDTH/4.0`.
- Not supported: custom vertex shaders (`.vs`) and `IMPORTED` images. They show as black, with a note.
- If a shader does not compile, the app shows the error with the line number of your file.

The folder [`examples/isf`](examples/isf) has seven small shaders you can import and learn from.

### MIDI controller

1. Connect the controller **before** you open the app, or click **↻ Rescan** in the MIDI panel. Allow MIDI access when the browser asks.
2. Click **MIDI Learn**. Every control you can map gets a yellow outline.
3. Click a control on the screen. Then press a pad or turn a knob on your controller.
4. Press `Esc` when you are done.

You can map knobs to sliders such as Intensity, Hue and Strobe. You can also map pads to styles, scenes, collections, Flash, Blackout, No FX and Randomize.

If your controller has lights, the app turns on the pad of the scene that is playing. It does the same for the open collection, the style, Blackout and other switches. **Pad color** in the MIDI panel changes the color or the brightness, depending on the controller. Some controllers need a special mode before they accept lights from a computer.

> [!WARNING]
> On Windows, only one program at a time can usually use a MIDI device. Suppose you use the same controller as rekordbox, such as a Pioneer DDJ. In that case, Virtual VJ may show **"midi: in use by another app"**. Therefore, use a second small controller for the visuals, for example an Akai LPD8 or a Korg nanoKONTROL.

### Projector setup

- **Keystone → Corners**: drag the 4 corners until the grid looks square on the wall. Use the arrow keys for small steps.
- **Keystone → Mask**: show only a rectangle, square or circle. The rest stays black. This is useful for a screen, a door or an object.
- **Keystone → Areas**: project on several objects with one projector. Draw up to 8 areas (boxes, columns, the front of the booth), square or round, and choose what each one shows: a saved scene, the live scene, or the same as another area (**Follow area 1**…). Everything else stays black. The outlines show on the projector while the tab is open. A scene's logo does not show inside its area. To change what an area shows, drag a scene onto it in the preview, or pick the area under **Scenes go to** and click a scene (works from MIDI pads too).

The keystone and the mask belong to your room setup. Because of this, they are saved, but they are not part of scenes.

### Settings and projects

Click **⚙** to open the settings.

- **Decks**: **1 deck** plays the scene you click. **2 decks** adds decks A and B with a crossfader. If you go back to 1 deck, the scene that is most on air keeps playing.
- **Interface style**: choose one of six looks, each with a dark and a light mode. The default is *Hardware*. This changes only the control panel, never the projector.
- **Project**: **Save project…** writes everything to one `.vvj` file. This includes scenes, settings, MIDI mappings, videos, images, the logo and fonts. **Open project…** loads such a file and replaces the current project. You can also drop a `.vvj` file on the window.

### Phone remote

You can control Virtual VJ from your phone over Wi-Fi. The phone shows your scenes, the main buttons and some faders.

<p align="center"><img src="docs/remote.png" alt="The phone remote: main buttons, collections and scenes" width="300"></p>

> [!NOTE]
> The remote works in the **Windows app**, which has the server built in. On macOS or Linux, run the small helper `remote_server.py` instead (Python 3, nothing else to install). The online demo and the `.bat` version do not have the remote, and the **Phone remote** option does not show there. A web page on the internet cannot reach a phone on your home network, so the app needs a small server on your computer.

1. Connect the computer and the phone to the **same Wi-Fi**.
2. Open `VirtualVJ.exe`. (On macOS or Linux: run `python3 remote_server.py` in the app folder, then open `http://localhost:8765/` in Chrome.)
3. Open **Settings** (⚙) and click **Connect a phone…**. Scan the QR code with the phone camera. If the code does not scan, type the address shown under it. While a phone is connected, a small green remote icon shows near ⚙.

On the phone you can pick scenes and collections, press Flash, Blackout, No FX, Randomize, Prev, Next and TAP, and move the faders for Intensity, Detail, Strobe, Opacity, Hue, Exposure and, with 2 decks, the crossfader. The phone cannot save, open or delete anything.

> [!WARNING]
> Anyone on the same Wi-Fi who has the link can control your visuals. The link holds a secret code that changes each time you start the app. At events, use your phone hotspot or a private network.

> [!TIP]
> Some venue Wi-Fi networks stop devices from seeing each other. If the phone cannot connect, turn on the hotspot on your phone and connect the computer to it. Also, if the page does not open, allow the app through the firewall of your computer.

## Performance tips

- Look at the **gpu** label in the status bar. On a laptop with two graphics cards, it should name the strong one, for example NVIDIA. If it says *Intel*, open **Windows Settings → System → Display → Graphics**. Add Chrome or Edge and set it to **High performance**.
- Set **FPS limit** to 30. This leaves more room for your DJ software, and 30 FPS is usually enough for a projector.
- Turn off **Panel preview** during the show. Then the GPU draws only one image. The scene slots grow to fill the space.
- If the app is still slow, set **Resolution** to *Medium* or *Light*.

## Files in this repository

| Path | What it is |
|---|---|
| `index.html` | The app: the HTML and the main JavaScript. |
| `css/app.css` | All the styles, including the themes. |
| `js/effects.js` | The WebGL2 shaders and the list of effects. |
| `js/isf.js` | The ISF support: it reads the header and turns the shader into WebGL2 code. |
| `examples/isf/` | Seven example ISF shaders. |
| `tests/` | Tests for `js/isf.js`. Run them with `node --test tests/isf.test.js`. |
| `Iniciar Virtual VJ.bat` | Windows launcher. It starts Chrome or Edge in app mode with its own profile. ("Iniciar" means "Start" in Portuguese.) |
| `remote_server.py` | Phone remote helper for macOS and Linux (Python 3). The Windows app already has this built in. |
| `launcher/` | The source of `VirtualVJ.exe`. It is a small Go program that holds the app, runs the phone remote server and opens Edge or Chrome. |
| `.github/workflows/build-windows.yml` | Builds `VirtualVJ.exe` on GitHub. It makes a new release when the app changes on `main`, and also runs when you push a tag like `v1.28.0` or start it by hand. |
| `LEIA-ME.md` | The full user guide in Portuguese. ("Leia-me" means "Read me".) |
| `docs/` | Images used by this README and the app icon. |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are. |
| `perfil/` | Not in the repository. The launcher creates it to store the browser profile ("perfil" means "profile"). You can delete it at any time. |

## Contributing

There is no build step and there are no dependencies. To work on the app:

1. Fork and clone the repository.
2. Open `index.html` in Chrome or Edge.
3. Edit `index.html`, `css/app.css` or `js/effects.js` and reload the page.

The camera and microphone need a secure page. A `file://` page works in Chrome and Edge. However, if you serve the folder over your local network, use `https` or `localhost`.

Bug reports and ideas are welcome in [Issues](https://github.com/manoelpiovesan/virtual-vj/issues). Pull requests are welcome too. Please keep it without a build step (plain `<script>` files, no ES modules, so it still opens from disk) and test it in Chrome or Edge. A new file also has to be added to `launcher/main.go` and `remote_server.py`.

### Run the tests

The ISF code has tests that need only Node 18 or newer:

```bash
node --test tests/isf.test.js
```

### Build the Windows app

GitHub builds `VirtualVJ.exe` for you. Push a tag that starts with `v`, for example `v1.28.0`, and the file appears in that release. You can also run **Build Windows app** by hand in the Actions tab and download the file from the run page.

To build it on your own computer, install Go 1.22 or newer. Then run:

```bash
cp -r index.html css js launcher/assets/
cd launcher
go test ./...
GOOS=windows go build -ldflags "-H=windowsgui -s -w" -o ../dist/VirtualVJ.exe .
```

> [!IMPORTANT]
> The app needs **WebGL2** and the **Web MIDI API**. Chrome and Edge support both. Other browsers may not work well, so test there first. Also, the Windows app and the `.bat` launcher work only on Windows. On macOS or Linux, open `index.html` in Chrome yourself.

## Support the project

If you enjoy Virtual VJ and want to help it grow, you can support it on Ko-fi:

<a href="https://ko-fi.com/L3L61SRB88">
  <img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi">
</a>

## License

Virtual VJ is source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE), with an extra permission for performances.

- **You can** use it, study it, change it and share it for noncommercial purposes.
- **You can** use it to make visuals at performances and events, **including paid ones**.
- **You cannot** sell it, rent it or charge for it, modified or not.
- Other commercial uses need the author's permission.

This summary does not replace the [license text](LICENSE).

Copyright (c) 2026 Manoel Rodrigues. The files in `mediapipe/` are by Google, under the Apache License 2.0.
