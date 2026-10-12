import { Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion, { type SuggestionProps } from '@tiptap/suggestion';

// biome-ignore lint/suspicious/noExplicitAny: выдачу меню считает компонент, у TipTap она пустая
export type RichTextSlashProps = SuggestionProps<any, any>;

/** Связь подсказки «/» с меню K-24: состояние держит компонент. */
export interface RichTextSlashBridge {
  start: (props: RichTextSlashProps) => void;
  update: (props: RichTextSlashProps) => void;
  exit: () => void;
  keyDown: (event: KeyboardEvent) => boolean;
}

export const RICH_TEXT_SLASH_KEY = new PluginKey('richTextSlash');

/**
 * Меню «/» (K-24, WK-13): «/» в начале строки открывает список блоков, набранное
 * после него ищет по названию. В блоке кода «/» — просто знак.
 */
export const createRichTextSlash = (bridge: { current: RichTextSlashBridge | null }) =>
  Extension.create({
    name: 'richTextSlash',

    addProseMirrorPlugins() {
      return [
        Suggestion({
          editor: this.editor,
          pluginKey: RICH_TEXT_SLASH_KEY,
          char: '/',
          startOfLine: true,
          allowSpaces: false,
          allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
          items: () => [],
          render: () => ({
            onStart: (props) => bridge.current?.start(props),
            onUpdate: (props) => bridge.current?.update(props),
            onExit: () => bridge.current?.exit(),
            onKeyDown: ({ event }) => bridge.current?.keyDown(event) ?? false,
          }),
        }),
      ];
    },
  });
