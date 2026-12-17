import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { richTextClassNames } from '../../../core/RichText';

/** Зазор панельки от выделения и от края окна — как у поповеров кита. */
const GAP = 8;
const MARGIN = 12;

export interface SelectionToolbarProps {
  editor: Editor;
  /** Панелька показывается, только пока поле в фокусе (в нём и в его окнах). */
  focused: boolean;
  /** Панель инструментов — её рисует `Toolbar`. */
  children: ReactNode;
}

/**
 * Панелька над выделением (K-64, CH-4.10.6…4.10.8): та же панель, но всплывает над
 * выделенным текстом, пока оно есть и поле в фокусе; нет выделения — нет панельки.
 * Стоит по центру над началом и концом выделения, у краёв окна сдвигается внутрь, а если
 * сверху не хватает места, ложится под выделение. Фокус остаётся в поле: кнопки панели
 * не забирают его.
 */
export const SelectionToolbar = ({ editor, focused, children }: SelectionToolbarProps) => {
  const panel = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' });
  // Прокрутка поля или окна и смена размера двигают текст без смены выделения.
  const [, setTick] = useState(0);

  const { from, to } = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      from: current.state.selection.from,
      to: current.state.selection.to,
    }),
  });
  const shown = focused && from !== to;

  useEffect(() => {
    if (!shown) {
      return;
    }
    const move = (): void => setTick((tick) => tick + 1);
    window.addEventListener('resize', move);
    // Захват: прокручивается и само поле (8 строк), а `scroll` не всплывает.
    window.addEventListener('scroll', move, true);
    return () => {
      window.removeEventListener('resize', move);
      window.removeEventListener('scroll', move, true);
    };
  }, [shown]);

  // Меряется после каждой отрисовки, а ставится только новое — иначе она шла бы по кругу.
  useLayoutEffect(() => {
    let next: CSSProperties = { visibility: 'hidden' };
    if (shown && !editor.isDestroyed) {
      try {
        const start = editor.view.coordsAtPos(from);
        const end = editor.view.coordsAtPos(to);
        const width = panel.current?.offsetWidth ?? 0;
        const height = panel.current?.offsetHeight ?? 0;
        const top = Math.min(start.top, end.top);
        const center = (start.left + end.right) / 2;
        const above = top - GAP - height >= MARGIN;
        next = {
          left: Math.max(MARGIN, Math.min(center - width / 2, window.innerWidth - MARGIN - width)),
          top: above ? top - GAP - height : Math.max(start.bottom, end.bottom) + GAP,
        };
      } catch {
        // Координат нет (позиция вне документа) — панелька скрыта до следующей отрисовки.
      }
    }
    setStyle((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
  });

  return shown ? (
    <div ref={panel} className={richTextClassNames.toolbarBubble} style={style}>
      {children}
    </div>
  ) : null;
};
