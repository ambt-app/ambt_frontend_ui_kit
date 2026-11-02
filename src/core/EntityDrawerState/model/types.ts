/**
 * Состояние шторки сущности без содержимого (ADR-074, решения 3, 5, 9):
 * - `loading` — содержимое грузится;
 * - `noAccess` — нет доступа к продукту или сущности: ни названия, ни контента;
 * - `deleted` — сущности нет (`not_found`);
 * - `error` — не удалось загрузить (сбой ремоута или запроса), с «Повторить»;
 * - `former` — бывший участник организации (карточка человека), без данных.
 */
export type EntityDrawerStateKind = 'loading' | 'noAccess' | 'deleted' | 'error' | 'former';

export interface EntityDrawerStateViewInput {
  state: EntityDrawerStateKind;
  hasClose: boolean;
  hasRetry: boolean;
  className?: string;
}

export interface EntityDrawerStateView {
  rootClassName: string;
  topClassName: string;
  closeClassName: string;
  bodyClassName: string;
  iconClassName: string;
  titleClassName: string;
  textClassName: string;
  actionsClassName: string;
  /** Иконка состояния; у загрузки вместо неё спиннер. */
  icon: 'lock' | 'trash' | 'warning' | 'user' | null;
  showSpinner: boolean;
  /** Ряд с «Закрыть ✕»: панель `flush`, шапки кита нет — кнопку рисует состояние. */
  showClose: boolean;
  /** «Повторить» — только у сбоя и только с обработчиком. */
  showRetry: boolean;
}
