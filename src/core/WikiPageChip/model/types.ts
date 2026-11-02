/**
 * Страница недоступна читателю: `denied` — нет доступа (к вики, пространству
 * или странице), `deleted` — страницы больше нет. В обоих случаях ни
 * названия, ни пространства чип не показывает (AMBT-171).
 */
export type WikiPageChipUnavailable = 'denied' | 'deleted';

export interface WikiPageChipViewInput {
  unavailable?: WikiPageChipUnavailable;
  hasSpace: boolean;
  className?: string;
}

export interface WikiPageChipView {
  rootClassName: string;
  iconClassName: string;
  titleClassName: string;
  spaceClassName: string;
  stateClassName: string;
  /** Иконка: страница у доступной, замок у «Нет доступа», корзина у «Удалено». */
  icon: 'page' | 'lock' | 'trash';
  /** Название и пространство — только у доступной страницы. */
  showTitle: boolean;
  showSpace: boolean;
  /** Подпись состояния вместо названия. */
  showState: boolean;
}

export interface WikiPageChipLabelInput {
  title?: string;
  space?: string;
  unavailable?: WikiPageChipUnavailable;
  unavailableLabel?: string;
}
