import type { DialogHTMLAttributes, ReactNode, RefObject } from 'react';

/** Одна картинка просмотра: то, что меняется при листании. */
export interface ImageViewerItem {
  /** Адрес картинки — его даёт потребитель. */
  src: string;
  /** Что на картинке: «Схема потоков svc-tracker». Не имя файла. */
  alt: string;
  /** Имя файла в шапке: «схема-потоков.png». */
  name: string;
  /** «640 КБ · Т. Алиев · вчера, 18:10». */
  meta?: string;
  /**
   * Описание под картинкой, если его задал автор (CH-5.6.2). Без него полосы нет;
   * подставлять сюда имя файла вместо отсутствующего описания не нужно.
   */
  caption?: string;
  /** Адрес скачивания — ссылка с `download`. */
  downloadHref?: string;
  /** Имя сохраняемого файла. По умолчанию — `name`. */
  downloadName?: string;
  /**
   * Вместо картинки: «Файл недоступен» (CH-5.6.3) — `StatePanel` потребителя.
   * Шапка остаётся, «Скачать» и описание не показываются.
   */
  state?: ReactNode;
}

interface ImageViewerBaseProps
  extends Omit<
    DialogHTMLAttributes<HTMLDialogElement>,
    'open' | 'onClose' | 'onCancel' | 'onClick' | 'onMouseDown' | 'title' | 'children'
  > {
  /** Намерение потребителя. */
  open: boolean;
  /** Имя окна: «Просмотр картинки схема-потоков.png». При листании меняет потребитель. */
  label: string;
  /** «Скачать». Без `downloadHref` и `onDownload` действия нет. */
  downloadLabel?: string;
  /** Картинка не загрузилась (файл удалили, доступа нет): повод выставить ей `state`. */
  onImageError?: (item: ImageViewerItem) => void;
  /** Скачивание обработчиком, если у картинки нет `downloadHref`. */
  onDownload?: (item: ImageViewerItem) => void;
  /** Видимая подпись закрытия: «Закрыть»; знак ✕ рисует кит. По умолчанию: `Close`. */
  closeLabel?: string;
  /** Куда вернуть фокус после закрытия: «Открыть» в строке вложения. */
  returnFocus?: RefObject<HTMLElement | null>;
  /** Просьба закрыть: «Закрыть ✕», Esc, нажатие на затемнение. */
  onClose: () => void;
  /** Окно ушло с экрана, фокус возвращён. */
  onExited?: () => void;
}

/** Одна картинка: `src`, `alt`, `name` — как в `ImageViewerItem`. Листания нет. */
export interface ImageViewerSingleProps extends ImageViewerBaseProps, ImageViewerItem {
  items?: undefined;
}

/**
 * Листание по картинкам одного сообщения (ADR-100, р. 6; CH-5.6): стрелки, свайп,
 * ← и →, счётчик «3 из 7». Индекс ведёт потребитель, как и `open`.
 */
export interface ImageViewerGalleryProps extends ImageViewerBaseProps {
  items: readonly ImageViewerItem[];
  /** Номер показанной картинки с нуля; вне `[0, items.length)` — к ближайшей. */
  index: number;
  /** Просьба перейти: стрелка, ← →, свайп. Выходить за края не просят. */
  onIndexChange: (index: number) => void;
  /** Имя стрелки назад. По умолчанию: `Previous image`. */
  prevLabel?: string;
  /** Имя стрелки вперёд. По умолчанию: `Next image`. */
  nextLabel?: string;
  /** Счётчик по номеру с единицы: «3 из 7». По умолчанию: `3 of 7`. */
  formatCounter?: (position: number, total: number) => string;
}

export type ImageViewerProps = ImageViewerSingleProps | ImageViewerGalleryProps;
