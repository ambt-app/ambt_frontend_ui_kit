import { MessageChip } from '@ambt-app/ui-kit/react';
import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import type { FC } from 'react';
import { richTextClassNames } from '../../../core/RichText';
import { useRichTextContext } from '../context';
import { messageRefText } from '../extensions/messageRefText';
import { keepCaretOnMouseDown } from './interactive';

/**
 * Сообщение чата в тексте — чип K-63 (`MessageChip`, ADR-099, решение 7). Сводки нет (`null` от
 * потребителя) — токен `[[chat:<uuid>]]` текстом. Узел с меткой `link` или `code` — тоже текст
 * токена: так его сохранит канонизация, и чип не ляжет ссылкой в ссылку. В правке чип — ссылка
 * только с `linksWhileEditing`; иначе текст.
 */
export const MessageRefView: FC<ReactNodeViewProps> = ({ node, editor }) => {
  const {
    resolveMessage,
    linksWhileEditing = false,
    editable = editor.isEditable,
  } = useRichTextContext();
  const id = typeof node.attrs.id === 'string' ? node.attrs.id : '';
  const marked = node.marks.some((mark) => mark.type.name === 'link' || mark.type.name === 'code');
  const message = marked ? null : (resolveMessage?.(id) ?? null);
  const clickable = message !== null && (!editable || linksWhileEditing);
  return (
    <NodeViewWrapper
      as="span"
      className={richTextClassNames.messageRef}
      data-message-id={id}
      onMouseDown={clickable && editable ? keepCaretOnMouseDown : undefined}
    >
      {message === null ? (
        messageRefText(id)
      ) : clickable ? (
        <MessageChip {...message} />
      ) : (
        // В правке без `linksWhileEditing` чип — текст: адрес и нажатие снимаются.
        <MessageChip {...message} href={undefined} onClick={undefined} />
      )}
    </NodeViewWrapper>
  );
};
