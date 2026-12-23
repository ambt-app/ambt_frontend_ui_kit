import { mergeAttributes, Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { DepartmentMentionView } from '../views/DepartmentMentionView';
import { withInteractiveEvents } from '../views/interactive';
import { departmentMentionText } from './groupMentionText';

/** UUID отдела в нижнем регистре, как у человека (`doc.ValidLowerUUID`). */
const DEPARTMENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Упоминание отдела (ADR-104, решение 1): атом в строке, только `id` — UUID отдела. Название в документ
 * не пишется: его даёт потребитель (`resolveDepartment`). Узел только в профиле `chat`; в буфер уходит
 * записью `@[dept:<uuid>]`. Набранный токен узлом не становится — узел ставит подсказка «@» или вставка
 * скопированного узла, как у человека.
 */
export const RichTextDepartmentMention = Node.create({
  name: 'departmentMention',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-department-id'),
        renderHTML: (attrs) => ({ 'data-department-id': attrs.id }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-department-id]',
        // Чужой id — не узел: span разберётся текстом токена внутри.
        getAttrs: (element) =>
          DEPARTMENT_ID.test(element.getAttribute('data-department-id') ?? '') ? null : false,
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), departmentMentionText(node.attrs.id)];
  },

  renderText({ node }) {
    return departmentMentionText(node.attrs.id);
  },

  addNodeView() {
    return withInteractiveEvents(ReactNodeViewRenderer(DepartmentMentionView));
  },
});
