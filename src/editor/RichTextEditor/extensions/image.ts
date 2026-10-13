import { mergeAttributes, Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { RICH_TEXT_IMAGE_WIDTHS } from '../../../core/RichText';
import { ImageView } from '../views/ImageView';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    richTextImage: {
      /** Картинка-вложение блоком после подтверждённой загрузки (ADR-068, решение 8). */
      insertImage: (attrs: { attachmentId: string; caption?: string | null }) => ReturnType;
    };
  }
}

/**
 * Картинка (ADR-067, решение 6): атом-блок с `attachmentId` растрового
 * вложения этой страницы, `width` — `full` или `small`, `caption` до 300 знаков.
 * Из буфера принимается только своя картинка (`figure[data-attachment-id]`):
 * внешний `<img>` в документ не попадает.
 */
export const RichTextImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      attachmentId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-attachment-id'),
        renderHTML: (attrs) => ({ 'data-attachment-id': attrs.attachmentId }),
      },
      width: {
        default: 'full',
        parseHTML: (element) =>
          RICH_TEXT_IMAGE_WIDTHS.find((w) => w === element.getAttribute('data-width')) ?? 'full',
        renderHTML: (attrs) => ({ 'data-width': attrs.width }),
      },
      caption: {
        default: null,
        parseHTML: (element) => element.querySelector('figcaption')?.textContent || null,
        renderHTML: () => ({}),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-attachment-id]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const caption = typeof node.attrs.caption === 'string' ? node.attrs.caption : '';
    return caption
      ? ['figure', mergeAttributes(HTMLAttributes), ['figcaption', caption]]
      : ['figure', mergeAttributes(HTMLAttributes)];
  },

  renderText({ node }) {
    return typeof node.attrs.caption === 'string' ? node.attrs.caption : '';
  },

  addCommands() {
    return {
      insertImage:
        ({ attachmentId, caption = null }) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { attachmentId, width: 'full', caption },
          }),
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});
