import type { DialogHTMLAttributes, RefObject } from 'react';

export interface ImageViewerProps
  extends Omit<
    DialogHTMLAttributes<HTMLDialogElement>,
    'open' | 'onClose' | 'onCancel' | 'onClick' | 'onMouseDown' | 'title' | 'children'
  > {
  /** Намерение потребителя. */
  open: boolean;
  /** Адрес картинки — его даёт потребитель. */
  src: string;
  /** Что на картинке: «Схема потоков svc-tracker». Не имя файла. */
  alt: string;
  /** Имя файла в шапке: «схема-потоков.png». */
  name: string;
  /** «640 КБ · Т. Алиев · вчера, 18:10». */
  meta?: string;
  /** Имя окна: «Просмотр картинки схема-потоков.png». */
  label: string;
  /** «Скачать». Без `downloadHref` и `onDownload` действия нет. */
  downloadLabel?: string;
  /** Адрес скачивания — ссылка с `download`. */
  downloadHref?: string;
  /** Имя сохраняемого файла. По умолчанию — `name`. */
  downloadName?: string;
  /** Скачивание обработчиком, если адреса нет. */
  onDownload?: () => void;
  /** Видимая подпись закрытия: «Закрыть»; знак ✕ рисует кит. По умолчанию: `Close`. */
  closeLabel?: string;
  /** Куда вернуть фокус после закрытия: «Открыть» в строке вложения. */
  returnFocus?: RefObject<HTMLElement | null>;
  /** Просьба закрыть: «Закрыть ✕», Esc, нажатие на затемнение. */
  onClose: () => void;
  /** Окно ушло с экрана, фокус возвращён. */
  onExited?: () => void;
}
