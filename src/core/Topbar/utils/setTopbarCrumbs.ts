import { TOPBAR_EVENT, type TopbarCrumb } from '../model/events';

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
 * Массив копируется: хост хранит его как состояние, а мутация после вызова у
 * ремоута не должна менять уже показанный путь. Без window (SSR, тест без
 * DOM) — no-op, как у тостов.
 */
export const setTopbarCrumbs = (product: string, crumbs: readonly TopbarCrumb[]): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(
    new CustomEvent(TOPBAR_EVENT, {
      detail: { product, crumbs: crumbs.map((crumb) => ({ ...crumb })) },
    }),
  );
};

/** Сбросить хвост крошек продукта (ADR-070): из cleanup того же эффекта. */
export const clearTopbarCrumbs = (product: string): void => {
  setTopbarCrumbs(product, []);
};
