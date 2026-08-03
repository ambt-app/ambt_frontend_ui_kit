# AGENTS.md

## Cursor Cloud specific instructions

Part of the AMBT frontend (`@ambt-app/ui-kit`; see `README.md`). Standard commands
(`dev`, `build`, `test`, `lint`, `typecheck`, `storybook`, `storybook:vue`) are in
`package.json`. Only the non-obvious cloud caveats are below.

- Install with `pnpm install --ignore-scripts`. The `prepare` step runs
  `lefthook install`, which fails in this VM because Cursor's agent-hooks own
  `core.hooksPath`; git hooks are intentionally not installed.
- Setup writes `verifyDepsBeforeRun: false` to `~/.config/pnpm/config.yaml` so
  `pnpm run` scripts don't trigger pnpm 11's failing implicit pre-run install.
- `pnpm build` — два шага: `rslib build` (JS/CSS) + `vue-tsc -p tsconfig.dts.json`
  (декларации). Rslib `lib.dts` не умеет `.vue` SFC, поэтому декларации на весь
  пакет эмитит `vue-tsc`. Host линкуется против `dist/`, так что соберите здесь
  перед host `dev` / `typecheck`.
- `pnpm storybook` / `pnpm storybook:vue` читают исходники напрямую и `dist/`
  не требуют. React — `:6006` (`ui.ambt.dev`), Vue — `:6007` (`ui-vue.ambt.dev`).
- Biome: `html.experimentalFullSupportEnabled` — полный разбор `.vue` (script +
  template). Overrides для `**/*.vue`: `useHookAtTopLevel` / `useVueMultiWordComponentNames`
  / `useAnchorContent` (слоты в a11y дают ложные срабатывания). Не добавляйте
  второй линтер шаблонов без ADR.
- `sideEffects` обязан включать `**/styles/index.ts`: без этого Rspack вырезает
  `import '../src/styles'` из Storybook `preview.ts` и CSS не попадает в бандл
  (барель — обычный `.ts`, а `**/*.css` его не покрывает; `**/*.scss` тоже не
  помогает — Sass и так side-effectful через module rule).
