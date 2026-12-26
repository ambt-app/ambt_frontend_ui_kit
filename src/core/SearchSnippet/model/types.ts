/** Кусок текста выдачи; `hit` — совпадение с запросом. */
export interface SearchSnippetTextSegment {
  text: string;
  hit?: boolean;
}

/**
 * `md` — фрагмент сообщения в выдаче (13.5). `sm` — подпись вложения (12.5): там подсвечивается
 * часть имени файла.
 */
export type SearchSnippetSize = 'md' | 'sm';

/** Всё, что нужно ядру для расчёта вида SearchSnippet, без типов конкретного фреймворка. */
export interface SearchSnippetViewInput {
  size?: SearchSnippetSize;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SearchSnippetView {
  rootClassName: string;
  hitClassName: string;
}
