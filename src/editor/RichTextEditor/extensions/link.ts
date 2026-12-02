import { InputRule, mergeAttributes } from '@tiptap/core';
import Link from '@tiptap/extension-link';
import { isRichTextLinkHref } from '../../../core/RichText';

/**
 * Ссылка — только `href` http(s) до 2048 знаков (ADR-067, решение 6). `target`
 * и `rel` — константы рендера, как у ссылок в комментариях (ADR-064, решение
 * 12): в документ они не пишутся. В правке ссылка по щелчку не открывается.
 */
/**
 * `[текст](https://…)`, набранное руками, — ссылка по закрывающей `)`, как при
 * вставке Markdown (ADR-067, решение 6, «Обновлено 2026-12-02»; AMBT-324). `![`
 * — картинка Markdown, `\[` — экранированная скобка: не наше.
 */
const TYPED_LINK = /(?<![!\\])\[([^[\]\n]+)\]\((https?:\/\/[^\s()]+)\)$/;

export const RichTextLink = Link.extend({
  addInputRules() {
    return [
      new InputRule({
        find: TYPED_LINK,
        handler: ({ state, range, match }) => {
          const [, label = '', href = ''] = match;
          if (!label.trim() || !isRichTextLinkHref(href)) {
            return null;
          }
          const { tr } = state;
          const labelFrom = range.from + 1;
          const labelTo = labelFrom + label.length;
          // Сначала хвост `](адрес)`, потом `[`: позиции начала не сдвигаются.
          tr.delete(labelTo, range.to);
          tr.delete(range.from, labelFrom);
          tr.addMark(range.from, range.from + label.length, this.type.create({ href }));
          tr.removeStoredMark(this.type);
        },
      }),
    ];
  },
  addAttributes() {
    return {
      href: {
        default: null,
        parseHTML: (element) => element.getAttribute('href'),
      },
    };
  },
  // Проверка адреса — и при отрисовке: документ приходит JSON-ом мимо
  // `parseHTML`, и `javascript:` в нём иначе стал бы настоящей ссылкой, по
  // которой в чтении браузер и перешёл бы. Чужой адрес — текст без ссылки.
  renderHTML({ HTMLAttributes }) {
    const { href, ...rest } = HTMLAttributes;
    if (!isRichTextLinkHref(href)) {
      return ['span', rest, 0];
    }
    return ['a', mergeAttributes(rest, { href, target: '_blank', rel: 'noopener noreferrer' }), 0];
  },
}).configure({
  openOnClick: false,
  autolink: true,
  linkOnPaste: true,
  defaultProtocol: 'https',
  HTMLAttributes: {},
  isAllowedUri: (url) => isRichTextLinkHref(url),
  shouldAutoLink: (url) => isRichTextLinkHref(url),
});
