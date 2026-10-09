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
import '@ambt-app/ui-kit/styles.css'; // токены + стили компонентов
import '@ambt-app/ui-kit/fonts.css'; // шрифты — в хосте и в standalone-входе ремоута
```

```vue
<script setup lang="ts">
import { Button } from '@ambt-app/ui-kit/vue';
</script>

<template>
  <Button variant="primary">Сохранить</Button>
</template>
```

**Переход на `fonts.css` (breaking).** Раньше `styles.css` сам тянул шрифты `@import`-ом с
Google Fonts. С релиза, в котором появился экспорт `./fonts.css`, в `styles.css` шрифтов нет:
`@font-face` и WOFF2 едут отдельно. Потребителю, который подключал только `styles.css`, нужно
добавить `import '@ambt-app/ui-kit/fonts.css'` — один раз на документ: в хосте и в
standalone-входе ремоута, но не в его экспонируемом модуле. Без этого сборка не упадёт, а
текст молча уйдёт в системный шрифт.

Корневого импорта `@ambt-app/ui-kit` нет с 1.0.0: пакет мультифреймворковый,
вход выбирается только подпутём — `/react` либо `/vue`.

`react` / `react-dom` / `react-router` и `vue` / `vue-router` — опциональные
peer-зависимости (`peerDependenciesMeta.optional`): в бандл пакета они не
попадают, приложение отдаёт свои копии, и Vue-приложение не обязано ставить
React (и наоборот).

## Что нового в 1.16.0

Минор эпика comments (ADR-064). Всё новое добавлено пропами, старые остались,
переименований и удалений нет. Видимо меняются только листы выбора и меню на
узком экране — у них появились положения (первый пункт).

- **Листы `Select`, `Popover` и `Menu`: свёрнут ↔ раскрыт, ручка и смахивание**
  (React и Vue; K-09, K-17). Модель — лист модалки: свёрнутый лист высотой по
  содержимому, но не выше 50% слоя, раскрытый — во весь потолок 92%.
  - Ручка стала кнопкой с `aria-expanded`. Нажатие переключает положение
    (решение владельца 09.10: в браузере тянуть ручку мешает его собственная
    обработка касаний).
  - Протяжка за ручку или заголовок: вверх раскрывает, вниз из раскрытого
    сворачивает, из свёрнутого закрывает — с той же причиной, что щелчок мимо
    (`outside`). Порог задают смещение и скорость. При `prefers-reduced-motion`
    перехода нет.
  - Экранная клавиатура раскрывает свёрнутый лист.
  - Подписи ручки — новые пропы `expandLabel` / `collapseLabel`, умолчания
    `Expand` / `Collapse`; передавайте их из i18n.
  - **Видимо:** длинный список открывается на половину экрана, а не на 92%.
- **Лист `Menu` рисуется классами `ActionSheet`, а не самим компонентом.** Ручке-кнопке
  внутри `role="menu"` не место, поэтому ручка и заголовок стоят над списком, а
  прокручивается только список (`.ambt-menu-sheet__list`). **Перенос:** класс
  потребителя и атрибуты (`className`, `...rest`, во Vue — `class` и `v-bind`) в
  листе меню ложатся на узел с `role="menu"`, как у панели, — то есть на список,
  а не на весь лист. Кто красил лист меню своим классом (фон, поля), — перенесите
  это правило. Имя списка — заголовок, пока он есть, иначе `label`.
- **`MentionSuggest`** (только React; K-14, NF-07.5, 07.15…07.17) — подсказка
  упоминаний у каретки.
  - Строка: плашка `Avatar` 26, имя, почта.
  - От 768 панель стоит под «@» над полем, уже — над полем во всю его ширину,
    строки 44. До пяти строк, дальше прокрутка.
  - Фокус остаётся в поле (APG): подсказка ставит полю `aria-controls`,
    `aria-activedescendant` и `aria-autocomplete` и забирает у него стрелки,
    Enter, Tab и Esc.
  - Строки состояния — `emptyText`, `errorText`, `loadingText`.
  - Разбор «@» и формат упоминания — у потребителя.
- **`Comment`, `CommentMention`, `CommentLink`** (только React; K-16, NF-07) —
  комментарий ленты и правка на месте.
  - Шапка: плашка 28, имя или «Бывший участник», время, точное время в подсказке
    и в доступном имени, «· изменён».
  - «Изменить» и «Удалить» — ссылки кита; каждое показывается, только если
    передан его обработчик.
  - Подсветка живого комментария.
  - Тело — `children`, разметка из строки не вставляется. `CommentLink` делает
    ссылкой только `http(s)`, в новой вкладке с `noopener noreferrer`.
  - Правка — `Textarea` кита: Esc отменяет, после правки фокус возвращается на
    «Изменить». «Сохранить» погашена при пустом тексте и при `editError`.
    Поле правки отдаётся потребителю (`editFieldRef`) — якорь `MentionSuggest`.
- **`Drawer dock`** (только React; NF-07.1…07.4) — полоса над подвалом, вне
  прокрутки тела: поле комментария шторки задачи. Пока полоса есть, шторка
  держится над экранной клавиатурой.
- **`Textarea`** (React):
  - `autoGrow` — поле растёт по тексту: нижний предел даёт `rows`, верхний —
    `maxRows` строк (без него — 320), дальше прокрутка;
  - `ref` — проп React 19, ссылка на сам `<textarea>`.
- **`Avatar size={26}`** (React и Vue) — строка подсказки упоминаний (K-14) и
  стопка наблюдателей (K-13).

## Что нового в 1.15.1

Патч находок осмотра эпика hierarchy. API не меняется.

- **Нажатая кнопка в применённой `ButtonGroup` больше не красит себя.** Плашку
  `--s2` несёт группа; кнопка с `active` внутри группы с `active` клала вторую
  полупрозрачную подложку — на тёмных стилистиках сегмент выходил темнее, а
  «✕» стоял отдельным блоком (чип «Заблокированные» доски трекера).
- **React `Button` отдаёт `aria-pressed` потребителя**, когда `active` не
  задан: раньше атрибут затирался. Так нажатость передаётся без подложки
  `active`. Vue-адаптер вёл себя так и раньше.

## Что нового в 1.15.0

Минор находок приёмки C-21 эпика hierarchy (ADR-063). Обратно совместим: без
новых пропов всё рисуется как в 1.14, кроме починки высоты панели пикера.
Смахивание листов и роли комментариев переехали в 1.16.

- **`searchable` у встроенного `Select`** (React и Vue) — короткий список без
  строки поиска («Тип» задачи, кадр NF-02). По умолчанию `true`. С `false` фокус
  держит сам `listbox`: имя из `aria-label` или `label`,
  `aria-activedescendant`, стрелки, Enter, пробел и Esc — как у строки поиска.
  На открытии активен выбранный пункт, иначе первый доступный. В `Popover`
  фокус после замера уводит панель, как и со строкой поиска: наводку даёт
  `initialFocus` контейнера, узел `[role="listbox"]`. У отдельного поля поиск
  по-прежнему задаёт `variant`.
- **`size="compact"` у `Button`** (React и Vue) — `normal` для тесного ряда:
  кегль 13 и иконка 16 те же, поля 8 / 12 и зазор 6 (кадр TW-03.10, мобильная
  шапка доски). Высота 36; кнопка-иконка — квадрат 36, как у `normal`.
- **Починка: панель пикера вмещает отбивку группы.** Панель отдельного поля с
  `optionStyle="picker"` теряла высоту отбивки `separatorBefore` (9 на каждую),
  и у списка из двух–пяти пунктов появлялась полоса прокрутки. Предел пяти
  пунктов теперь меряется до низа пятого пункта, вместе с отбивками внутри.

## Что нового в 1.14.0

Минор серии ADR-062…065, эпик hierarchy (ADR-063). Обратно совместим: без новых
пропов всё рисуется как в 1.13. Иконки `^0.5.0` вошли ещё в 1.13, смахивание
листов — в 1.16.

- **`closeLabel` у `Select` и `Popover`** (React и Vue) — подписанный выход из
  листа снизу (K-09, ADR-061 решение 7). Видимой «Закрыть» у листа нет; кнопка
  скрыта визуально, стоит после заголовка, в обходе Tab и в дереве доступности
  и видна на фокусе с клавиатуры. Умолчание — английское `Close`: **передайте
  подпись из своего i18n** у каждого `Select` и `Popover`, иначе скринридер
  прочтёт «Close». У `Popover` нажатие — просьба `outside`. Встроенный `Select`
  выход берёт у поповера, в панели кнопки нет.
- **Строки пикера у `Select`** — `optionStyle="picker"` (K-17, ADR-063 р. 5), у
  отдельного и встроенного списка. Точка выбранного слева вместо метки справа,
  иконка 16 (React `renderOptionIcon`, Vue `#option-icon="{ option }"`), ключ
  задачи `option.keyLabel`, отбивка группы `option.separatorBefore`, строка
  состояния `footer` (`role="status"`), пояснение-последствие
  `option.hintTone: 'warn'`. От 768 пояснение — второй строкой, погашенный пункт
  на месте с причиной. В листе строки 44 в одну строку, пояснение читается
  только скринридером — описанием пункта, невыбираемые пункты не выводятся.
  Локальный поиск находит строку и по ключу.
- **Слот точки выбранного** — `selected` у `PopupItem` и `ActionSheetItem`
  (React и Vue): `false` — пустая колонка, `true` — точка `--accent` и подпись
  600, без пропа — как раньше. Роль пункта остаётся `menuitem`; у `MenuItem`
  оси нет — отметка выбора меню (`menuitemradio`) приходит позже.
- **`Progress`** — полоса прогресса из трёх отрезков (K-12), только React:
  `done` / `inProgress` / `todo` по счёту задач, `role="img"`, имя —
  обязательный `aria-label`. Ноль задач — полосы нет.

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
    fonts.scss          body font-family (сами шрифты — в fonts/)
    tokens.css          :root и стилистики — палитра, форма, типографика, тени
    scrollbars.scss     глобальный скроллбар (макет Scrollbar/Vertical)
    index.ts            токены + каркас + скроллбар + стили всех компонентов
  fonts/                экспорт `@ambt-app/ui-kit/fonts.css` → dist/fonts/
    fonts.css           14 @font-face пяти семейств
    *.woff2, licenses/  файлы шрифтов и тексты OFL 1.1
```

Шрифты кит поставляет сам, без Google Fonts: комплект обязан работать без
интернета. `@font-face` лежат в отдельном `fonts.css`, а не в `styles.css`.
`styles.css` везут и хост, и ремоуты, и объявления в нём дали бы каждому ремоуту
свой адрес тех же файлов. Поэтому `fonts.css` импортирует **хост**, рядом со
`styles.css`, а ремоуты — только в standalone-входе, который под хостом не
исполняется. Storybook (React и Vue) импортирует
`src/styles` и `src/fonts/fonts.css`. Состав, происхождение, лицензии и порядок
замены описаны в [`src/fonts/README.md`](src/fonts/README.md).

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

Алиас host'а указывает на `dist/react/index.js`, `dist/styles.css` и
`dist/fonts/fonts.css`, то есть на те же файлы, что видит потребитель из registry.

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
