import { richTextClassNames } from './classNames';
import type {
  RichTextHeadingLevel,
  RichTextHeadingTag,
  RichTextView,
  RichTextViewInput,
} from './model/types';

/**
 * Оформленный текст вики (K-29; ADR-067, решения 6 и 7). Редактор — TipTap в
 * подпути `./editor`; здесь — классы и правила, которые от TipTap не зависят.
 */

/** Уровни заголовков документа (решение 6): h4–h6 в схему не входят. */
export const RICH_TEXT_HEADING_LEVELS = [
  1, 2, 3,
] as const satisfies readonly RichTextHeadingLevel[];

/** Заголовок документа в DOM — на ступень ниже заголовка страницы. */
export const resolveRichTextHeadingTag = (level: RichTextHeadingLevel): RichTextHeadingTag =>
  level === 1 ? 'h2' : level === 2 ? 'h3' : 'h4';

export const resolveRichTextView = ({
  editable,
  invalid,
  className,
  profile = 'wiki',
  overLimit = false,
  counterShown = false,
  ownBubble = false,
}: RichTextViewInput): RichTextView => {
  const canEdit = editable && !invalid;
  return {
    rootClassName: [
      richTextClassNames.root,
      canEdit ? undefined : richTextClassNames.rootReadOnly,
      // У чата стили те же, что у текста задачи и комментария (CH-4.10, «Стили — как TaskText»).
      profile === 'tracker' || profile === 'chat' ? richTextClassNames.rootTracker : undefined,
      // Рост и прокрутка поля — только в правке: показ сообщения в ленте не обрезается.
      profile === 'chat' && canEdit ? richTextClassNames.rootChat : undefined,
      profile === 'chat' && canEdit && overLimit ? richTextClassNames.rootOverLimit : undefined,
      // Счётчик виден и у предела: поле ужато в обоих случаях (кадры CH-4.5.1…4.5.3).
      profile === 'chat' && canEdit && (counterShown || overLimit)
        ? richTextClassNames.rootCounter
        : undefined,
      ownBubble ? richTextClassNames.rootOwnBubble : undefined,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    contentClassName: richTextClassNames.content,
    errorClassName: richTextClassNames.error,
    showError: invalid,
    editable: canEdit,
  };
};
