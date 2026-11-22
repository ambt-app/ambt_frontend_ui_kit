/**
 * Страница недоступна читателю (ADR-074, решение 5; K-38): `noAccess` — нет
 * доступа к вики, пространству или странице; `deleted` — страницы нет
 * (`not_found`). Вместо названия — «Страница N», ссылки нет.
 */
export type WikiPageChipUnavailable = 'noAccess' | 'deleted';

/**
 * Размер чипа. `compact` — в отрывке строки уведомления (K-15, NF-11.18, NF-11.19):
 * высота 20, текст 12, значок 12, название до 132 (на ≤ 767 — до 96).
 */
export type WikiPageChipSize = 'default' | 'compact';

export interface WikiPageChipViewInput {
  size?: WikiPageChipSize;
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
