# AGENTS.md

## Cursor Cloud specific instructions

Part of the AMBT frontend (`@ambt-app/ui-kit`; see `README.md`). Standard commands
(`dev`, `build`, `test`, `lint`, `typecheck`, `storybook`) are in `package.json`.
Only the non-obvious cloud caveats are below.

- Install with `pnpm install --ignore-scripts`. The `prepare` step runs
  `lefthook install`, which fails in this VM because Cursor's agent-hooks own
  `core.hooksPath`; git hooks are intentionally not installed.
- Setup writes `verifyDepsBeforeRun: false` to `~/.config/pnpm/config.yaml` so
  `pnpm run` scripts don't trigger pnpm 11's failing implicit pre-run install.
- `pnpm build` (rslib) emits `dist/` (ESM + `.d.ts` + `index.css`). The `host`
  app links against this `dist/`, so build here before running host `dev` /
  `typecheck`.
- `pnpm storybook` serves the component gallery at http://localhost:6006/;
  Storybook reads sources directly and does not need `dist/`.
