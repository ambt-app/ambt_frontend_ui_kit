# @ambt-app/ui-kit

Пакет общего UI для приложений AMBT: компоненты и дизайн-токены.
Собирается [Rslib](https://rslib.rs), витрины — Storybook на Rsbuild
(React на `ui.ambt.dev`, Vue на `ui-vue.ambt.dev`).

Пакет разложен на framework-agnostic ядро и адаптеры под конкретные фреймворки,
каждый со своей точкой входа. Сейчас два адаптера — `./react` и `./vue`; ядро
при добавлении новых не меняется.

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
import { Button } from '@ambt-app/ui-kit/react';
import '@ambt-app/ui-kit/styles.css'; // Inter + токены + стили компонентов
```

```vue
<script setup lang="ts">
import { Button } from '@ambt-app/ui-kit/vue';
</script>

<template>
  <Button variant="primary">Сохранить</Button>
</template>
```

Корневой импорт `@ambt-app/ui-kit` остался алиасом на `./react` ради
совместимости с 0.1.x; в новом коде используйте подпуть, алиас снимется в 1.0.0.

`react` / `react-dom` / `react-router` и `vue` / `vue-router` — опциональные
peer-зависимости (`peerDependenciesMeta.optional`): в бандл пакета они не
попадают, приложение отдаёт свои копии, и Vue-приложение не обязано ставить
React (и наоборот).

## Команды

| Команда | Что делает |
| --- | --- |
| `pnpm build` | `rslib build` + `vue-tsc` → `dist/` (ESM + `.d.ts` + `styles.css`) |
| `pnpm dev` | rslib в watch-режиме |
| `pnpm dev:dts` | `vue-tsc` в watch-режиме (декларации) |
| `pnpm storybook` | React Storybook на `:6006` |
| `pnpm storybook:vue` | Vue Storybook на `:6007` |
| `pnpm build-storybook` | статическая сборка React-витрины |
| `pnpm build-storybook:vue` | статическая сборка Vue-витрины |
| `pnpm lint` / `pnpm lint:fix` | Biome |
| `pnpm typecheck` | `vue-tsc --noEmit` |
| `pnpm test` / `pnpm test:coverage` | Vitest |

## Структура

```text
src/
  core/                 без импортов фреймворка: типы, имена классов, стили,
    Button/             расчёт вида кнопки (resolveButtonView)
  react/                вход `@ambt-app/ui-kit/react`: JSX поверх ядра
    Button/
  vue/                  вход `@ambt-app/ui-kit/vue`: SFC поверх ядра
    Button/
  styles/               вход `@ambt-app/ui-kit/styles.css`
    fonts.scss          Inter (Google Fonts) + body font-family
    tokens.scss         :root — палитра, семантика, типографика, elevation
    scrollbars.scss     глобальный скроллбар (Figma Scrollbar/Vertical)
    index.ts            шрифты + токены + скроллбар + стили всех компонентов
```

`styles.css` — единственное место, где подключается Inter (веса 400–700).
Потребителям не нужен свой Google Fonts `@import`; достаточно
`font-family: var(--font-sans)`. Storybook (React и Vue) импортирует
`src/styles`, поэтому шрифт и токены там применяются автоматически.

Сборка даёт артефакты: `dist/react/index.js`, `dist/vue/index.js`, их `.d.ts`
и общий `dist/styles.css`. Декларации эмитит `vue-tsc` (rslib `lib.dts` не
умеет `.vue` SFC), поэтому `pnpm build` — два шага. Скрипт не incremental:
если один шаг упадёт, `dist/` может остаться частично устаревшим — повторите
полный `pnpm build`.

Про стили есть одна неочевидность. Классы объявлены обычными глобальными
именами с префиксом `ambt-` (`ambt-button`, `ambt-button--primary`, …), а не
CSS-модулем, и продублированы литералами в `core/Button/classNames.ts`. Причина
в мультифреймворковости: импорт `*.module.scss` затягивает CSS в тот вход,
который его сделал, поэтому при двух адаптерах один и тот же CSS собирался бы
дважды. Литеральные имена развязывают JS и CSS — стили эмитит ровно вход
`styles`, а любой адаптер получает те же классы, ничего не импортируя. От
классов приложения-потребителя изолирует префикс.

## Локальная разработка

В monorepo platform пакет обычно лежит как `frontend/ambt_ui_kit` (см.
`scripts/clone-services.sh`); путь может отличаться. Экспорты идут из `dist/` —
без сборки host ничего не увидит.

### Storybook

```bash
# в этом репо
pnpm install
pnpm storybook          # http://localhost:6006 — React
pnpm storybook:vue      # http://localhost:6007 — Vue
```

Из корня platform-репо (нужны Traefik и запись `ui.ambt.dev` /
`ui-vue.ambt.dev` в `/etc/hosts`):

```bash
docker compose up ui-kit-storybook
# → https://ui.ambt.dev (React)
# → https://ui-vue.ambt.dev (Vue)
```

Оба Storybook смотрят в исходники сами — пересборка `dist/` для них не нужна.
Один контейнер поднимает оба дев-сервера.

### Проверка внутри host'а

Манифесты потребителей (`package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`)
содержат только опубликованные версии `@ambt-app/*`; `link:` в них отсекается
pre-commit'ом. Чтобы увидеть незарелизенную правку в самом host'е, есть
dev-alias уровня сборки — манифесты и lockfile он не трогает:

```bash
# терминал 1 — ui-kit
pnpm dev                                  # rslib build --watch → dist/

# терминал 2 — host
AMBT_LOCAL_PKGS=ui-kit pnpm dev           # или =1 / =all / =ui-kit,icons
```

Алиас host'а указывает на `dist/react/index.js` и `dist/styles.css`, то есть на
те же файлы, что видит потребитель из registry.

Две оговорки, обе следуют из того, что alias работает только на этапе
бандлинга:

- **`dist/` нужно предварительно собрать** — alias указывает на него, а не на
  исходники. Без `pnpm build` (или watch выше) host покажет прошлую редакцию.
- **Пакет всё равно должен стоять из registry**: `tsc --noEmit`, IDE и vitest
  ходят в `node_modules` и про alias не знают.

Ручной `link:` остаётся редким исключением — для случаев, которые alias не
закрывает. В рабочей копии он допустим, в коммит его не пустит pre-commit.

Полностью решение и его альтернативы — в ADR-002 platform-репо
(`docs/adr/002-ui-kit.md`, решение 4).

## Релиз

Пакет: `@ambt-app/ui-kit` → GitHub Packages (`ambt-app/ambt_frontend_ui_kit`).
Публикует Actions `release.yml` по пушу тега `v*`: `pnpm build` +
`pnpm publish --no-git-checks` (`GITHUB_TOKEN`). Version в `package.json`
должна совпадать с тегом (`0.3.0` ↔ `v0.3.0`).

```bash
# 1. bump version (semver)
pnpm version 0.3.0 --no-git-tag-version   # или руками в package.json

# 2. закоммитить
git add package.json
git commit -m "chore: release 0.3.0"

# 3. тег = version с префиксом v
git tag v0.3.0

# 4. пуш коммита и тега — стартует release.yml
git push origin HEAD
git push origin v0.3.0
```

Статус: Actions → workflow **Release**. Потребители: `pnpm add @ambt-app/ui-kit@0.3.0`
(с auth к `npm.pkg.github.com`, см. «Установка»).
