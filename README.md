# Kosmos Studios

[Open Kosmos Studios in your browser](https://kosmos-studios.nearbybough32.chatgpt.site)

Turn video into animated ASCII art in a modern browser. Preview changes in your browser, adjust the character set and effects, then render a selected range with native FFmpeg. Your video stays on your device. Personal footage, exports and installed dependencies are excluded.

## Browser edition and self-hosting

The static edition processes local files entirely inside the browser. It records in real time using MediaRecorder. Keep the tab visible. Formats depend on your browser (WebM or MP4 and PNG snapshots). Large recordings use memory and may drop frames, especially on phones. Use the local edition for precise timing, GIFs or PNG sequences.

To self-host, run `python3 build_site.py` from this checkout and serve only the five files in `dist/` on a static HTTPS host. For a local preview run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` and visit http://127.0.0.1:8080. On Windows replace python3 with py -3. Never expose studio.py directly to the internet.

## Local edition with FFmpeg

Use Python 3.9+ and a current desktop browser. Download the repository ZIP and extract it, or clone it. Open a terminal in the extracted project folder. Install dependencies on the target machine. Do not copy vendor between operating systems or CPU architectures.

**Windows** (PowerShell)

```powershell
py -3 -m pip install --target vendor -r requirements.txt
.\start.bat
```

**Linux and macOS (Intel or Apple Silicon)**

```sh
python3 -m pip install --target vendor -r requirements.txt
sh start.sh
```

Open http://127.0.0.1:8742. If no matching binary wheel is available, install FFmpeg with H.264, AAC, VP9 and Opus support on PATH instead or point IMAGEIO_FFMPEG_EXE at the executable. The server listens on loopback only.

Apple Silicon and Chromium browser tests were run locally. Windows, Intel Macs, Linux and physical mobile devices have not been verified.

## Mac quick start

Use a Mac with Python 3, a recent Safari or Chrome browser, and Git. If Python or Git is missing, run `xcode-select --install` in Terminal first.

Clone the repository and install FFmpeg into the project folder once.

```sh
git clone https://github.com/Aarshiii07/kosmos-studios.git
cd kosmos-studios
python3 -m pip install --target vendor -r requirements.txt
zsh "Start Studio.command"
```

If you downloaded a ZIP, extract it and open Terminal in the extracted folder. Run only the last two commands. After setup, the studio works offline.

For later sessions, double-click **Start Studio.command** in Finder. Keep Terminal open while working. Visit http://127.0.0.1:8742 if the browser does not open automatically. Press Control-C in the server Terminal when finished. Avoid closing the tab during export.

## Make a clip

1. Play the built-in Orbit demo or drag a local video onto the window. Use trusted single video files. Browser codec support varies for MOV, MP4 and WebM. H.264 MP4 is a good starting point.
2. Choose a preset. Scroll both sidebars for additional controls. Characters run from darkest to brightest. Original colours enables Saturation. Double-click slider labels to reset. Use + to store a named look in this browser.
3. Space plays or pauses. Left and right arrows step by estimated frame duration. F toggles fullscreen, M toggles sound. Cmd-Z undoes and Cmd-Shift-Z redoes settings changes. Click the preview first to leave input fields.
4. Save downloads project settings and position as JSON. Open that file and reselect your original footage. Keep your media separately. Save preset downloads just the look.
5. Export renders the selected range (default full clip). Enter Start and End in seconds or pause on a frame and use Start at playhead or End at playhead. Close the dialog to scrub, then reopen it to set the other point. Full clip resets the range. The selected clip renders at normal speed regardless of comparison, zoom, playback speed or mute. Choose Preserve audio for MP4 or WebM. Clips and numbered PNG folders go in Exports. Current frame PNG goes to browser downloads and renders independently without previous trails.

## Practical limits

- The browser previews at reduced resolution. The worker renders full frames through native FFmpeg on localhost. No external service is used. Allow disk space for a temporary local copy of the input and output. Interrupted sessions can leave partial files. PNG sequences can be large.
- Resolution presets scale the short edge, keeping aspect ratio with even rounding. Use even custom dimensions matching the source shape to avoid stretching. Output is 8-bit SDR. Use PNG for transparency. GIF has limited colours.
- Original FPS uses reported nominal FPS, falling back to 30. Variable frame rate is resampled to constant timing. Browser seeking is approximate. Audio is re-encoded from the first audio track. Long clips and UHD can take time, especially with glow and high density.
- Rendering uses Canvas 2D and OffscreenCanvas. Hardware acceleration depends on the browser. No guaranteed live frame rate.
