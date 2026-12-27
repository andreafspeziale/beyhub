# Beyblade X · model notes

The catalogue models are visual reconstructions, not scans or manufacturing models.

## Try it

In **Compare**, select **Impact Drake 9-60LR**. Drag, use touch or focus the canvas and use the arrow keys. The model rotates slowly on load unless the system requests reduced motion. The two icons in the lower-right corner control the view: **Play/Pause** toggles rotation and **Reset** stops it and restores the camera.

In **Compose**, select Impact Drake, Sword Dran and Crest Leon, then choose **Stamina**. The result combines Sword Dran’s blade, Crest Leon’s 7-60 and Impact Drake’s LR. All views use the same initial angle and rotate on load unless reduced motion is enabled. Pause, drag or reset each one independently. Switching strategy keeps the result’s camera and play state. The cards and the result share GLB downloads while selected, not Three.js objects. Removing the last consumer releases the bytes and cancels any pending download.

Opening search loads the viewer code if any available entry has a model. A nonempty query with a single match starts fetching just its GLB. Changing the match or closing search cancels an unused download. With Data Saver enabled in a supporting browser, both requests wait for selection. The viewer can initialize while the GLB downloads.

Both pages keep the preview area in place if the model is absent, a download fails or WebGL is unavailable or lost. A text notice replaces the controls. The parts and stats remain usable.

The viewer stops drawing at rest, while offscreen or in a hidden tab. The drawing buffer is capped at 1.6 million pixels. Each metre-scale GLB is under 1.5 MB, with separate `Blade`, `Ratchet` and `Bit` nodes. The cast-zinc normal tile and the 512px chip print are embedded in the asset.

[Composition](../src/components/preview/assembleBeyblade.ts) uses the named part groups in millimetres under a common root scale. Keep the blade socket aligned and preserve the `Gear_chip` and `*_spindle` names. The bit moves by the difference between ratchet seats. If necessary, its spindle is shortened slightly to keep it below the chip. Shading comes from the original parts, not a new bake for each combination.

## Catalogue references and visual review

Each blade uses its own cross-sections and redrawn chip. Repeated features share geometry. The models share hardware only where appropriate, such as the Needle profile on Wyvern and Knight. The ratchet and bit are nested parts, not cylinders stacked at full height.

| Assembly | Reference and features checked | Clearance class · bit length / exposed (mm) |
| --- | --- | --- |
| Impact Drake 9-60LR | [UX-11](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/ux11.html) · four metal contacts, red inserts, three ribbed grips | 51 · 28.7 / 11.3 |
| Hover Wyvern 3-85N | [Hasbro G0842](https://beyblade.phstudy.org/p/en-US/Series/HB-G0842-01.html) · two swept foils, lime claws, turquoise [open lock](https://beycommunity.com/en/x/ratchets/3-85/) | ~49 · 29.4 / 12.3 |
| Sword Dran 3-60F | [BX-01](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/bx01.html) · three angular tips, blue chevrons, flat contact | 48.5 · 29.7 / 12.3 |
| Shinobi Shadow 1-80MN | [UX-05 01](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/ux05.html) · rounded waves, teal bosses, asymmetric lock and metal point | 48.5 · 29.7 / 12.4 |
| Arrow Wizard 4-80B | [BX-03](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/bx03.html) · bow rails, triangular openings, yellow inserts and ball tip | 48 · 29.8 / 12.4 |
| Helm Knight 3-80N | [BX-04](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/bx04.html) · stepped slots, emerald chevrons and needle tip | 48 · 29.4 / 12.3 |
| Crest Leon 7-60GN | [UX-06](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/ux06.html) · seven folded walls, gold tabs and extended gear | 49 · 29.4 / 12.0 |
| Claw Leon 5-60P | [BX-15](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/bx15.html) · five groups of claws, bolt heads and red point | 49 · 29.8 / 12.4 |

[Kyoganken](https://kyoganken.sakura.ne.jp/beyx/weight1.htm) measures blade clearance through circular openings, not exact diameters. For Wyvern, the [Japanese blade underside](https://okuyama3093.com/beyblade-wyvernhover-review/) and Needle measurements are proxies, **not** verified dimensions of the Hasbro release. The Japanese 2-80GN combination was not used for its base.

Review each model from above, in the default three-quarter view, side-on and underneath. Check the cutouts against both backgrounds, the separation of metal and inserts during rotation and the clearance of the tip. On Impact Drake this led to a rougher zinc finish, softer grip shoulders, a narrower rubber lip, less darkening in translucent parts and a realigned print. The collection pass used the same light and scale at ten rotation positions per model. It adjusted the shared framing to leave clearance during orbit, the lime finish on Wyvern and the smoked inserts on both Leons. Standard ratchet seats have a moulded ring and pads; the slotted 3-85 remains open. Resin thickness is specified in local millimetres (0.7 mm) before the glTF root scale is applied. Layered transmission, hidden mouldings and assembled heights remain visual estimates.

## Impact Drake study

- [Takara Tomy UX-11](https://beyblade.takaratomy.co.jp/beyblade-x/lineup/ux11.html): primary product reference for the four swept contacts, three ribbed grips and chip colour layout.
- [Okuyama's disassembly photos](https://okuyama3093.com/beyblade-impactdrake-review/): blade underside, screw locations, 9-60 insert and Low Rush shaft.
- [Kyoganken's measurements](https://kyoganken.sakura.ne.jp/beyx/weight1.htm): approximately **51 mm** blade footprint; **28.7 mm** Low Rush overall length, **11.3 mm** exposed below the ratchet, **10 teeth**.

The casting is lofted along independent ridges, not extruded from one flat silhouette. There are real through-windows, bevelled contact faces and separate rubber inserts. Contact shading is baked into vertex colours; the viewer uses a small prefiltered softbox environment rather than realtime SSAO. This is deliberately a small web asset, not an exact CAD topology: hidden overlaps, assembly heights, moulding details and plastic optics remain approximations. It is not suitable for printing a functional Beyblade.

The chips are hand-drawn interpretations, not official prints or photos pasted on the models. Each combination has a `chip.svg` source and a build-time `chip.png` in its recipe folder. Rasterise at 512×512 after editing an SVG. The cast-grain tile is synthetic. Reference photos are not redistributed in the GLB. Beyblade names and the depicted product/emblem remain the property of their respective owners; the repository's code licence does not confer rights to the original product branding.

## Rebuild and verify

1. Set `model` in the catalogue to `/assets/beyblades/models/<id>.glb`. Use the exact ID, including case. The display name does not choose the recipe.
2. Put `model.mjs`, `chip.svg` and its 512×512 `chip.png` in `scripts/models/<id>/`. See [Sword Dran](../scripts/models/sword_dran_3_60F/model.mjs). Each ID needs its own assembly, even when two entries share a blade. Keep shared geometry, materials and hardware in the parent folder.
3. Run `bun run model:build <id>` and commit the resulting GLB with its sources. `bun test` checks all declared models. If independent measurements are available, add them to [the model tests](../scripts/__tests__/beybladeModels.test.ts); never derive the expected measurements from the recipe.

Full verification:

```sh
bun install --frozen-lockfile
bun run model:build
bun run check
bun test
bun run build
bun run browser:install
bun run test:browser
```

`scripts/build-models.mjs` builds the entries that declare a `model` in `public/data/beyblades.json`, one at a time. Before writing, `scripts/catalogue.ts` validates the JSON and checks each model recipe and its raster input. `base.mjs` contains the shared lower assemblies; the Low Rush and 9-60 stay with Impact Drake. `three-mesh-bvh` is build-only, not part of the browser bundle. The committed PNGs are build inputs, so GLB regeneration needs no browser, image tooling or network. The checked-in GLBs were exported with Three.js r180. Exporter upgrades can change binary output, so compare rebuilds using the same dependency versions.

The geometry tests check scale, spindle centring, exposed bit length, real windows, gear contacts, finite normals/indices, a triangle/file-size budget and embedded PNG headers. Chromium tests exercise all eight models in pairs, including independent controls. Impact Drake also covers image decoding, nonblank colour output, drag/keyboard/touch, autoplay/pause/reset, reduced motion, themes, repeated mounts, offscreen rendering, slow loading and fallback on a failed download or lost context. Compose covers stable card positions, reuse of model downloads, mixing parts and recovery after switching strategy. The suite starts its own Vite server on **127.0.0.1:4178** and refuses an occupied port; it does not attach to a running development session. Failure screenshots and traces are written to `test-results/` (gitignored).

Browser checks use software WebGL for reproducibility. They do **not** measure frame rate on a physical phone or certify Safari/Firefox. The existing Vite warning about the large lazy Three.js chunk is still present.
