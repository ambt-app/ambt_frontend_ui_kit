import { MoreIcon } from '@ambt-app/icons/react';
import { Menu, MenuItem, Separator } from '@ambt-app/ui-kit/react';
import type { Editor } from '@tiptap/core';
import { isInTable, selectedRect } from '@tiptap/pm/tables';
import { useEditorState } from '@tiptap/react';
import {
  type CSSProperties,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { richTextClassNames } from '../../../core/RichText';
import type { RichTextCellMenuBridge } from '../extensions/table';
import type { RichTextLabels } from '../model/types';

export interface CellMenuProps {
  editor: Editor;
  labels: RichTextLabels;
  /** Корень редактора: от него считаются координаты кнопки. */
  root: RefObject<HTMLDivElement | null>;
  /** Сюда меню кладёт «открыть»: его зовут Shift+F10 и Mod-Alt-Enter в ячейке. */
  opener?: RichTextCellMenuBridge;
}

/** Mod у ProseMirror — ⌘ на Apple, Ctrl на остальных. */
const MOD =
  typeof navigator !== 'undefined' && /Mac|iP(hone|[oa]d)/.test(navigator.platform)
    ? 'Meta'
    : 'Control';

/**
 * «⋯» ячейки таблицы (WK-15.6, `MenuPanel` `wiki-cell`): кнопка в углу ячейки
 * с кареткой, меню «Таблица» — строка выше и ниже, удалить строку · столбец
 * слева и справа, удалить столбец. Первая строка остаётся заголовками — это
 * держит плагин таблицы, что бы ни сделала команда. Удаление по всей оси —
 * последней строки или столбца либо выделения на все строки или столбцы —
 * удаляет таблицу целиком.
 */
export const CellMenu = ({ editor, labels, root, opener }: CellMenuProps) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [style, setStyle] = useState<CSSProperties | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  // С клавиатуры меню встаёт у той же кнопки «⋯»; кнопки нет — нет и меню.
  useEffect(() => {
    if (!opener) {
      return;
    }
    opener.current = () => {
      if (!button.current) {
        return false;
      }
      setAnchor(button.current);
      return true;
    };
    return () => {
      opener.current = null;
    };
  }, [opener]);

  const cell = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current.isActive('table')) {
        return null;
      }
      const { $from } = current.state.selection;
      for (let depth = $from.depth; depth > 0; depth -= 1) {
        const name = $from.node(depth).type.name;
        if (name === 'tableCell' || name === 'tableHeader') {
          return $from.before(depth);
        }
      }
      return null;
    },
  });

  // Кнопка — в правом верхнем углу ячейки, в координатах корня редактора.
  useLayoutEffect(() => {
    const dom = cell === null ? null : editor.view.nodeDOM(cell);
    const box = root.current?.getBoundingClientRect();
    if (!(dom instanceof HTMLElement) || !box) {
      setStyle(null);
      return;
    }
    const rect = dom.getBoundingClientRect();
    const next = { top: rect.top - box.top + 6, left: rect.right - box.left - 28 };
    setStyle((previous) =>
      previous && previous.top === next.top && previous.left === next.left ? previous : next,
    );
  });

  if (cell === null || style === null) {
    return null;
  }

  const run = (command: 'addRowBefore' | 'addRowAfter' | 'addColumnBefore' | 'addColumnAfter') => {
    setAnchor(null);
    editor.chain().focus()[command]().run();
  };

  // Выделение на все строки (или все столбцы) — удаляется таблица: на такой
  // оси `deleteRow`/`deleteColumn` prosemirror-tables возвращают `false`, а
  // `can()` без `dispatch` до этой проверки не доходит и всегда `true`.
  const remove = (what: 'Row' | 'Column') => {
    setAnchor(null);
    if (!isInTable(editor.state)) {
      return;
    }
    const rect = selectedRect(editor.state);
    const whole =
      what === 'Row'
        ? rect.top === 0 && rect.bottom === rect.map.height
        : rect.left === 0 && rect.right === rect.map.width;
    const chain = editor.chain().focus();
    if (whole) {
      chain.deleteTable().run();
    } else if (what === 'Row') {
      chain.deleteRow().run();
    } else {
      chain.deleteColumn().run();
    }
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={richTextClassNames.cellMenu}
        style={style}
        aria-label={labels.tableMenu}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        aria-keyshortcuts={`Shift+F10 ${MOD}+Alt+Enter`}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        <MoreIcon aria-hidden />
      </button>
      <Menu
        open={anchor !== null}
        anchor={anchor}
        label={labels.tableMenu}
        title={labels.table}
        closeLabel={labels.close}
        expandLabel={labels.expand}
        collapseLabel={labels.collapse}
        onClose={(reason) => {
          setAnchor(null);
          // Esc меню отдаёт фокус кнопке «⋯», а она вне порядка Tab: возвращаем
          // каретку в ту же ячейку.
          if (reason === 'escape') {
            editor.commands.focus();
          }
        }}
      >
        <MenuItem onClick={() => run('addRowBefore')}>{labels.tableRowBefore}</MenuItem>
        <MenuItem onClick={() => run('addRowAfter')}>{labels.tableRowAfter}</MenuItem>
        <MenuItem tone="danger" onClick={() => remove('Row')}>
          {labels.tableRowDelete}
        </MenuItem>
        <Separator />
        <MenuItem onClick={() => run('addColumnBefore')}>{labels.tableColumnBefore}</MenuItem>
        <MenuItem onClick={() => run('addColumnAfter')}>{labels.tableColumnAfter}</MenuItem>
        <MenuItem tone="danger" onClick={() => remove('Column')}>
          {labels.tableColumnDelete}
        </MenuItem>
      </Menu>
    </>
  );
};
