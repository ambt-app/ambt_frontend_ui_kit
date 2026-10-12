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
  renderHTML({ HTMLAttributes }) {
    return [
      'a',
      mergeAttributes(HTMLAttributes, { target: '_blank', rel: 'noopener noreferrer' }),
      0,
    ];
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
