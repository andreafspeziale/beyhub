# Working on BeyHub

BeyHub is a static React and TypeScript app. Follow the [Quickstart](README.md#quickstart) to run it with Bun. No database or model rebuild is needed.

## Making changes

- Before editing, identify the requested outcome, what must stay unchanged and how to verify both. Ask before expanding scope or changing an established product decision.
- Solve one problem per PR. Choose the simplest change that covers the whole user flow. Reuse existing code before adding abstractions or dependencies.
- Follow nearby patterns. Keep helpers private until another module needs them. Remove code, assets and dependencies made obsolete by your change, not unrelated files.
- Keep Compare and Compose independent. Share controls and stats in [common](src/components/common/) and 3D behaviour in [preview](src/components/preview/). Don't hand-edit the shadcn primitives in `src/components/ui/`.
- Enforce rules in tests or configuration where possible. Link to the source of truth instead of duplicating it in prose.
- Update or remove stale guidance in place. Add documentation only if you can name the mistake a reader would otherwise make. Keep user and contributor instructions in `README.md`, non-obvious project decisions here, and implementation notes and test results in the PR.

## Product decisions

- Keep Compare symmetric and the recommended combo prominent in Compose. Preserve alignment as cards fill, previews load or a model fails. Stats and selection must work without WebGL.
- Keep [scoring](src/utils/) independent of the UI. Win Rate is an estimate, not a simulation. Compose ranks each part separately and keeps the first selected source on ties. Dash and Burst can affect Bit selection, not Combined Stats.
- Support touch and keyboard, and respect reduced motion. Check visual changes in both themes at narrow and wide widths, including empty and populated states. Check both pages when changing shared UI.

## Catalogue and models

- Start with the [catalogue](public/data/beyblades.json) and its [schema](src/schemas/beyblade.schema.ts). Verify stats against the source in the issue. Keep IDs stable and order intentional: search shows the first available entries. Omit `model` for stats-only entries.
- If the entry format changes, check the [issue form](.github/ISSUE_TEMPLATE/suggest-a-beyblade.yml) against the schema. Contributors supply the data, not the model.
- Base geometry on references, not guesses. Use independent measurements in [model tests](scripts/__tests__/beybladeModels.test.ts), never values taken from the generator. Preserve the part names and scale used by [Compose](src/components/preview/assembleBeyblade.ts).
- Rebuild only affected [models](scripts/models/) with `bun run model:build <id>`. Commit the GLB with its sources. When editing `chip.svg`, update the 512×512 `chip.png` used by the build.

## Verification

- Run `bun run check` before committing. It writes fixes, so review the diff. Use `bun test` for logic, catalogue and models, and `bun run build` for types and the production build.
- For UI or model changes, run `bun run test:browser` (first time: `bun run browser:install`) and try the affected flow. Inspect changed models from multiple angles alongside an unchanged one. A passing test can't tell you whether they look consistent.
- [CI](.github/workflows/test.yml) is the source of truth for required checks. Bombadil is advisory. Turn confirmed findings into deterministic regression tests rather than relying on a green rerun.
- Before handoff, review the full diff, including new files. Drop your additions that don't serve the agreed outcome. Report what you verified and what remains untested.

## Git and releases

- Check `git status` first. Preserve existing work and ask if it overlaps. Start `<type>/<description>` from up-to-date `develop` and target `develop` with the PR. Use [Conventional Commits](commitlint.config.js) for commits and PR titles.
- Use the contributor's active GitHub account. If access is unclear, ask rather than switching accounts. Opening a PR does not authorize a merge or release.
- Both `develop` and `main` are protected. Never commit directly or rewrite their history. Wait for the required `test` check before merging.
- Release PRs go from `develop` to `main` with a **merge commit**. Squashing hides the individual commits used to determine the version.
- [Release](.github/workflows/release.yml) depends on the `Test` workflow and tags the tested `main` commit. Don't bump `package.json` or push release commits. If publication fails after tagging, reuse the tag. Vercel deploys `main` independently.
