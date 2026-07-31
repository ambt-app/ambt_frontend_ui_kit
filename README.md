# @ambt/ui-kit

Пакет общего UI для приложений AMBT: React-компоненты и дизайн-токены.
Собирается [Rslib](https://rslib.rs), витрина — Storybook на Rsbuild.

## Установка

Пакет публикуется в GitHub Packages, поэтому потребителю нужен `.npmrc` со
скоупом `@ambt` и токен с правом `read:packages` в `NODE_AUTH_TOKEN`.

```bash
pnpm add @ambt/ui-kit
```

```tsx
import { Button } from '@ambt/ui-kit';
import '@ambt/ui-kit/styles.css'; // токены + стили компонентов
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
