import Mention, { type MentionNodeAttrs } from '@tiptap/extension-mention';
import { ReactNodeViewRenderer } from '@tiptap/react';
import type { SuggestionProps } from '@tiptap/suggestion';
import { stopInteractiveEvent } from '../views/interactive';
import { MentionView } from '../views/MentionView';

// biome-ignore lint/suspicious/noExplicitAny: выдачу подсказки ведёт потребитель, у TipTap она пустая
export type RichTextMentionProps = SuggestionProps<any, MentionNodeAttrs>;

/** Связь подсказки TipTap с `MentionSuggest` кита: состояние держит компонент. */
export interface RichTextMentionBridge {
  start: (props: RichTextMentionProps) => void;
  update: (props: RichTextMentionProps) => void;
  exit: () => void;
  keyDown: (event: KeyboardEvent) => boolean;
}

/**
 * Упоминание (ADR-067, решение 6): атом в строке, только `id` — UUID
 * человека. Имя в документ не пишется: его даёт потребитель (`resolvePerson`).
 * В буфер упоминание уходит записью `@[uuid]` — той же, что в комментариях
 * (ADR-064, решение 3) и в Markdown для MCP.
 *
 * Подсказку рисует `MentionSuggest` кита с виртуальным якорем (1.18): TipTap
 * отдаёт набранное, место «@» (`clientRect`) и нажатия (`onKeyDown`), выдачу
 * ищет потребитель.
 */
export const createRichTextMention = (bridge: { current: RichTextMentionBridge | null }) =>
  Mention.extend({
    addAttributes() {
      return {
        id: {
          default: null,
          parseHTML: (element) => element.getAttribute('data-id'),
          renderHTML: (attrs) => ({ 'data-id': attrs.id }),
        },
      };
    },
    addNodeView() {
      return ReactNodeViewRenderer(MentionView, { stopEvent: stopInteractiveEvent });
    },
  }).configure({
    deleteTriggerWithBackspace: false,
    renderText: ({ node }) => `@[${node.attrs.id}]`,
    renderHTML: ({ node }) => [
      'span',
      { 'data-type': 'mention', 'data-id': node.attrs.id },
      `@[${node.attrs.id}]`,
    ],
    suggestion: {
      char: '@',
      items: () => [],
      render: () => ({
        onStart: (props) => bridge.current?.start(props),
        onUpdate: (props) => bridge.current?.update(props),
        onExit: () => bridge.current?.exit(),
        onKeyDown: ({ event }) => bridge.current?.keyDown(event) ?? false,
      }),
    },
  });
