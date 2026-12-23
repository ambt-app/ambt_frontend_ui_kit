import { NodeViewWrapper } from '@tiptap/react';
import type { FC } from 'react';
import { richTextClassNames } from '../../../core/RichText';
import { useRichTextContext } from '../context';

/**
 * `@канал` (ADR-104, решение 1; CH-8.3): «@канал» тоном 12 % --accent, без перехода — текст. Подпись
 * приходит из `labels.channelMention`.
 */
export const ChannelMentionView: FC = () => {
  const { labels } = useRichTextContext();
  return (
    <NodeViewWrapper as="span" data-channel-mention="">
      <span className={richTextClassNames.mention}>{`@${labels.channelMention}`}</span>
    </NodeViewWrapper>
  );
};
