import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import type { FC, MouseEvent } from 'react';
import { isPlainBreadcrumbClick } from '../../../core/Breadcrumbs/logic';
import { richTextClassNames } from '../../../core/RichText';
import { useRichTextContext } from '../context';
import { keepCaretOnMouseDown } from './interactive';

/**
 * Упоминание `@[uuid]` (K-29, WK-14): «@Д. Соколова» тоном 12 % --accent.
 * Человека нет — «@Бывший участник» на --s2 (WK-14.5): документ хранит id,
 * имя приходит от потребителя. `person.self` — заливка --accent (CH-8.3.1), ушедшему не ставится.
 *
 * В чтении упоминание открывает карточку человека (ADR-074, решение 2): с
 * `href` у человека — ссылка (модификатор или средняя кнопка — новая вкладка,
 * обычный клик — `onOpenPerson`), без `href` — кнопка. У бывшего участника —
 * текст; в правке — текст (K-41), с `linksWhileEditing` — ссылка (WK-12.23).
 */
export const MentionView: FC<ReactNodeViewProps> = ({ node, editor }) => {
  const {
    resolvePerson,
    onOpenPerson,
    labels,
    linksWhileEditing = false,
    editable = editor.isEditable,
  } = useRichTextContext();
  const id = typeof node.attrs.id === 'string' ? node.attrs.id : '';
  const person = resolvePerson?.(id) ?? null;
  const former = person === null || person.former === true;
  const text = `@${former ? labels.formerPerson : person.label}`;
  const href = former ? undefined : person.href;
  // Упоминание внутри ссылки (метка `link` на атоме — схема её допускает):
  // свой якорь дал бы вложенные интерактивные элементы — Tab и Enter уходили
  // бы во внешнюю ссылку мимо `onOpenPerson`, а клик по внутренней забирал бы
  // переход у внешней. Тогда упоминание — текст, работает внешняя ссылка.
  const insideLink = node.marks.some((mark) => mark.type.name === 'link');
  const clickable =
    (!editable || linksWhileEditing) &&
    !former &&
    !insideLink &&
    (Boolean(href) || Boolean(onOpenPerson));
  // Класс — на внутреннем узле: обёртка TipTap ставит `white-space: normal`
  // встроенным стилем, и `nowrap` упоминания на ней не сработал бы.
  const className = [
    richTextClassNames.mention,
    former ? richTextClassNames.mentionFormer : null,
    clickable ? richTextClassNames.mentionLink : null,
    // Упоминание меня (CH-8.3.1) — заливка и в правке, и в чтении, как в `RichTextView`.
    !former && person.self === true ? richTextClassNames.mentionSelf : null,
  ]
    .filter(Boolean)
    .join(' ');

  const onLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!onOpenPerson || !isPlainBreadcrumbClick(event)) {
      return;
    }
    event.preventDefault();
    onOpenPerson(id);
  };

  return (
    <NodeViewWrapper as="span" data-mention-id={id}>
      {clickable && href ? (
        <a
          className={className}
          href={href}
          aria-label={person.ariaLabel}
          onMouseDown={editable ? keepCaretOnMouseDown : undefined}
          onClick={onLinkClick}
        >
          {text}
        </a>
      ) : clickable && onOpenPerson ? (
        <button
          type="button"
          className={className}
          aria-label={person?.ariaLabel}
          onMouseDown={editable ? keepCaretOnMouseDown : undefined}
          onClick={() => onOpenPerson(id)}
        >
          {text}
        </button>
      ) : (
        <span className={className}>{text}</span>
      )}
    </NodeViewWrapper>
  );
};
