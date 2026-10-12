import type { LiHTMLAttributes, MouseEvent } from 'react';
import type { AttachmentKind, AttachmentStatus } from '../../../core';

export type { AttachmentKind, AttachmentStatus };

/** Действие готовой строки: «Открыть» (PDF, картинка) или «Скачать». */
export interface AttachmentAction {
  /** Видимая подпись: «Открыть». */
  label: string;
  /** Имя для скринридера: «Открыть svc-tracker.pdf» — строки различаются по файлу. */
  ariaLabel?: string;
  /** Адрес: PDF — новой вкладкой, остальное — скачивание. Без него — кнопка. */
  href?: string;
  target?: string;
  rel?: string;
  /** Скачать, а не открыть: `download` у ссылки. */
  download?: string | boolean;
  /** Картинка открывается просмотром (K-30) — обработчиком, а не адресом. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface AttachmentRowProps extends Omit<LiHTMLAttributes<HTMLLIElement>, 'children'> {
  /** Имя файла целиком: на экране режется посередине, скринридер читает полностью. */
  name: string;
  /** Вид для иконки. Без него — по `mime` и расширению. */
  kind?: AttachmentKind;
  mime?: string;
  /** `ready`, `uploading`, `error`. По умолчанию `ready`. */
  status?: AttachmentStatus;
  /** Готово: «2,4 МБ · К. Кузнецова · 2 окт». */
  meta?: string;
  /** Готово: «Открыть» или «Скачать». */
  action?: AttachmentAction;
  /** Готово, правка: «Удалить» (--err). Без обработчика — нет. */
  onDelete?: () => void;
  /** По умолчанию: `Delete`. */
  deleteLabel?: string;
  /** «Удалить svc-tracker.pdf». */
  deleteAriaLabel?: string;
  /** Загрузка: сколько готово, %. */
  progress?: number;
  /** Загрузка: «1,1 МБ · 64 %». Без него — «64 %». */
  progressText?: string;
  /** Имя полосы: «Загрузка svc-tracker.pdf». По умолчанию — имя файла. */
  progressLabel?: string;
  /** Сбой: «Не загрузился». По умолчанию: `Upload failed`. */
  errorText?: string;
  /** Сбой: «Повторить». Без обработчика кнопки нет. */
  onRetry?: () => void;
  /** По умолчанию: `Retry`. */
  retryLabel?: string;
  /** «Повторить загрузку логи-стенда-07-10.zip» — строки сбоя различаются по файлу. */
  retryAriaLabel?: string;
  /** Загрузка и сбой: «Отменить». Без обработчика — нет. */
  onCancel?: () => void;
  /** По умолчанию: `Cancel`. */
  cancelLabel?: string;
  /** «Отменить загрузку svc-tracker.pdf». */
  cancelAriaLabel?: string;
}
