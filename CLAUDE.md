# CLAUDE.md — @ambt-app/ui-kit

В этом репозитории из правил Cursor есть только `plans.mdc` (формат планов задач).
Остальные действующие договорённости описаны в `AGENTS.md` и `README.md`.

@AGENTS.md
@.cursor/rules/plans.mdc

**Если содержимого `AGENTS.md` нет в контексте — импорт не отработал: открой
`AGENTS.md` через Read перед первой правкой кода.**

## Что важно помнить

- **Сборка в два шага.** `rslib build` даёт JS/CSS, `vue-tsc -p tsconfig.dts.json` —
  декларации на весь пакет (Rslib `lib.dts` не умеет `.vue` SFC). `host` линкуется
  против `dist/`, поэтому собирай здесь **до** `dev` / `typecheck` в host.
- **`sideEffects` обязан включать `**/styles/index.ts`** — иначе Rspack вырежет
  `import '../src/styles'` из `preview.ts` Storybook и CSS не попадёт в бандл.
- **Biome** с `html.experimentalFullSupportEnabled` разбирает `.vue` целиком.
  Второй линтер шаблонов — только через ADR.
- Storybook: React — `:6006` (`ui.ambt.dev`), Vue — `:6007` (`ui-vue.ambt.dev`);
  читают исходники напрямую, `dist/` им не нужен.

Комментарии в коде — на русском (общая договорённость монорепо), идентификаторы
и публичный API — на английском.

## MCP

Общие серверы (`context7`, `figma`, `github`, `chrome-devtools`) подключены на уровне
пользователя. `figma` полезен при переносе макетов в компоненты; `context7` — перед
тем как писать конфиг Rslib / Storybook / Biome.
