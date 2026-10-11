/**
 * Копирование в буфер обмена — общее у поля с копированием (K-34) и блока кода
 * (K-35), кадры NF-13.13…13.19 проекта Claude Design.
 *
 * «Скопировано» держится две секунды. Буфер недоступен (адрес без TLS, запрет
 * браузера, старый браузер) — текст выделяется целиком, и человек копирует сам.
 */

/** Сколько держится «Скопировано» с галочкой: 2 секунды (K-34, K-35). */
export const COPY_FEEDBACK_MS = 2000;

/** Чем кончилось копирование: текст в буфере или буфер недоступен. */
export type CopyResult = 'copied' | 'failed';

/** Состояние кнопки копирования: покой, «Скопировано» на 2 с, буфер недоступен. */
export type CopyState = 'idle' | CopyResult;

/**
 * Запись в буфер обмена. API нет (страница не в безопасном контексте) или
 * браузер отказал — `failed`, без исключения наружу.
 */
export const writeClipboard = async (text: string): Promise<CopyResult> => {
  const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
  if (!clipboard || typeof clipboard.writeText !== 'function') {
    return 'failed';
  }
  try {
    await clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
};

/**
 * Запасной путь, когда буфер недоступен: фокус на узел со значением и всё его
 * содержимое выделено — дальше ⌘C или долгое нажатие. Фокус раньше выделения:
 * перевод фокуса в части браузеров снимает выделение.
 */
export const selectForManualCopy = (node: HTMLElement | null): void => {
  if (!node) {
    return;
  }
  node.focus({ preventScroll: true });
  const selection = typeof window === 'undefined' ? null : window.getSelection();
  if (!selection) {
    return;
  }
  const range = document.createRange();
  range.selectNodeContents(node);
  selection.removeAllRanges();
  selection.addRange(range);
};

/** Подписи кнопки копирования, которые задаёт потребитель (из своего i18n). */
export interface CopyButtonLabels {
  /** Видимая подпись в покое. По умолчанию `Copy` — передайте «Копировать». */
  copyLabel?: string;
  /** Видимая подпись после копирования. По умолчанию `Copied` — «Скопировано». */
  copiedLabel?: string;
  /** Доступное имя в покое: «Копировать токен». Без него — видимая подпись. */
  copyAriaLabel?: string;
  /** Доступное имя после копирования: «Токен скопирован». Без него — видимая подпись. */
  copiedAriaLabel?: string;
}

export interface CopyButtonView {
  /** «Скопировано»: галочка и краска --ok вместо иконки копирования. */
  copied: boolean;
  label: string;
  ariaLabel: string;
  /** Текст области `role="status"`: объявляется скринридером после копирования. */
  status: string;
}

/** Подпись и имя кнопки копирования по состоянию. */
export const resolveCopyButtonView = (
  state: CopyState,
  {
    copyLabel = 'Copy',
    copiedLabel = 'Copied',
    copyAriaLabel,
    copiedAriaLabel,
  }: CopyButtonLabels = {},
): CopyButtonView => {
  const copied = state === 'copied';
  const copiedName = copiedAriaLabel ?? copiedLabel;
  return {
    copied,
    label: copied ? copiedLabel : copyLabel,
    ariaLabel: copied ? copiedName : (copyAriaLabel ?? copyLabel),
    status: copied ? copiedName : '',
  };
};
