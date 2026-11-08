import { TASK_KEY_PATTERN, WIKI_PAGE_NUMBER_PATTERN } from '../../RichText/schema';
import {
  ENTITY_DRAWER_COMPANION_PARAMS,
  ENTITY_DRAWER_EVENT,
  ENTITY_DRAWER_PARAMS,
  type EntityDrawerKind,
  type EntityDrawerTarget,
  type EntityLinkTarget,
} from '../model/events';

/** Порядок разбора адреса (ADR-074, решение 1, п. 2). */
export const ENTITY_DRAWER_KINDS: readonly EntityDrawerKind[] = ['task', 'wiki', 'user'];

/**
 * Форма `ref` по виду шторки (ADR-074, решение 1, п. 1). Содержимое шторки
 * подставляет `ref` в адрес API своего продукта, поэтому другие формы не
 * проходят ни из адреса, ни из события.
 */
export const ENTITY_DRAWER_REF_PATTERNS: Readonly<Record<EntityDrawerKind, RegExp>> = {
  task: TASK_KEY_PATTERN,
  wiki: WIKI_PAGE_NUMBER_PATTERN,
  user: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
};

const isKind = (value: unknown): value is EntityDrawerKind =>
  ENTITY_DRAWER_KINDS.some((kind) => kind === value);

/**
 * Цель шторки корректна: известный вид и `ref` его формы. Проверка общая для
 * хоста (payload события, query-параметр) и продуктов: адрес правит
 * пользователь, поэтому `?wiki=abc` — штатный мусор, а не исключение.
 */
export const isEntityDrawerTarget = (value: unknown): value is EntityDrawerTarget => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { kind, ref } = value as Record<string, unknown>;

  return isKind(kind) && typeof ref === 'string' && ENTITY_DRAWER_REF_PATTERNS[kind].test(ref);
};

const dispatch = (detail: EntityDrawerTarget | { kind: null }): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(ENTITY_DRAWER_EVENT, { detail }));
};

/**
 * Попросить хост открыть шторку сущности поверх текущего раздела (ADR-074,
 * решение 2): клик по упоминанию задачи, страницы или человека. Хост кладёт
 * цель в query-параметр — Back шторку закрывает, адрес можно скопировать.
 * Открытая шторка заменяется новой: шторка одна за раз.
 *
 * Звать из обработчика (клик), не из рендера. Ссылке упоминания — `href` из
 * `entityDrawerHref`, обычный клик — `preventDefault()` и этот вызов. Без
 * window (SSR, тест без DOM) — no-op. Некорректная цель не уходит.
 */
export const openEntityDrawer = (target: EntityDrawerTarget): void => {
  if (!isEntityDrawerTarget(target)) {
    return;
  }
  dispatch({ kind: target.kind, ref: target.ref });
};

/** Попросить хост закрыть открытую шторку сущности (ADR-074, решение 2). */
export const closeEntityDrawer = (): void => {
  dispatch({ kind: null });
};

/**
 * Query без параметров шторок и их спутников, с `target` — если он передан и
 * корректен. Прочие параметры продукта (`q`, `history`) сохраняются.
 *
 * Спутники той же шторки остаются: `?task=AMBT-1&comment=c1` с целью
 * `AMBT-1` сохраняет подсветку комментария из deep link, даже если хост
 * пересобирает query на каждое событие. Другая цель снимает их — подсветка
 * уехала бы в чужую ленту (ADR-064, решение 8).
 */
export const withEntityDrawerParam = (
  search: string | URLSearchParams,
  target: EntityDrawerTarget | null,
): URLSearchParams => {
  const params = new URLSearchParams(search);
  const valid = target !== null && isEntityDrawerTarget(target);
  const same = valid && params.get(ENTITY_DRAWER_PARAMS[target.kind]) === target.ref;
  for (const kind of ENTITY_DRAWER_KINDS) {
    params.delete(ENTITY_DRAWER_PARAMS[kind]);
    if (same && kind === target.kind) {
      continue;
    }
    for (const companion of ENTITY_DRAWER_COMPANION_PARAMS[kind]) {
      params.delete(companion);
    }
  }
  if (target && isEntityDrawerTarget(target)) {
    params.set(ENTITY_DRAWER_PARAMS[target.kind], target.ref);
  }

  return params;
};

/** Часть адреса, по которой строится ссылка: `window.location` или `useLocation()`. */
export interface EntityDrawerLocation {
  pathname: string;
  search: string;
}

/**
 * Адрес ссылки на шторку — текущий path и query, без чужих шторок, с этой:
 * `/tracker/boards/7?view=list&wiki=128`. Ссылка открывается и в новой
 * вкладке (deep link), её можно скопировать (ADR-074, решение 2). Без `loc` —
 * `window.location`; без window — только query (`?wiki=128`).
 */
export const entityDrawerHref = (
  target: EntityDrawerTarget,
  loc?: EntityDrawerLocation,
): string => {
  const source = loc ?? (typeof window === 'undefined' ? undefined : window.location);
  const query = withEntityDrawerParam(source?.search ?? '', target).toString();

  return `${source?.pathname ?? ''}${query ? `?${query}` : ''}`;
};

/**
 * Цель шторки из адреса (`location.search` или `URLSearchParams`): первый
 * корректный параметр в порядке `task`, `wiki`, `user`; нет такого — `null`.
 */
export const readEntityDrawerTarget = (
  search: string | URLSearchParams,
): EntityDrawerTarget | null => {
  const params = new URLSearchParams(search);
  for (const kind of ENTITY_DRAWER_KINDS) {
    const ref = params.get(ENTITY_DRAWER_PARAMS[kind]);
    if (ref !== null && ENTITY_DRAWER_REF_PATTERNS[kind].test(ref)) {
      return { kind, ref };
    }
  }

  return null;
};

/**
 * Параметры шторок в адресе: `task`, `wiki`, `user` и `organization` —
 * карточка организации хоста (ADR-074, решение 1). Любой другой параметр
 * (`comment`, `version`, `history`, `q`) называет вид, а не сущность.
 */
const ENTITY_LINK_DRAWER_PARAMS = new Set(['task', 'wiki', 'user', 'organization']);
const ENTITY_LINK_TASK_PATH = /^\/tracker\/t\/([^/]+)$/;
const ENTITY_LINK_PAGE_PATH = /^\/wiki\/p\/([^/]+)$/;

const originOf = (value: string): string | null => {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
};

/**
 * Сущность по ссылке своего стенда (ADR-074, решение 11, шаги разбора): ссылка
 * на задачу или страницу, вставленная или набранная в текст, становится
 * упоминанием. `null` — обычная ссылка.
 *
 * - **Свой стенд** — тот же origin, что `origin` (без него — `location.origin`):
 *   другой домен, порт или схема — ссылка. Адрес — только абсолютный http(s).
 * - **Отсечь:** фрагмент `#…`, любой параметр, кроме параметров шторок
 *   (`?comment=` — адрес комментария, `?version=`, `?q=`), лишний сегмент
 *   пути (`/wiki/p/21/history`).
 * - **Кандидаты и выбор:** корректный `?task=<KEY>`, затем `?wiki=<номер>`
 *   (на пути любого продукта — то, что открыто в шторке), затем точный путь
 *   `/tracker/t/<KEY>` или `/wiki/p/<номер>`. Пока в адресе есть `?user=`
 *   или `?organization=`, путь не кандидат: `/wiki/p/21?user=<id>` —
 *   карточка человека поверх страницы, а не страница.
 */
export const readEntityLinkTarget = (href: string, origin?: string): EntityLinkTarget | null => {
  const own =
    origin === undefined
      ? typeof window === 'undefined'
        ? null
        : window.location.origin
      : originOf(origin);
  if (!own || own === 'null' || typeof href !== 'string' || href.includes('#')) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (
    (url.protocol !== 'https:' && url.protocol !== 'http:') ||
    url.origin !== own ||
    url.username !== '' ||
    url.password !== ''
  ) {
    return null;
  }
  const params = url.searchParams;
  for (const name of params.keys()) {
    if (!ENTITY_LINK_DRAWER_PARAMS.has(name)) {
      return null;
    }
  }
  for (const kind of ['task', 'wiki'] as const) {
    const ref = params.get(ENTITY_DRAWER_PARAMS[kind]);
    if (ref !== null && ENTITY_DRAWER_REF_PATTERNS[kind].test(ref)) {
      return { kind, ref };
    }
  }
  if (params.has('user') || params.has('organization')) {
    return null;
  }
  const key = ENTITY_LINK_TASK_PATH.exec(url.pathname)?.[1];
  if (key !== undefined && ENTITY_DRAWER_REF_PATTERNS.task.test(key)) {
    return { kind: 'task', ref: key };
  }
  const number = ENTITY_LINK_PAGE_PATH.exec(url.pathname)?.[1];
  if (number !== undefined && ENTITY_DRAWER_REF_PATTERNS.wiki.test(number)) {
    return { kind: 'wiki', ref: number };
  }

  return null;
};
