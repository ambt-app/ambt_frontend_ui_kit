import { MoreIcon } from '@ambt-app/icons/react';
import { Menu, MenuItem, Separator } from '@ambt-app/ui-kit/react';
import type { Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { useEditorState } from '@tiptap/react';
import { type CSSProperties, type RefObject, useLayoutEffect, useState } from 'react';
import { richTextClassNames } from '../../../core/RichText';
import type { RichTextLabels } from '../model/types';

/** Таблица вокруг каретки. */
const tableAround = (editor: Editor): PMNode | null => {
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if ($from.node(depth).type.name === 'table') {
      return $from.node(depth);
    }
  }
  return null;
};

export interface CellMenuProps {
  editor: Editor;
  labels: RichTextLabels;
  /** Корень редактора: от него считаются координаты кнопки. */
  root: RefObject<HTMLDivElement | null>;
}

/**
 * «⋯» ячейки таблицы (WK-15.6, `MenuPanel` `wiki-cell`): кнопка в углу ячейки
 * с кареткой, меню «Таблица» — строка выше и ниже, удалить строку · столбец
 * слева и справа, удалить столбец. Первая строка остаётся заголовками — это
 * держит плагин таблицы, что бы ни сделала команда. Последняя строка или
 * столбец удаляют таблицу целиком.
 */
export const CellMenu = ({ editor, labels, root }: CellMenuProps) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [style, setStyle] = useState<CSSProperties | null>(null);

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

  // Последняя строка или столбец — удаляется таблица. Считаем сами:
  // `can().deleteRow()` prosemirror-tables без `dispatch` всегда `true`.
  const remove = (what: 'Row' | 'Column') => {
    setAnchor(null);
    const table = tableAround(editor);
    const rows = table?.childCount ?? 0;
    const columns = table?.firstChild?.childCount ?? 0;
    const last = what === 'Row' ? rows <= 1 : columns <= 1;
    const chain = editor.chain().focus();
    if (last) {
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
        type="button"
        className={richTextClassNames.cellMenu}
        style={style}
        aria-label={labels.tableMenu}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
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
        onClose={() => setAnchor(null)}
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
