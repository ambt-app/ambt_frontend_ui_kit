import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import type { FC } from 'react';
import { richTextClassNames } from '../../../core/RichText';
import { useRichTextContext } from '../context';

/**
 * Упоминание `@[uuid]` (K-29, WK-14): «@Д. Соколова» тоном 12 % --accent.
 * Человека нет — «@Бывший участник» на --s2 (WK-14.5): документ хранит id,
 * имя приходит от потребителя.
 */
export const MentionView: FC<ReactNodeViewProps> = ({ node }) => {
  const { resolvePerson, labels } = useRichTextContext();
  const id = typeof node.attrs.id === 'string' ? node.attrs.id : '';
  const person = resolvePerson?.(id) ?? null;
  const former = person === null || person.former === true;
  // Класс — на внутреннем узле: обёртка TipTap ставит `white-space: normal`
  // встроенным стилем, и `nowrap` упоминания на ней не сработал бы.
  return (
    <NodeViewWrapper as="span" data-mention-id={id}>
      <span
        className={[richTextClassNames.mention, former ? richTextClassNames.mentionFormer : null]
          .filter(Boolean)
          .join(' ')}
      >
        @{former ? labels.formerPerson : person.label}
      </span>
    </NodeViewWrapper>
  );
};
