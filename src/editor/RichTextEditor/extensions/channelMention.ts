import { mergeAttributes, Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { ChannelMentionView } from '../views/ChannelMentionView';
import { withInteractiveEvents } from '../views/interactive';
import { CHANNEL_MENTION_TEXT } from './groupMentionText';

/**
 * `@канал` (ADR-104, решение 1): атом в строке без атрибутов — зовёт всех, кто видит беседу. Подпись
 * рисует клиент (`labels.channelMention`), в тексте её нет. Узел только в профиле `chat`; в буфер уходит
 * записью `@[channel]`.
 */
export const RichTextChannelMention = Node.create({
  name: 'channelMention',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'span[data-channel-mention]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, { 'data-channel-mention': '' }),
      CHANNEL_MENTION_TEXT,
    ];
  },

  renderText() {
    return CHANNEL_MENTION_TEXT;
  },

  addNodeView() {
    return withInteractiveEvents(ReactNodeViewRenderer(ChannelMentionView));
  },
});
