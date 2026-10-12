import { TaskChip } from '@ambt-app/ui-kit/react';
import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import type { FC } from 'react';
import { richTextClassNames } from '../../../core/RichText';
import { useRichTextContext } from '../context';

/**
 * Ключ задачи в тексте — чип K-25 со статусом (WK-09). Задачи нет (`null` от
 * потребителя) — ключ остаётся текстом (WK-09.1); нет доступа — чип с одним
 * ключом (пустая сводка).
 */
export const TaskRefView: FC<ReactNodeViewProps> = ({ node }) => {
  const { resolveTask } = useRichTextContext();
  const key = typeof node.attrs.key === 'string' ? node.attrs.key : '';
  const task = resolveTask?.(key) ?? null;
  return (
    <NodeViewWrapper as="span" className={richTextClassNames.taskRef} data-task-key={key}>
      {task === null ? key : <TaskChip {...task} taskKey={key} />}
    </NodeViewWrapper>
  );
};
