import { mergeAttributes, Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WIKI_PAGE_NUMBER_PATTERN } from '../../../core/RichText';
import { withInteractiveEvents } from '../views/interactive';
import { PageRefView } from '../views/PageRefView';
import { pageRefText } from './pageRefText';

/**
 * Страница вики в тексте (ADR-074, решение 12, п. 2): атом в строке с
 * `number` — номером страницы в организации строкой. Набранный `[[wiki:N]]`
 * узлом не становится — узел встаёт только из ссылки своего стенда
 * (`entityLinks`, решение 11) или из скопированного узла.
 */
export const RichTextPageRef = Node.create({
  name: 'pageRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      number: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-page-number'),
        renderHTML: (attrs) => ({ 'data-page-number': attrs.number }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-page-number]',
        // Чужой номер — не узел: span разберётся текстом токена внутри.
        getAttrs: (element) =>
          WIKI_PAGE_NUMBER_PATTERN.test(element.getAttribute('data-page-number') ?? '')
            ? null
            : false,
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), pageRefText(node.attrs.number)];
  },

  renderText({ node }) {
    return pageRefText(node.attrs.number);
  },

  addNodeView() {
    return withInteractiveEvents(ReactNodeViewRenderer(PageRefView));
  },
});
