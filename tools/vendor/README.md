# Vendored build tools

Copied unchanged (except the one change noted in the table) from [JS-modules](https://github.com/lfcfoundry/JS-modules) main (MIT, Copyright (c) 2026 LFC Foundry), commit 6f5413a, 2026-10-17:

| Folder | Version |
|---|---|
| `tools/lzma-pack/` (the packer `tools/pack.py` calls) | 1.1.1 · API 1 |
| `tools/test-runner/` (the shared test runner `tools/speed_guard.js` uses) | 1.1.0 · API 1 (JS-modules commit 88409fc, 2026-10-22) |
| `tools/webkit-driver/` and `tests/webkit-shim.js` (how the runner drives WebKitGTK and GNOME Web) | 1.3.0 · API 1 (same commit), plus the 1.5.1 change: 2560 x 1600 test screen and a warning when a window comes out small |
| `modules/lzma-decode/` (the decoder the packer puts in the packed file, with the WebAssembly decoder, its C source and `wasm/build.sh`) | 1.1.0 · API 1 |

The two folders keep the layout JS-modules has (`tools/lzma-pack` and `modules/lzma-decode` side by side under one root) because the packer finds the decoder that way. Update by copying the same paths from JS-modules main again; do not edit them here.
