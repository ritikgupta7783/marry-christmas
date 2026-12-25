# ASCII MOTION

Convert short videos into living typography in your browser.

Run locally: npm install && npm run dev
Build: npm run build

Features: local MP4/MOV/WebM upload (1 minute / 60 seconds, 250 MB); live frame-by-frame ASCII preview; original color, monochrome, green and amber modes; cinematic, terminal, minimal and matrix presets; density, font size, brightness and contrast controls; playback, seeking, speed, loop and original comparison; 9:16 Reels/Shorts export, optional beat-reactive ASCII animation during export, MP4 and WebM download exports through canvas capture and FFmpeg.wasm H.264/AAC transcoding.

Export requires a recent Chrome or Edge browser and an internet connection for the first FFmpeg WebAssembly download. The app does not upload source video to an application server. Export records the ASCII canvas in real time, so a 60-second source takes at least 60 seconds plus encoding. Audio is included when the source has an audio track and browser capture exposes it. Browser memory limits may require lower FPS or fewer columns.

GitHub Pages base path remains /marry-christmas/ until the repository is renamed; update vite.config.js after renaming if required.

GPU acceleration: WebGL2 performs video texture sampling and Sobel edge preprocessing when available. A Canvas 2D fallback is retained for browsers or devices without WebGL2. Character glyph composition remains on the CPU for broad font compatibility.
