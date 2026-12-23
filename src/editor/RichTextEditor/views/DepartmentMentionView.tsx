import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import type { FC } from 'react';
import { richTextClassNames } from '../../../core/RichText';
import { useRichTextContext } from '../context';
import { keepCaretOnMouseDown } from './interactive';

/**
 * Упоминание отдела `@[dept:<uuid>]` (ADR-104, решение 1; CH-8.3): «@Бэкенд» тоном 12 % --accent, как
 * упоминание человека. Название приходит от потребителя (`resolveDepartment`); отдела нет или он удалён —
 * «@Удалённый отдел» на --s2, без перехода. В чтении нажатие открывает список участников отдела
 * (`onOpenDepartment` получает id и сам чип — у потребителя от него встаёт поповер); в правке — только с
 * `linksWhileEditing`. Внутри ссылки (метка `link` на атоме) — текст: вложенная кнопка забрала бы
 * переход у внешней ссылки.
 */
export const DepartmentMentionView: FC<ReactNodeViewProps> = ({ node, editor }) => {
  const {
    resolveDepartment,
    onOpenDepartment,
    labels,
    linksWhileEditing = false,
    editable = editor.isEditable,
  } = useRichTextContext();
  const id = typeof node.attrs.id === 'string' ? node.attrs.id : '';
  const department = resolveDepartment?.(id) ?? null;
  const deleted = department === null || department.deleted === true;
  const text = `@${deleted ? labels.deletedDepartment : department.label}`;
  const insideLink = node.marks.some((mark) => mark.type.name === 'link');
  const clickable =
    (!editable || linksWhileEditing) && !deleted && !insideLink && Boolean(onOpenDepartment);
  const className = [
    richTextClassNames.mention,
    deleted ? richTextClassNames.mentionFormer : null,
    clickable ? richTextClassNames.mentionLink : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <NodeViewWrapper as="span" data-department-id={id}>
      {clickable && onOpenDepartment ? (
        <button
          type="button"
          className={className}
          aria-label={department?.ariaLabel}
          onMouseDown={editable ? keepCaretOnMouseDown : undefined}
          onClick={(event) => onOpenDepartment(id, event.currentTarget)}
        >
          {text}
        </button>
      ) : (
        <span className={className}>{text}</span>
      )}
    </NodeViewWrapper>
  );
};
