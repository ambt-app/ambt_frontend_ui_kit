import { type FC, Fragment, type ReactNode } from 'react';
import { resolveSearchSnippetView } from '../../core/SearchSnippet';
import type { SearchSnippetNodeSegment, SearchSnippetProps } from './model/types';

const isNodeSegment = (segment: object): segment is SearchSnippetNodeSegment => 'node' in segment;

/**
 * Фрагмент выдачи поиска чата с подсветкой совпадений (CH-12.2). Логика — в ядре
 * (`core/SearchSnippet`), здесь — разметка. Совпадение — `<mark>`, остальной текст — текстовые
 * узлы, чипы — узлы потребителя между ними.
 */
export const SearchSnippet: FC<SearchSnippetProps> = ({
  segments,
  size = 'md',
  className,
  ...rest
}) => {
  const view = resolveSearchSnippetView({ size, className });

  const children: ReactNode[] = segments.map((segment, index) => {
    // Куски позиционные и не переставляются: другого ключа у них нет.
    const key = `s${index}`;
    if (isNodeSegment(segment)) {
      return <Fragment key={key}>{segment.node}</Fragment>;
    }
    return segment.hit ? (
      <mark key={key} className={view.hitClassName}>
        {segment.text}
      </mark>
    ) : (
      <Fragment key={key}>{segment.text}</Fragment>
    );
  });

  return (
    <span {...rest} className={view.rootClassName}>
      {children}
    </span>
  );
};
