/**
 * Версия страницы в истории (K-27, WK-19.1…19.9, WK-20.4). Слова собирает
 * потребитель: номер, «восстановлена версия 9», имя автора и время — кит их
 * только раскладывает по строке.
 */
export interface VersionListItem {
  /** Ключ строки и аргумент выбора: номер версии или её идентификатор. */
  id: string;
  /** «Версия 13 · восстановлена версия 9». */
  title: string;
  /** «Т. Алиев», «Бывший участник». */
  author: string;
  /** «только что», «вчера, 18:12», «26 авг». */
  time: string;
  /** Точное время для доступного имени: «12 октября 2026, 14:07». Без него — `time`. */
  timeTitle?: string;
  /** Плашка «текущая» — у верхней версии. */
  current?: boolean;
  /**
   * Метка после автора — `Badge` neutral: «AI» у версии, записанной агентом по
   * токену (ADR-067, решение 14). Без неё метки нет.
   */
  authorBadge?: string;
  /** Метка словами для доступного имени: «через AI-агента». Без неё читается сама метка. */
  authorBadgeLabel?: string;
}

/** Состояние списка: `loading` — заглушки, `error` — блок сбоя с «Повторить». */
export type VersionListStatus = 'ready' | 'loading' | 'error';

export interface VersionListViewInput {
  status?: VersionListStatus;
  className?: string;
}

export interface VersionListView {
  rootClassName: string;
  listClassName: string;
  itemClassName: string;
  skeletonClassName: string;
  skeletonTitleClassName: string;
  skeletonMetaClassName: string;
  errorClassName: string;
  errorTitleClassName: string;
  errorTextClassName: string;
  statusClassName: string;
  showList: boolean;
  showSkeleton: boolean;
  showError: boolean;
}

export interface VersionRowViewInput {
  selected: boolean;
}

export interface VersionRowView {
  className: string;
  headClassName: string;
  titleClassName: string;
  metaClassName: string;
  authorClassName: string;
}

export interface VersionRowLabelInput {
  title: string;
  author: string;
  authorBadge?: string;
  authorBadgeLabel?: string;
  time: string;
  timeTitle?: string;
  current?: boolean;
  currentLabel: string;
}
