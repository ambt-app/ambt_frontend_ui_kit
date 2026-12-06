/** Вид файла — иконка строки (K-28): PDF, картинка, документ, таблица, архив, прочее. */
export type AttachmentKind = 'pdf' | 'image' | 'doc' | 'sheet' | 'archive' | 'other';

/**
 * `ready` — файл на месте, `uploading` — идёт загрузка, `queued` — ждёт своей
 * очереди (пустая полоса, NF-30.3), `error` — не загрузился.
 */
export type AttachmentStatus = 'ready' | 'uploading' | 'queued' | 'error';

/**
 * Плотность строки: `default` — блок вложений (K-22, NF-30.1); `compact` — файлы
 * под текстом комментария (NF-30.10): иконка 16, высота 36, имя 13.
 */
export type AttachmentRowDensity = 'default' | 'compact';

export interface AttachmentKindInput {
  name: string;
  /** MIME-тип, если известен: он точнее расширения. */
  mime?: string;
}

/** Имя, обрезаемое посередине: начало режется многоточием, хвост с расширением виден всегда. */
export interface AttachmentNameParts {
  head: string;
  tail: string;
}

export interface AttachmentRowViewInput {
  status?: AttachmentStatus;
  density?: AttachmentRowDensity;
  /** 375 (NF-30.1): строка 52, цели 44, имя и мета готовой строки — одна ссылка. */
  sheet?: boolean;
  className?: string;
}

export interface AttachmentRowView {
  rootClassName: string;
  iconClassName: string;
  bodyClassName: string;
  nameClassName: string;
  headClassName: string;
  tailClassName: string;
  fullNameClassName: string;
  metaClassName: string;
  progressClassName: string;
  progressTextClassName: string;
  errorClassName: string;
  actionsClassName: string;
  nameLinkClassName: string;
  /** Строка вложения задачи (`nameAction`, NF-30.1): поля 8, высота от 44. */
  namedClassName: string;
  originClassName: string;
  moreClassName: string;
  showMeta: boolean;
  showProgress: boolean;
  showError: boolean;
}
