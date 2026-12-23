import Mention, { type MentionNodeAttrs } from '@tiptap/extension-mention';
import { PluginKey, type Transaction } from '@tiptap/pm/state';
import { ReplaceStep } from '@tiptap/pm/transform';
import { ReactNodeViewRenderer } from '@tiptap/react';
import type { SuggestionProps } from '@tiptap/suggestion';
import { withInteractiveEvents } from '../views/interactive';
import { MentionView } from '../views/MentionView';

/** Выбор в подсказке: `id` и вид пункта (`MentionOption.kind`, AMBT-695, K7b). */
export type MentionChoice = MentionNodeAttrs & { kind?: string };

// biome-ignore lint/suspicious/noExplicitAny: выдачу подсказки ведёт потребитель, у TipTap она пустая
export type RichTextMentionProps = SuggestionProps<any, MentionChoice>;

/** Связь подсказки TipTap с `MentionSuggest` кита: состояние держит компонент. */
export interface RichTextMentionBridge {
  start: (props: RichTextMentionProps) => void;
  update: (props: RichTextMentionProps) => void;
  exit: () => void;
  keyDown: (event: KeyboardEvent) => boolean;
}

/**
 * Что встаёт на месте набранного «@…» по виду пункта подсказки (AMBT-695, K7b): человек —
 * `mention`, отдел — `departmentMention`, «@канал» — `channelMention`. Последние два есть в
 * схеме только профиля `chat`; в другом профиле выбор такого пункта ничего не вставляет (отдел
 * или @канал в выдаче подсказки — ошибка потребителя, молчаливый `mention` с чужим id хуже пустоты).
 */
const mentionNodeFor = (kind: unknown, id: unknown): { type: string; attrs?: { id: unknown } } => {
  if (kind === 'department') {
    return { type: 'departmentMention', attrs: { id } };
  }
  if (kind === 'channel') {
    return { type: 'channelMention' };
  }
  return { type: 'mention', attrs: { id } };
};

/** Ключ плагина подсказки: редактор закрывает её сам, когда выдача пуста (`exitSuggestion`). */
export const RICH_TEXT_MENTION_KEY = new PluginKey('richTextMention');

/**
 * Запрос после «@» ещё похож на имя (AMBT-651). Имя и фамилия — два слова, поэтому подсказка живёт
 * через пробел («скворцов вяч»), и без границ она залипала бы на обычном тексте с «@»: запрос,
 * начатый пробелом («встретимся @ у входа»), и пробел подряд («@ва  и дальше») — не имя.
 * Остальное закрывает редактор по пустой выдаче.
 */
export const isMentionQueryOpen = (query: string): boolean =>
  !/^\s/.test(query) && !/\s\s/.test(query);

/**
 * Транзакция стёрла текст (Backspace, Delete, вырезание): шаг замены без вставки. Закрытую подсказку
 * над тем же «@» это возвращает: опечатка во втором слове («скворцов вяв») закрыла её пустой выдачей,
 * а стирание до «вя» — это уже поправка запроса, а не обычный текст после «@» (AMBT-651).
 */
export const deletesText = (transaction: Transaction): boolean =>
  transaction.steps.some(
    (step) => step instanceof ReplaceStep && step.slice.size === 0 && step.to > step.from,
  );

/**
 * Упоминание (ADR-067, решение 6): атом в строке, только `id` — UUID
 * человека. Имя в документ не пишется: его даёт потребитель (`resolvePerson`).
 * В буфер упоминание уходит записью `@[uuid]` — той же, что в комментариях
 * (ADR-064, решение 3) и в Markdown для MCP.
 *
 * Подсказку рисует `MentionSuggest` кита с виртуальным якорем (1.18): TipTap
 * отдаёт набранное, место «@» (`clientRect`) и нажатия (`onKeyDown`), выдачу
 * ищет потребитель. Запрос может содержать пробел (`allowSpaces`): «имя фамилия» и
 * «фамилия имя» ищутся целиком (AMBT-651); границы запроса — `isMentionQueryOpen`.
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
      return withInteractiveEvents(ReactNodeViewRenderer(MentionView));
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
      pluginKey: RICH_TEXT_MENTION_KEY,
      char: '@',
      // Та же вставка, что у TipTap по умолчанию (пробел после узла, слитый соседний пробел), но узел —
      // по виду пункта: `props` — `{ id, kind }` из `MentionSuggest`.
      command: ({ editor, range, props }) => {
        const node = mentionNodeFor((props as MentionChoice).kind, props.id);
        if (!editor.schema.nodes[node.type]) {
          return;
        }
        const nodeAfter = editor.view.state.selection.$to.nodeAfter;
        if (nodeAfter?.text?.startsWith(' ')) {
          range.to += 1;
        }
        editor
          .chain()
          .focus()
          .insertContentAt(range, [node, { type: 'text', text: ' ' }])
          .run();
        editor.view.dom.ownerDocument.defaultView?.getSelection()?.collapseToEnd();
      },
      allowSpaces: true,
      shouldShow: ({ query }) => isMentionQueryOpen(query),
      shouldResetDismissed: ({ transaction }) => deletesText(transaction),
      items: () => [],
      render: () => ({
        onStart: (props) => bridge.current?.start(props),
        onUpdate: (props) => bridge.current?.update(props),
        onExit: () => bridge.current?.exit(),
        onKeyDown: ({ event }) => bridge.current?.keyDown(event) ?? false,
      }),
    },
  });
