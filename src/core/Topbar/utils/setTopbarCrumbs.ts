import {
  TOPBAR_EVENT,
  type TopbarCrumb,
  type TopbarCrumbsOptions,
  type TopbarEventDetail,
} from '../model/events';

/**
 * Показать в топбаре хоста хвост крошек после крошки раздела (ADR-070): «Вики /
 * Разработка», путь страницы. Хвост целиком заменяет прежний — звать с полным
 * путём при каждом его изменении.
 *
 * Звать из пассивного эффекта (React `useEffect`, Vue `onMounted`/`watch`), не
 * из рендера и не из layout-эффекта: слушатель хоста подписан в layout-эффекте
 * и к этому моменту уже стоит (решение 2). Пока имя из API не пришло — хвост
 * без этого сегмента, а не заглушка «…». В cleanup — `clearTopbarCrumbs`.
 *
 * `options.title` — подпись экрана для заголовка вкладки, когда последняя
 * крошка — не экран (решения 1 и 5). В `detail` попадает только непустая
 * строка: пустая или не строка равна отсутствию поля, то есть экраном станет
 * последняя крошка. Хост на ките старше 1.33 третий аргумент не читает — поле
 * теряется молча, без отказа.
 *
 * Массив копируется: хост хранит его как состояние, а мутация после вызова у
 * ремоута не должна менять уже показанный путь. Без window (SSR, тест без
 * DOM) — no-op, как у тостов.
 */
export const setTopbarCrumbs = (
  product: string,
  crumbs: readonly TopbarCrumb[],
  options?: TopbarCrumbsOptions,
): void => {
  if (typeof window === 'undefined') {
    return;
  }
  const detail: TopbarEventDetail = { product, crumbs: crumbs.map((crumb) => ({ ...crumb })) };
  const title = options?.title;
  if (typeof title === 'string' && title.trim() !== '') {
    detail.title = title;
  }
  window.dispatchEvent(new CustomEvent(TOPBAR_EVENT, { detail }));
};

/**
 * Сбросить хвост крошек продукта (ADR-070): из cleanup того же эффекта. Шлёт
 * `crumbs: []` без `title` — это сбрасывает и подпись экрана вкладки.
 */
export const clearTopbarCrumbs = (product: string): void => {
  setTopbarCrumbs(product, []);
};
