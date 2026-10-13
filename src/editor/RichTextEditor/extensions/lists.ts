import type { Attributes } from '@tiptap/core';
import { OrderedList, TaskItem, TaskList } from '@tiptap/extension-list';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

/**
 * Нумерованный список без атрибута `type`: TipTap 3.31 ставит «a», «i» по
 * маркеру и при вставке, а схема (ADR-067, решение 6) знает только `start`.
 * Без объявленного атрибута ProseMirror его просто не принимает — ни из
 * сокращения, ни из буфера.
 */
export const RichTextOrderedList = OrderedList.extend({
  addAttributes() {
    const attributes: Attributes = { ...this.parent?.() };
    delete attributes.type;
    return attributes;
  },
});

/** Чек-лист: пункт — только абзацы, без вложенных списков (решение 6). */
export const RichTextTaskList = TaskList;

const TASK_CHECKBOXES = 'ul[data-type="taskList"] > li > label > input[type="checkbox"]';

/** Флажки чек-листа в чтении — `disabled`: вне Tab, Space ничего не переключает. */
const syncTaskCheckboxes = (view: EditorView): void => {
  for (const box of view.dom.querySelectorAll<HTMLInputElement>(TASK_CHECKBOXES)) {
    box.disabled = !view.editable;
  }
};

/**
 * Пункт чек-листа. В чтении флажок не переключается: отметка — правка
 * документа, а правка — только в режиме правки. TipTap 3.31 сам `disabled` не
 * ставит, и флажок оставался в обходе Tab: Space переключал и тут же
 * откатывал. Вид правки меняется без пересоздания пунктов, поэтому флажки
 * сверяет вид плагина — он обновляется и на смене режима, и на правке.
 */
export const RichTextTaskItem = TaskItem.extend({
  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      new Plugin({
        key: new PluginKey('richTextTaskReadOnly'),
        view: (view) => {
          syncTaskCheckboxes(view);
          return { update: syncTaskCheckboxes };
        },
      }),
    ];
  },
}).configure({
  nested: false,
  onReadOnlyChecked: () => false,
  // Имя флажка — текст пункта, без английской приставки TipTap.
  a11y: { checkboxLabel: (node) => node.textContent },
});
