# 🍩 WhiskyBoss Donut — GPU Burn-In Benchmark 甜甜圈燒機

Site #1010. A FurMark-style GPU benchmark and burn-in stress test that runs
entirely in your browser (raw WebGL2, no downloads, no installs).

**Live:** https://whiskyboss.github.io/whiskyboss-donut/

## Scenes
- 🍩 **Furry Donut** 毛毛甜甜圈 — raymarched fur torus, the classic burn
- 🌀 **Mandelbulb** — raymarched 3D fractal
- ✨ **Particle Storm** — millions of GPU points (vertex load)
- 🧊 **Geometry Flood** — up to 220k instanced cubes
- 🔮 **Mirror Spheres** — multi-bounce reflective raymarching
- 🧮 **Compute Furnace** — deep-zoom Mandelbrot fragment loops

## Benchmark mode
Fixed render resolution presets (720p / 1080p / 1440p / 4K), 10/30/60 s,
dynamic scaling OFF so scores are comparable.
**Score = avg FPS × 100 × preset weight × (0.75 + 0.25 × consistency)**,
where consistency = 1% low ÷ avg FPS. A smooth 60 FPS at 1080p ≈ 6,000 pts.
Grades from 🥔 Potato to 👑 God-Tier. History + best score in localStorage,
one-click copyable result card.

## Burn-in mode 燒機
Endless maximum load with intensity (1–10) and render-scale (50–200%
supersampling) sliders, FPS cap, auto-stop timer, live FPS / 1% low /
0.1% low (worst-1% average, industry definition) / frametime graph,
real GPU name via `WEBGL_debug_renderer_info` when the browser allows it.

## ⚠ Safety
Burn-in drives your GPU at maximum load: heat, power draw, fan noise.
Laptops: plug in AC. Unstable overclocks may crash the driver/browser.
**Browsers cannot read GPU temperature or clocks** — this page shows no
fake sensors; watch real temps in GPU-Z / HWiNFO / Task Manager.
Esc or STOP ends it instantly; hiding the tab pauses the load.

## Tech
Raw WebGL2 fragment/vertex shaders (chosen over Three.js/WebGPU for full
load control and max compatibility — WebGPU is still uneven across
browsers). Ultrawide FOV clamp, phone support, keyboard shortcuts
(1–6 scene, B benchmark, F fullscreen, H hide UI, Esc stop).

Tests: `node tests/test-donut.js` (score math, percentile/1%-low stats,
presets, history, FOV regression, shader/UI sanity).

## Copyright
Copyright © 2026 WhiskyBoss. All Rights Reserved.
No copying, modification, or redistribution without permission.
Licensing inquiries via GitHub issue on this repository.
Fingerprint: `WHISKYBOSS-DONUT-1010-A2509C501AFDD6D5`

## Changelog

- Slider numbers now update live while dragging (inline + input/change sync).
