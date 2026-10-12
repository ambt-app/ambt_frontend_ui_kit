/** Вид файла — иконка строки (K-28): PDF, картинка, документ, таблица, архив, прочее. */
export type AttachmentKind = 'pdf' | 'image' | 'doc' | 'sheet' | 'archive' | 'other';

/** `ready` — файл на месте, `uploading` — идёт загрузка, `error` — не загрузился. */
export type AttachmentStatus = 'ready' | 'uploading' | 'error';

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
  showMeta: boolean;
  showProgress: boolean;
  showError: boolean;
}
