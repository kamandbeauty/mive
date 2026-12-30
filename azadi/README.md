# Azadi Snow — Tehran winter cinematic

A procedural Three.js cinematic featuring a scooter ride downhill toward Azadi Tower in a fictional snowy Tehran street. All scene geometry, materials and animation are generated in code. The latest approved-for-review source is the self-contained HTML; the 16-second final video has not yet been rendered.

![Frame 255](renders/Azadi-Reference-4K.png)

## Preview

- Open `Azadi-Reference.html` in a WebGL-capable browser. No internet connection or build is required.
- Tap the canvas to reveal the frame controls. Select the beginning, pigeon takeoff, middle, ending, or the close-up vehicle cameras.
- The composition is portrait 9:16 for Instagram Reels, with 30 fps timing (frames 0–479).
- For a custom resolution, add `?w=2160` to the URL and call `renderFrame(255)` in the browser developer console. The rendered canvas is 2160 × 3840. Frame selection may take time depending on the GPU.

## Source and assets

| Path | Contents |
| --- | --- |
| Azadi-Reference.html | Exact latest portable scene, embedded Three.js modules |
| source/ | Editable scene, vendored Three.js r170, procedural toolkit and bundler |
| renders/ | Original 4K frame 255, four-shot contact sheet, vehicle close-up sheet |
| references/ | User-provided Pride and Click reference photos; not loaded by the scene |
| Real.txt | Original graphics upgrade guide |

To edit the modular source, serve the repository via a local HTTP server (e.g. `python3 -m http.server 8000`) and open `/source/index.html`. To regenerate the portable HTML, from the repository root run `node source/kit/one.mjs source/index.html Azadi-Reference.html`.

## Visual direction

Warm sunset rim lighting, long shadows, heavy snow and tire ruts, indigenous Tehran-inspired trees including plane trees, willow and pine, attached houses, white mosque with green dome, snowy Alborz ridges. White Pride 131, older Iranian vehicles and a navy/orange Click scooter with the Javiiid.ir plate and dark green jacket. Deterministic pigeon takeoff and chase camera. The procedural visual style remains distinguishable from real-world footage; materials and building detail can be improved further.

Three.js is provided under its MIT license (included in the portable file and vendored source). The supplied reference photos are visual references only.
