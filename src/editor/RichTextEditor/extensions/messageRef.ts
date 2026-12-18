import { mergeAttributes, Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { MESSAGE_ID_PATTERN } from '../../../core/RichText';
import { withInteractiveEvents } from '../views/interactive';
import { MessageRefView } from '../views/MessageRefView';
import { messageRefText } from './messageRefText';

/**
 * Сообщение чата в тексте (ADR-099, решение 7): атом в строке с `id` — UUID сообщения. Набранный
 * `[[chat:<uuid>]]` узлом не становится — узел встаёт только из ссылки своего стенда
 * (`entityLinks`) или из скопированного узла, как у страницы вики.
 */
export const RichTextMessageRef = Node.create({
  name: 'messageRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-message-id'),
        renderHTML: (attrs) => ({ 'data-message-id': attrs.id }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-message-id]',
        // Чужой id — не узел: span разберётся текстом токена внутри.
        getAttrs: (element) =>
          MESSAGE_ID_PATTERN.test(element.getAttribute('data-message-id') ?? '') ? null : false,
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), messageRefText(node.attrs.id)];
  },

  renderText({ node }) {
    return messageRefText(node.attrs.id);
  },

  addNodeView() {
    return withInteractiveEvents(ReactNodeViewRenderer(MessageRefView));
  },
});
