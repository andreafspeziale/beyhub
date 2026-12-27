# BeyHub

Compare Beyblade X combinations or find the best mix of parts from the Beyblades you select. A static React 19 + TypeScript app built with Vite, Tailwind CSS and shadcn/ui. No database or model generation is required to run it.

## Run locally

```sh
git clone https://github.com/andreafspeziale/beyhub.git
cd beyhub
bun install --frozen-lockfile
bun run dev
```

Open the URL printed by Vite (normally http://localhost:5173). **Cmd/Ctrl + K** opens search when a slot is available. **Cmd/Ctrl + D** switches themes, even if browser storage is unavailable.

- **Compare**: pick two Beyblades and expand **Details** to compare their parts. The models tilt in opposite directions. **Win Rate** is a stat-based estimate, not a battle simulation.
- **Compose**: select at least two Beyblades and choose a strategy. **Best Composition** ranks Blade, Ratchet and Bit separately and assembles the winning parts in 3D. **Ties keep the first selected source**. Dash and Burst can affect which Bit wins, but their bonuses are not added to the Attack, Defense and Stamina totals shown under **Combined Stats**.

On both pages, models start rotating automatically unless reduced motion is enabled. Drag with a mouse or finger, or focus a model and use the arrow keys. **Play/Pause** controls each model independently. **Reset** stops rotation and restores the initial view.

[Vercel Web Analytics](https://vercel.com/docs/analytics) records page views only on Vercel production deployments. The redirect from `/` to `/compare` counts as one view. Local builds and preview deployments don't load the tracking script.

## Where to make a change

| Change | Start here |
| --- | --- |
| Add a Beyblade | [Static catalogue](public/data/beyblades.json) and optional 3D model. See below. |
| Add a page | Define its path, label and metadata in [pages.ts](src/constants/pages.ts), register the component in [App.tsx](src/App.tsx) and update [sitemap.xml](public/sitemap.xml). Catalogue pages share a loader. |
| Change link previews | Vite builds a static HTML entry for each page from [index.html](index.html). Both pages share [social.png](public/social.png) (1200 × 630). The root URL points to Compare. |
| Change scores | [Comparison](src/utils/calculations.ts) and [composition](src/utils/composition.ts) are pure functions. Keep labels and icons out of them. |
| Change cards or search | `src/components/common/` owns shared controls, card headers and stats. Page-specific interactions live in `comparison/` and `compose/`. Selections reset on page change. |
| Change the viewer or build a model | Both pages use the [shared viewer](src/components/preview/) and load Three.js on demand. See [model notes, references and limitations](docs/models.md). |

## Add a Beyblade

1. Add a row to [public/data/beyblades.json](public/data/beyblades.json). Copy an existing entry, give it a unique, stable ID (letters, digits, underscores and hyphens), and provide the source for the stats in the PR. Keep the file order intentional: search starts with the first three available entries.
2. For a 3D preview, follow [the recipe instructions](docs/models.md#rebuild-and-verify). Omit `model` to add a stats-only entry. If a model or WebGL is unavailable, the card keeps its size and shows “3D preview unavailable”. Comparison, part selection and stats still work.
3. Run `bun test` before committing. The browser and the offline tools share [the Zod schema](src/schemas/beyblade.schema.ts); only offline checks touch the filesystem.

## Verification

| Command | Scope |
| --- | --- |
| `bun run build:check` | Type-check the application, tooling and browser tests using the referenced TypeScript projects. |
| `bun run build` | Type-check, then build `dist/`. Use `bun run preview` to serve it. |
| `bun run lint` | Biome on TypeScript in the app, scripts, browser tests and configs. |
| `bun run check` / `bun run format` | Apply Biome fixes or formatting. The pre-commit hook runs `check`. |
| `bun test` | Unit, catalogue and GLB checks using Bun. The same tests run under `bun x vitest run`; coverage: `bun run test:coverage`. |
| `bun run browser:install` | Install Playwright Chromium once. |
| `bun run test:browser catalogue.pw.ts` | Short navigation, search, fallback, keyboard and touch checks without rendering 3D. |
| `bun run test:browser` | Full Chromium suite, including WebGL. |
| `bun run test:properties [duration]` | Explore the catalogue with Bombadil (default: `1m`; e.g. `30s`). |
| `bun run model:build [id ...]` | Regenerate selected GLBs or all models if no IDs are passed. |

### Pull requests and discovery

[**Test**](.github/workflows/test.yml) runs on pushes to `develop` and `main` and on PRs targeting either branch. The single `test` check fails on build, lint, Bun or Playwright failures. The smoke suite always runs. Changes affecting either page, shared UI, models, data, dependencies or browser infrastructure also run WebGL. If the base commit is missing, the full suite runs. Model regeneration stays local.

After the deterministic checks pass, the same job runs **Bombadil** for up to 30 seconds. Failures emit a warning without failing the check or blocking a release. If a trace was produced, download `bombadil-trace` from the failed step's workflow run within seven days.

Locally, run `bun run browser:install` once, then `bun run test:properties`. [Bombadil](https://github.com/antithesishq/bombadil) uses a fresh production build at `127.0.0.1:4179` with the real catalogue served without models. The [specification](tests/properties/catalogue.ts) checks the rendered UI, including duplicate selections, composition sources, probabilities and navigation. Playwright handles WebGL separately.

Inspect the latest local trace with `bun x bombadil trace bombadil-results/catalogue.bin` (replace the path for a downloaded trace). The next run overwrites it. A green run only covers the actions sampled. Reproduce a finding and add a deterministic regression test before fixing it.

### Branches and releases

Use [conventional commits](AGENTS.md#commit-convention) and open feature PRs against `develop`. Both `develop` and `main` require a PR and a passing GitHub Actions `test` check. To ship, merge a separate `develop` → `main` PR with a merge commit so the conventional commits stay in the release history.

After the push to `main` passes CI, [Release](.github/workflows/release.yml) tags that exact commit and publishes [release notes](https://github.com/andreafspeziale/beyhub/releases). Git tags are the version source for this private package. No branch is rewritten. If publication fails after the tag is pushed, publish from the existing tag rather than creating another version.

## Stay in touch

- Author: [Andrea Francesco Speziale](https://x.com/andreafspeziale)
- Community: [Beyblade Wiki](https://beyblade.fandom.com/wiki/Beyblade_Wiki)

## License

BeyHub code is [MIT licensed](LICENSE). See [model notes](docs/models.md) for artwork and product attribution.
