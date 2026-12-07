import type { LiHTMLAttributes, MouseEvent } from 'react';
import type {
  AttachmentKind,
  AttachmentRowDensity,
  AttachmentStatus,
  SheetPresentation,
} from '../../../core';

export type { AttachmentKind, AttachmentRowDensity, AttachmentStatus };

/**
 * Имя готовой строки — само действие (NF-30.1): картинка — просмотр K-30
 * (`onClick`), PDF — новая вкладка, остальное — скачивание (`href`, `download`).
 * Без `href` — кнопка.
 */
export interface AttachmentNameAction {
  /** Имя по действию: «Открыть картинку вход-502.png», «Скачать nginx-auth.conf». */
  ariaLabel: string;
  href?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

/** «из комментария» после меты — файл комментария; нажатие — переход к нему (NF-30.1). */
export interface AttachmentOrigin {
  /** Видимый текст: «из комментария». */
  label: string;
  /** Начинается с видимого текста: «из комментария — перейти к комментарию с файлом …». */
  ariaLabel?: string;
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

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
  /** `ready`, `uploading`, `queued` (полоса пустая), `error`. По умолчанию `ready`. */
  status?: AttachmentStatus;
  /** `compact` — под текстом комментария (NF-30.10). По умолчанию `default`. */
  density?: AttachmentRowDensity;
  /**
   * 375 (NF-30.1): `sheet` — строка 52, кнопки 44; у готовой строки с
   * `nameAction` имя и мета — одна ссылка не ниже 44, `origin` — текстом
   * (переход — пункт меню «…» у потребителя). `auto` — по ширине окна (≤ 767),
   * `panel` — всегда как на компьютере. По умолчанию `panel`: прежние строки
   * не меняются.
   */
  presentation?: SheetPresentation;
  /** Готово: имя — ссылка или кнопка действия (NF-30.1) вместо `action` справа. */
  nameAction?: AttachmentNameAction;
  /** Готово: «из комментария» после меты. */
  origin?: AttachmentOrigin;
  /**
   * Готово: «…» строки (NF-30.1) — кнопка меню, само меню (`Menu` кита) — у
   * потребителя: `anchor` — эта кнопка. Без обработчика кнопки нет.
   */
  onMore?: (anchor: HTMLElement) => void;
  /** Имя «…»: «Действия с файлом «gateway-auth-схема.pdf»». По умолчанию: `More actions`. */
  moreLabel?: string;
  /** Меню «…» открыто — `aria-expanded`. */
  moreExpanded?: boolean;
  /** Готово: «Убрать» — черновик под полем комментария (NF-30.9). Без обработчика — нет. */
  onRemove?: () => void;
  /** По умолчанию: `Remove`. */
  removeLabel?: string;
  /** «Убрать nginx-auth.conf». */
  removeAriaLabel?: string;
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
  /** Загрузка: «1,1 МБ · 64 %», очередь: «18,2 МБ · в очереди». Без него — «64 %». */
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
