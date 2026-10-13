import { mergeAttributes } from '@tiptap/core';
import Link from '@tiptap/extension-link';
import { isRichTextLinkHref } from '../../../core/RichText';

/**
 * Ссылка — только `href` http(s) до 2048 знаков (ADR-067, решение 6). `target`
 * и `rel` — константы рендера, как у ссылок в комментариях (ADR-064, решение
 * 12): в документ они не пишутся. В правке ссылка по щелчку не открывается.
 */
export const RichTextLink = Link.extend({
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
