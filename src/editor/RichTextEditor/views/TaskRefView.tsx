import { TaskChip } from '@ambt-app/ui-kit/react';
import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import type { FC } from 'react';
import { richTextClassNames } from '../../../core/RichText';
import { useRichTextContext } from '../context';
import { keepCaretOnMouseDown } from './interactive';

/**
 * Ключ задачи в тексте — чип K-25 со статусом (WK-09). Задачи нет (`null` от
 * потребителя) — ключ остаётся текстом (WK-09.1); нет доступа — чип с одним
 * ключом (пустая сводка). В правке чип — ссылка только с `linksWhileEditing`
 * (WK-12.23…12.29); иначе текст.
 */
export const TaskRefView: FC<ReactNodeViewProps> = ({ node, editor }) => {
  const {
    resolveTask,
    linksWhileEditing = false,
    editable = editor.isEditable,
  } = useRichTextContext();
  const key = typeof node.attrs.key === 'string' ? node.attrs.key : '';
  const task = resolveTask?.(key) ?? null;
  return (
    <NodeViewWrapper
      as="span"
      className={richTextClassNames.taskRef}
      data-task-key={key}
      onMouseDown={editable && linksWhileEditing ? keepCaretOnMouseDown : undefined}
    >
      {task === null ? (
        key
      ) : editable && !linksWhileEditing ? (
        // В правке без `linksWhileEditing` чип — текст: адрес и нажатие снимаются.
        <TaskChip {...task} href={undefined} onClick={undefined} taskKey={key} />
      ) : (
        <TaskChip {...task} taskKey={key} />
      )}
    </NodeViewWrapper>
  );
};
