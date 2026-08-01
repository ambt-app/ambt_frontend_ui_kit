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

## Локальная разработка

Пакет живёт в `frontend/ambt_ui_kit` рядом с platform-репо (см.
`scripts/clone-services.sh`). Экспорты идут из `dist/` — без сборки host
ничего не увидит.

### Storybook

```bash
# в этом репо
pnpm install
pnpm storybook          # http://localhost:6006
```

Из корня platform-репо (нужны Traefik и запись `ui.ambt.dev` в `/etc/hosts`):

```bash
docker compose --profile ui up ui-kit-storybook
# → https://ui.ambt.dev
```

Storybook смотрит в исходники сам — пересборка `dist/` для него не нужна.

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
должна совпадать с тегом (`0.2.0` ↔ `v0.2.0`).

```bash
# 1. bump version (semver)
pnpm version 0.2.0 --no-git-tag-version   # или руками в package.json

# 2. закоммитить
git add package.json
git commit -m "chore: release 0.2.0"

# 3. тег = version с префиксом v
git tag v0.2.0

# 4. пуш коммита и тега — стартует release.yml
git push origin HEAD
git push origin v0.2.0
```

Статус: Actions → workflow **Release**. Потребители: `pnpm add @ambt-app/ui-kit@0.2.0`
(с auth к `npm.pkg.github.com`, см. «Установка»).
