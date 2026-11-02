/**
 * Страница недоступна читателю (ADR-074, решение 5): `noAccess` — нет доступа
 * к вики, пространству или странице; `deleted` — страницы нет (`not_found`:
 * очищена, опечатка, чужая организация). Ни названия, ни пространства чип в
 * этих состояниях не показывает.
 */
export type WikiPageChipUnavailable = 'noAccess' | 'deleted';

export interface WikiPageChipViewInput {
  unavailable?: WikiPageChipUnavailable;
  /** Страница в корзине: название и пространство видны, пунктир и пометка. */
  trashed?: boolean;
  /** Сводка ещё грузится: иконка и заглушка вместо названия. */
  loading?: boolean;
  hasSpace: boolean;
  className?: string;
}

export interface WikiPageChipView {
  rootClassName: string;
  iconClassName: string;
  titleClassName: string;
  spaceClassName: string;
  stateClassName: string;
  placeholderClassName: string;
  /** Иконка: страница у доступной, замок у «Нет доступа», корзина у «Удалено». */
  icon: 'page' | 'lock' | 'trash';
  /** Заглушка вместо названия — пока грузится сводка. */
  showPlaceholder: boolean;
  /** Название и пространство — у доступной страницы и в корзине. */
  showTitle: boolean;
  showSpace: boolean;
  /** Подпись состояния: «Нет доступа», «Удалено» — вместо названия, «в корзине» — после. */
  showState: boolean;
}

export interface WikiPageChipLabelInput {
  title?: string;
  space?: string;
  /** Подпись состояния, уже выбранная по `unavailable` / `trashed`. */
  stateLabel?: string;
  unavailable?: WikiPageChipUnavailable;
}
