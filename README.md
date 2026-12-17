<div align="center">

<img src="docs/icon.png" alt="Virtual VJ icon" width="96">

# Virtual VJ

**Live visuals for DJs, right in your browser.**

Point a webcam at the crowd or load a video. Virtual VJ turns it into visuals on a projector that move with the music. You do not need to install anything.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-online-ffd60a?style=for-the-badge&logo=githubpages&logoColor=black)](https://manoelpiovesan.github.io/virtual-vj/)
[![Latest Release](https://img.shields.io/github/v/release/manoelpiovesan/virtual-vj?style=for-the-badge)](https://github.com/manoelpiovesan/virtual-vj/releases/latest)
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
| **123 styles** | ASCII, digital rain, neon edges, glitch, VHS, tunnel, feedback, datamosh, pixel sort, synthwave, hologram and many more. 48 of them are made for videos with a black background. |
| **24 scenes per collection** | A scene saves a full look: background, style, colors and logo. You can keep up to 12 collections. |
| **4 kinds of background** | Webcam, abstract shapes, a video or image file, or animated text. |
| **21 color palettes** | Matrix, Neon, Fire, Vaporwave, Cyberpunk, the real camera colors, and more. |
| **Scene transitions** | Cut, fade, wipe, slide, zoom, glitch, blur and others, about 20 in total. |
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

You can run Virtual VJ in two ways:

- **Online:** open the [live demo](https://manoelpiovesan.github.io/virtual-vj/).
- **Offline on Windows:** download the [latest release](https://github.com/manoelpiovesan/virtual-vj/releases/latest), unzip it, and double-click `Iniciar Virtual VJ.bat`.

> [!TIP]
> The `.bat` file opens Chrome or Edge in a small app window. It also gives the app camera and microphone access without asking each time. Because of this, it is the best way to run a show.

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

The tabs above the slots are **collections**. Each one holds 24 scenes and its own transition. For example, you can keep one collection for each part of the night.

The **Transition** menu sets how one scene changes into the next. The knob next to it sets the time, from 0.15 to 2 seconds.

### Backgrounds

Each scene has its own background. The style is drawn on top of it.

- **Webcam**: the live camera.
- **Abstract shapes**: outlines of squares, stars, hexagons or 3D cubes. They grow on the beat. This is useful when you have no camera.
- **File**: a video that loops, or an image. You can change its size and position. Drop a video on the window to make a new scene with it.
- **Text**: type a word, like your DJ name. Choose one of 23 motions that follow the beat, or choose **Auto** to cycle through them. You can load your own font file (`.ttf`, `.otf`, `.woff` or `.woff2`).

### Look and feel

- **Intensity** sets how hard the visuals react to the beat. **Detail** sets the size of the characters, dots or blocks.
- **Exposure**, **Contrast** and **Threshold** help when the room or the camera is dark. Double-click any slider to reset it.
- **Strobe** flashes in time with the beat, from once per bar up to 1/32 notes.
- **Opacity** on the toolbar fades the whole output. It is not saved in scenes.

> [!NOTE]
> The 48 black-background styles keep black areas black and only change the object. If the background is not fully black, raise **Threshold**. If the object disappears, raise **Exposure**.

### MIDI controller

1. Connect the controller **before** you open the app, or click **↻ Rescan** in the MIDI panel. Allow MIDI access when the browser asks.
2. Click **MIDI Learn**. Every control you can map gets a yellow outline.
3. Click a control on the screen. Then press a pad or turn a knob on your controller.
4. Press `Esc` when you are done.

You can map knobs to sliders such as Intensity, Hue and Strobe. You can also map pads to styles, scenes, collections, Flash, Blackout, No FX and Randomize.

> [!WARNING]
> On Windows, only one program at a time can usually use a MIDI device. Suppose you use the same controller as rekordbox, such as a Pioneer DDJ. In that case, Virtual VJ may show **"midi: in use by another app"**. Therefore, use a second small controller for the visuals, for example an Akai LPD8 or a Korg nanoKONTROL.

### Projector setup

- **Keystone → Corners**: drag the 4 corners until the grid looks square on the wall. Use the arrow keys for small steps.
- **Keystone → Mask**: show only a rectangle, square or circle. The rest stays black. This is useful for a screen, a door or an object.

The keystone and the mask belong to your room setup. Because of this, they are saved, but they are not part of scenes.

### Settings and projects

Click **⚙** to open the settings.

- **Interface style**: choose one of six looks, each with a dark and a light mode. The default is *Hardware*. This changes only the control panel, never the projector.
- **Project**: **Save project…** writes everything to one `.vvj` file. This includes scenes, settings, MIDI mappings, videos, images, the logo and fonts. **Open project…** loads such a file and replaces the current project. You can also drop a `.vvj` file on the window.

### Phone remote

You can control Virtual VJ from your phone over Wi-Fi. The phone shows your scenes, the main buttons and some faders.

> [!NOTE]
> The remote needs a small helper, `remote_server.py`. It uses Python 3 and nothing else to install. The online demo cannot use the remote, because a web page on the internet cannot reach a phone on your home network.

1. Connect the computer and the phone to the **same Wi-Fi**.
2. In the app folder, run `python3 remote_server.py`.
3. Open `http://localhost:8765/` in Chrome or Edge on the computer.
4. Click **Remote** in the top bar. Scan the QR code with the phone camera. If the code does not scan, type the address shown under it.

On the phone you can pick scenes and collections, press Flash, Blackout, No FX, Randomize, Prev, Next and TAP, and move the faders for Intensity, Detail, Strobe, Opacity, Hue and Exposure. The phone cannot save, open or delete anything.

> [!WARNING]
> Anyone on the same Wi-Fi who has the link can control your visuals. The link holds a secret code that changes each time you start the helper. At events, use your phone hotspot or a private network.

> [!TIP]
> Some venue Wi-Fi networks stop devices from seeing each other. If the phone cannot connect, turn on the hotspot on your phone and connect the computer to it. Also, if the page does not open, allow Python through the firewall of your computer.

## Performance tips

- Look at the **gpu** label in the status bar. On a laptop with two graphics cards, it should name the strong one, for example NVIDIA. If it says *Intel*, open **Windows Settings → System → Display → Graphics**. Add Chrome or Edge and set it to **High performance**.
- Set **FPS limit** to 30. This leaves more room for your DJ software, and 30 FPS is usually enough for a projector.
- Turn off **Panel preview** during the show. Then the GPU draws only one image. The scene slots grow to fill the space.
- If the app is still slow, set **Resolution** to *Medium* or *Light*.

## Files in this repository

| Path | What it is |
|---|---|
| `index.html` | The whole app: HTML, CSS, JavaScript and WebGL2 shaders in one file. |
| `Iniciar Virtual VJ.bat` | Windows launcher. It starts Chrome or Edge in app mode with its own profile. ("Iniciar" means "Start" in Portuguese.) |
| `remote_server.py` | Optional helper for the phone remote. It serves the app on your Wi-Fi and passes the taps from the phone to the app. |
| `LEIA-ME.md` | The full user guide in Portuguese. ("Leia-me" means "Read me".) |
| `docs/` | Images used by this README and the app icon. |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are. |
| `perfil/` | Not in the repository. The launcher creates it to store the browser profile ("perfil" means "profile"). You can delete it at any time. |

## Contributing

There is no build step and there are no dependencies. To work on the app:

1. Fork and clone the repository.
2. Open `index.html` in Chrome or Edge.
3. Edit `index.html` and reload the page.

The camera and microphone need a secure page. A `file://` page works in Chrome and Edge. However, if you serve the folder over your local network, use `https` or `localhost`.

Bug reports and ideas are welcome in [Issues](https://github.com/manoelpiovesan/virtual-vj/issues). Pull requests are welcome too. Please keep the app in one file and test it in Chrome or Edge.

> [!IMPORTANT]
> The app needs **WebGL2** and the **Web MIDI API**. Chrome and Edge support both. Other browsers may not work well, so test there first. Also, the `.bat` launcher works only on Windows. On macOS or Linux, open `index.html` in Chrome yourself.

## Support the project

If you enjoy Virtual VJ and want to help it grow, you can support it on Ko-fi:

<a href="https://ko-fi.com/L3L61SRB88">
  <img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Support me on Ko-fi">
</a>
