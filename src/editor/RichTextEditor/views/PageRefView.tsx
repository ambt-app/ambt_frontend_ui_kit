import { WikiPageChip } from '@ambt-app/ui-kit/react';
import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import type { FC } from 'react';
import { richTextClassNames } from '../../../core/RichText';
import { useRichTextContext } from '../context';
import { pageRefText } from '../extensions/pageRefText';
import { keepCaretOnMouseDown } from './interactive';

/**
 * Страница вики в тексте — чип K-38 (`WikiPageChip`, ADR-074, решение 12,
 * п. 2). Сводки нет (`null` от потребителя) — токен `[[wiki:N]]` текстом.
 * Узел с меткой `link` или `code` — тоже текст токена: так его сохранит
 * канонизация svc-wiki, и чип не ляжет ссылкой в ссылку. В правке чип —
 * ссылка только с `linksWhileEditing` (WK-12.23…12.29); иначе текст.
 */
export const PageRefView: FC<ReactNodeViewProps> = ({ node, editor }) => {
  const {
    resolvePage,
    linksWhileEditing = false,
    editable = editor.isEditable,
  } = useRichTextContext();
  const number = typeof node.attrs.number === 'string' ? node.attrs.number : '';
  const marked = node.marks.some((mark) => mark.type.name === 'link' || mark.type.name === 'code');
  const page = marked ? null : (resolvePage?.(number) ?? null);
  const clickable = page !== null && (!editable || linksWhileEditing);
  return (
    <NodeViewWrapper
      as="span"
      className={richTextClassNames.pageRef}
      data-page-number={number}
      onMouseDown={clickable && editable ? keepCaretOnMouseDown : undefined}
    >
      {page === null ? (
        pageRefText(number)
      ) : clickable ? (
        <WikiPageChip {...page} number={number} />
      ) : (
        // В правке без `linksWhileEditing` чип — текст: адрес и нажатие снимаются.
        <WikiPageChip {...page} href={undefined} onClick={undefined} number={number} />
      )}
    </NodeViewWrapper>
  );
};
