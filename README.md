# @ambt-app/ui-kit

Пакет общего UI для приложений AMBT: React-компоненты и дизайн-токены.
Собирается [Rslib](https://rslib.rs), витрина — Storybook на Rsbuild.

## Установка

Пакет публикуется в GitHub Packages. В project `.npmrc` достаточно скоупа:

```ini
@ambt-app:registry=https://npm.pkg.github.com
```

Токен (`read:packages`) — **не** в project `.npmrc`: pnpm ≥11.5.3 не
раскрывает `${NODE_AUTH_TOKEN}` в credentials из репозиторного файла. Положите
auth в user-level конфиг:

```bash
pnpm config set "//npm.pkg.github.com/:_authToken" "$NODE_AUTH_TOKEN"
```

В CI можно доверить project `.npmrc` через `PNPM_CONFIG_NPMRC_AUTH_FILE=.npmrc`
([подробнее](https://pnpm.io/blog/2026/06/11/env-variables-in-repository-npmrc)).
Релизный workflow опирается на `actions/setup-node` + `NODE_AUTH_TOKEN` /
`GITHUB_TOKEN` и не менялся.

```bash
pnpm add @ambt-app/ui-kit
```

```tsx
import { Button } from '@ambt-app/ui-kit';
import '@ambt-app/ui-kit/styles.css'; // токены + стили компонентов
```

`react`, `react-dom` и `react-router` — peer-зависимости: в бандл пакета они не
попадают, приложение отдаёт свои копии.

## Команды

| Команда | Что делает |
| --- | --- |
| `pnpm build` | сборка библиотеки в `dist/` (ESM + `.d.ts` + `index.css`) |
| `pnpm dev` | то же в watch-режиме |
| `pnpm storybook` | Storybook на `:6006` |
| `pnpm build-storybook` | статическая сборка Storybook в `storybook-static/` |
| `pnpm lint` / `pnpm lint:fix` | Biome |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` / `pnpm test:coverage` | Vitest |

## Структура

```text
src/
  index.ts              публичный API пакета + импорт токенов
  styles/tokens.scss    :root с дизайн-токенами
  ui/Button/            слайс компонента (Button.tsx, model, стили, тесты, стори)
```

Классы CSS-модулей собираются с префиксом `ambt-`, чтобы не пересекаться с
классами приложения-потребителя.

## Релиз

Публикацию делает workflow `release.yml` по тегу `v*`: `pnpm build` и
`pnpm publish --no-git-checks` с `GITHUB_TOKEN`.
