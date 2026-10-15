import {
  AttachIcon,
  BulletListIcon,
  ChecklistIcon,
  CodeBlockIcon,
  DividerIcon,
  ImageIcon,
  OrderedListIcon,
  QuoteIcon,
  TableIcon,
} from '@ambt-app/icons/react';
import { type ComponentType, type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import {
  type RichTextSlashBlock,
  type RichTextSlashBlockSpec,
  richTextClassNames,
} from '../../../core/RichText';
import type { RichTextLabels } from '../model/types';

const GLYPHS: Partial<Record<RichTextSlashBlock, string>> = {
  heading1: 'H1',
  heading2: 'H2',
  heading3: 'H3',
};

const ICONS: Partial<Record<RichTextSlashBlock, ComponentType<{ 'aria-hidden'?: boolean }>>> = {
  bulletList: BulletListIcon,
  orderedList: OrderedListIcon,
  taskList: ChecklistIcon,
  table: TableIcon,
  codeBlock: CodeBlockIcon,
  blockquote: QuoteIcon,
  horizontalRule: DividerIcon,
  image: ImageIcon,
  file: AttachIcon,
};

/** Зазор панели от строки и от края окна — как у поповеров кита. */
const GAP = 6;
const MARGIN = 12;

export interface SlashMenuProps {
  id: string;
  blocks: readonly RichTextSlashBlockSpec[];
  active: number;
  labels: RichTextLabels;
  /** Место «/» в окне; `null` — ещё не известно, панель скрыта. */
  getRect: () => DOMRect | null;
  /** 375: лист во всю ширину над панелью и клавиатурой. */
  compact: boolean;
  /** Отступ снизу у листа: клавиатура и сокращённая панель. */
  bottom: number;
  onSelect: (block: RichTextSlashBlock) => void;
  onHover: (index: number) => void;
}

/**
 * Меню «/» (K-24, WK-13.1…13.3): «Блоки», двенадцать пунктов с сокращением
 * справа, «Нет такого блока». Фокус остаётся в поле: ↑ ↓ ведут выбор (поле
 * называет его `aria-activedescendant`), Enter вставляет, Esc закрывает.
 */
export const SlashMenu = ({
  id,
  blocks,
  active,
  labels,
  getRect,
  compact,
  bottom,
  onSelect,
  onHover,
}: SlashMenuProps) => {
  const panel = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' });

  // От 768 — у строки «/»: под ней, а если снизу тесно — над ней. Меряется
  // после каждой отрисовки (выдача меняет высоту), а ставится только новое —
  // иначе отрисовка шла бы по кругу.
  useLayoutEffect(() => {
    const rect = compact ? null : getRect();
    const height = panel.current?.offsetHeight ?? 0;
    const width = panel.current?.offsetWidth ?? 0;
    const below = rect !== null && rect.bottom + GAP + height <= window.innerHeight - MARGIN;
    const next: CSSProperties = compact
      ? { bottom }
      : rect === null
        ? { visibility: 'hidden' }
        : {
            left: Math.max(MARGIN, Math.min(rect.left, window.innerWidth - MARGIN - width)),
            top: below ? rect.bottom + GAP : Math.max(MARGIN, rect.top - GAP - height),
          };
    setStyle((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
  });

  return (
    <div
      ref={panel}
      className={[richTextClassNames.slash, compact ? richTextClassNames.slashSheet : null]
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      {/* На 375 подписи «Блоки» нет: имя у списка (WK-13.4). */}
      {compact ? null : (
        <span className={richTextClassNames.slashTitle} aria-hidden="true">
          {labels.blocksTitle}
        </span>
      )}
      <div id={id} role="listbox" aria-label={labels.blocksTitle}>
        {blocks.map((block, index) => {
          const Icon = ICONS[block.id];
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/useFocusableInteractive: фокус остаётся в поле, пункт называет aria-activedescendant, выбирают Enter в поле (APG combobox)
            <div
              key={block.id}
              id={`${id}-${block.id}`}
              role="option"
              aria-selected={index === active}
              className={richTextClassNames.slashOption}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => onHover(index)}
              onClick={() => onSelect(block.id)}
            >
              <span className={richTextClassNames.slashGlyph} aria-hidden="true">
                {Icon ? <Icon aria-hidden /> : GLYPHS[block.id]}
              </span>
              <span className={richTextClassNames.slashLabel}>{labels.blocks[block.id]}</span>
              {/* Сокращения Markdown на 375 не показываем: их не набрать пальцем. */}
              {block.shortcut && !compact ? (
                <span className={richTextClassNames.slashShortcut} aria-hidden="true">
                  {block.shortcut}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
      {blocks.length === 0 ? (
        <span className={richTextClassNames.slashEmpty} role="status">
          {labels.blocksEmpty}
        </span>
      ) : null}
    </div>
  );
};
