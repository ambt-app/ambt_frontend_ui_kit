import type { AppearanceMode, AppearanceModePreference } from '../model/types';

/**
 * Медиа-запрос системной темы.
 *
 * Публичный, потому что писателей у него двое: рантайм кита и инлайн-скрипт
 * хоста, который резолвит `system` до первой отрисовки и до бандла не
 * дотягивается — строка попадает в шаблон подстановкой на сборке, как и ключ
 * снапшота (ADR-026, решение 6). Так медиа-запрос остаётся «в одном месте, у
 * единственного писателя атрибута», как того требует решение 5.
 */
export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Разрешает предпочтение режима в конкретный режим для атрибута `data-mode`.
 *
 * `system` хранится как `system` и разрешается в момент записи: сохрани мы
 * разрешённое значение, предпочтение перестало бы следовать за системой после
 * первой же записи. В токенах `prefers-color-scheme` не используется вовсе —
 * у режима один писатель (ADR-026, решение 5).
 *
 * Без `matchMedia` (SSR, старый jsdom) системное предпочтение считается светлым:
 * это дефолтная комбинация, а не отдельное состояние.
 */
export const resolveAppearanceMode = (mode: AppearanceModePreference): AppearanceMode => {
  if (mode !== 'system') {
    return mode;
  }

  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }

  return window.matchMedia(PREFERS_DARK_QUERY).matches ? 'dark' : 'light';
};
