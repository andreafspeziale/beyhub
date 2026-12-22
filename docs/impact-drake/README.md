# Impact Drake · model notes

The rebuilt model is a visual reconstruction of **UX-11 Impact Drake 9-60LR**, not a scan or a manufacturing model. Only Impact Drake uses it; the other catalogue entries and all comparison statistics are unchanged.

![Previous study and rebuilt model](before-after.webp)

Each renderer’s initial view, captured at the same review size against the same backdrop.

## Try it

In **Compare**, select **Impact Drake 9-60LR**. Drag, use touch or focus the canvas and use the arrow keys. The model rotates slowly on load unless the system requests reduced motion. The floating **Play/Pause** control stops or starts rotation; **Reset** stops it and restores the camera. A small **3D** tag identifies the interactive preview; there is no expanded view or visible instruction text. No external image/lighting requests. A failed download or unavailable/lost WebGL context falls back to the catalogue photo.

The viewer stops drawing at rest, while offscreen or in a hidden tab. The drawing buffer is capped at 1.6 million pixels. The metre-scale GLB is about 1.13 MiB, with separate `Blade`, `Ratchet` and `Bit` nodes. Three.js is loaded on demand. The cast-zinc normal tile and the 512px chip print are embedded in the asset.

## Temporary control alternatives

Open `/preview-controls` to switch between **A–E** on the same live card: standard buttons below the scene, icon-only corner controls, a compact segmented control, an integrated footer, or header controls. Theme, model, camera and canvas dimensions stay consistent. `?variant=a` through `?variant=e` can be linked directly. Compare keeps its current controls until a choice is made.

To consolidate, move only the chosen CSS from `src/pages/preview-controls/preview-controls.css` into `BeybladePreview.css`, then remove the `src/pages/preview-controls/` folder, its import/route in `App.tsx`, and `tests/browser/previewControls.pw.ts`. No duplicate renderer or model is involved.

## References and limits

- [Takara Tomy UX-11](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/ux11.html): primary product reference for the four swept contacts, three ribbed grips and chip colour layout.
- [Okuyama's disassembly photos](https://okuyama3093.com/beyblade-impactdrake-review/): blade underside, screw locations, 9-60 insert and Low Rush shaft.
- [Kyoganken's measurements](https://kyoganken.sakura.ne.jp/beyx/weight1.htm): approximately **51 mm** blade footprint; **28.7 mm** Low Rush overall length, **11.3 mm** exposed below the ratchet, **10 teeth**.

The casting is lofted along independent ridges, not extruded from one flat silhouette. There are real through-windows, bevelled contact faces and separate rubber inserts. Contact shading is baked into vertex colours; the viewer uses a small prefiltered softbox environment rather than realtime SSAO. This is deliberately a small web asset, not an exact CAD topology: hidden overlaps, assembly heights, moulding details and plastic optics remain approximations. It is not suitable for printing a functional Beyblade.

The chip is a hand-redrawn interpretation of the reference, **not** the official print or a photo pasted on the model. Its SVG source is in `scripts/impact-drake/chip.svg` and the raster used by the build is `chip.png`. Rasterise at 512×512 after editing it. The cast-grain tile is synthetic. Reference photos are not redistributed in the GLB. Beyblade names and the depicted product/emblem remain the property of their respective owners; the repository's code licence does not confer rights to the original product branding.

## Rebuild and verify

```sh
bun install --frozen-lockfile
bun run model:build
bun run check
bun test
bun run build
bun run browser:install
bun run test:browser
```

Model construction lives in `scripts/build-impact-drake.mjs`, with local loft/fillet helpers and the offline shading bake in `scripts/impact-drake/`. `three-mesh-bvh` is build-only, not part of the browser bundle. The committed PNGs are build inputs, so GLB regeneration needs no browser, image tooling or network. Regeneration was checked for byte-identical output.

The geometry tests check scale, spindle centring, exposed bit length, real windows, gear contacts, finite normals/indices, a triangle/file-size budget and embedded PNG headers. Chromium tests additionally decode both images, check nonblank colour output, drag/keyboard/touch, autoplay/pause/reset, reduced motion, themes, repeated mounts, offscreen rendering and photo fallback. The suite starts its own Vite server on **127.0.0.1:4178** and refuses an occupied port; it does not attach to a running development session. Failure screenshots and traces are written to `test-results/` (gitignored).

Browser checks use software WebGL for reproducibility. They do **not** measure frame rate on a physical phone or certify Safari/Firefox. The existing Vite warning about the large lazy Three.js chunk is still present.
