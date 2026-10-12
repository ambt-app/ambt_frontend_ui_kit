import { mergeAttributes } from '@tiptap/core';
import Heading from '@tiptap/extension-heading';
import { RICH_TEXT_HEADING_LEVELS, resolveRichTextHeadingTag } from '../../../core/RichText';

/**
 * Заголовок документа: уровни 1–3 (ADR-067, решение 6), в DOM на ступень ниже
 * заголовка страницы (h1) — уровень 1 рисуется h2 (решение 7). Вставка обратно
 * читает h2…h4 как 1–3, h1 чужого документа — как 1, h5 и h6 — как 3.
 */
export const RichTextHeading = Heading.extend({
  parseHTML() {
    return [
      { tag: 'h1', attrs: { level: 1 } },
      ...RICH_TEXT_HEADING_LEVELS.map((level) => ({
        tag: resolveRichTextHeadingTag(level),
        attrs: { level },
      })),
      { tag: 'h5', attrs: { level: 3 } },
      { tag: 'h6', attrs: { level: 3 } },
    ];
  },
  renderHTML({ node, HTMLAttributes }) {
    const level = RICH_TEXT_HEADING_LEVELS.find((l) => l === node.attrs.level) ?? 1;
    return [resolveRichTextHeadingTag(level), mergeAttributes(HTMLAttributes), 0];
  },
}).configure({ levels: [...RICH_TEXT_HEADING_LEVELS] });
