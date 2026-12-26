import type { HTMLAttributes, ReactNode } from 'react';
import type { SearchSnippetSize, SearchSnippetTextSegment } from '../../../core/SearchSnippet';

export type { SearchSnippetSize, SearchSnippetTextSegment };

/** Узел внутри строки: чип задачи, страницы или сообщения, `@Имя`. Ставится как есть. */
export interface SearchSnippetNodeSegment {
  node: ReactNode;
}

export type SearchSnippetSegment = SearchSnippetTextSegment | SearchSnippetNodeSegment;

export interface SearchSnippetProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /**
   * Куски фрагмента по порядку: `{ text, hit }` — текст (`hit` — совпадение) и `{ node }` — чип
   * или иной узел. Текст выводится как текст, без `innerHTML`: разметку из ответа сервера
   * разбирает потребитель в сегменты.
   */
  segments: readonly SearchSnippetSegment[];
  /** `md` — фрагмент сообщения (13.5), `sm` — подпись вложения (12.5). По умолчанию `md`. */
  size?: SearchSnippetSize;
}
