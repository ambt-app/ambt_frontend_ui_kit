/**
 * Состояние шторки сущности без содержимого (K-43; EntityDrawer, NF-15.6…15.9,
 * WK-32.8…32.15, NF-16.10…16.12):
 * - `loading` — скелет шапки и трёх строк;
 * - `noAccess` — замок; без названия и контента (ADR-074, решение 5);
 * - `deleted` — сущности нет (`not_found`);
 * - `trashed` — страница в корзине;
 * - `error` — не удалось загрузить, с «Повторить»;
 * - `empty` — пусто, без иконки.
 */
export type EntityDrawerStateKind =
  | 'loading'
  | 'noAccess'
  | 'deleted'
  | 'trashed'
  | 'error'
  | 'empty';

/** Скелет шапки при загрузке: у человека — плашка 76, у страницы — строка пространства. */
export type EntityDrawerStateShape = 'task' | 'page' | 'person';

export interface EntityDrawerStateViewInput {
  state: EntityDrawerStateKind;
  hasRetry: boolean;
  /** `false` — внутри рамы шторки (K-48): без своих полей, «Закрыть» и прокрутки. */
  framed?: boolean;
  className?: string;
}

export interface EntityDrawerStateView {
  rootClassName: string;
  /** Иконка 24 панели; у сбоя и пустой — без иконки. */
  icon: 'lock' | 'deleted' | 'trash' | null;
  /** Скелет вместо панели. */
  showSkeleton: boolean;
  /** «Повторить» — только у сбоя и только с обработчиком. */
  showRetry: boolean;
  /** Роль панели: у сбоя с «Повторить» — `alert`, иначе `status`. */
  role: 'status' | 'alert';
}
