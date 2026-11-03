/**
 * Страница недоступна читателю (ADR-074, решение 5; K-38): `noAccess` — нет
 * доступа к вики, пространству или странице; `deleted` — страницы нет
 * (`not_found`). Вместо названия — «Страница N», ссылки нет.
 */
export type WikiPageChipUnavailable = 'noAccess' | 'deleted';

export interface WikiPageChipViewInput {
  unavailable?: WikiPageChipUnavailable;
  /** Страница в корзине: название, «· в корзине», пунктир; ссылка остаётся. */
  trashed?: boolean;
  /** Пространство в архиве: название, «· пространство · в архиве», пунктир; ссылка остаётся. */
  archived?: boolean;
  className?: string;
}

export interface WikiPageChipView {
  rootClassName: string;
  iconClassName: string;
  titleClassName: string;
  noteClassName: string;
  /** Иконка 13: страница, замок у «нет доступа», «удалено» у удалённой. */
  icon: 'page' | 'lock' | 'deleted';
  /** Чип — ссылка: у «нет доступа» и «удалена» нет, даже если адрес передан. */
  interactive: boolean;
  /** Вместо названия — «Страница N». */
  showNumber: boolean;
}

export interface WikiPageChipNoteInput {
  space?: string;
  unavailable?: WikiPageChipUnavailable;
  trashed?: boolean;
  archived?: boolean;
  labels: {
    noAccess: string;
    deleted: string;
    trashed: string;
    archived: string;
  };
}
