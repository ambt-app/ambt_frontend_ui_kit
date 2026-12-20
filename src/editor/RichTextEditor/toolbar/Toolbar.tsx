import {
  AttachIcon,
  BoldIcon,
  BulletListIcon,
  ChecklistIcon,
  CodeBlockIcon,
  CodeIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  OrderedListIcon,
  QuoteIcon,
  StrikeIcon,
  TableIcon,
} from '@ambt-app/icons/react';
import { Menu, MenuItem } from '@ambt-app/ui-kit/react';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { type ComponentType, Fragment, type KeyboardEvent, useRef, useState } from 'react';
import {
  RICH_TEXT_TEXT_STYLES,
  RICH_TEXT_TOOLBAR_GROUPS,
  RICH_TEXT_TOOLBAR_GROUPS_CHAT,
  RICH_TEXT_TOOLBAR_GROUPS_CHAT_COMPACT,
  RICH_TEXT_TOOLBAR_GROUPS_COMPACT,
  type RichTextToolbarAction,
  richTextClassNames,
} from '../../../core/RichText';
import {
  canInsertRichTextTable,
  canRunRichTextToggle,
  insertRichTextTable,
  isRichTextToggle,
  RICH_TEXT_TOGGLES,
  type RichTextToggle,
  resolveRichTextTextStyle,
  runRichTextToggle,
  setRichTextTextStyle,
} from '../commands';
import { RICH_TEXT_DEFAULT_LABELS } from '../context';
import type { RichTextLabels } from '../model/types';

const ICONS: Record<RichTextToolbarAction, ComponentType<{ 'aria-hidden'?: boolean }>> = {
  bold: BoldIcon,
  italic: ItalicIcon,
  strike: StrikeIcon,
  code: CodeIcon,
  bulletList: BulletListIcon,
  orderedList: OrderedListIcon,
  taskList: ChecklistIcon,
  blockquote: QuoteIcon,
  codeBlock: CodeBlockIcon,
  table: TableIcon,
  link: LinkIcon,
  image: ImageIcon,
  file: AttachIcon,
};

export interface ToolbarProps {
  editor: Editor;
  labels: RichTextLabels;
  /** 375: сокращённая панель над клавиатурой, кнопки 44, без стиля текста. */
  compact: boolean;
  /** Окно ссылки открыто — «Ссылка» нажата (WK-12.17). */
  linkOpen: boolean;
  onLink: () => void;
  onInsertImage?: () => void;
  onAttachFile?: () => void;
  /** Селект «Стиль текста»; `false` — без него (узкое поле «Новой задачи», TW-13.39). */
  textStyleMenu?: boolean;
  /**
   * Профиль `chat` (K-64, `WikiToolbar chat="1"`): Ж, К, З, код | ссылка | цитата, списки,
   * без стиля текста, чек-листа, таблицы, картинки и файла.
   */
  chat?: boolean;
  /** «?» в конце панели chat: справка по форматированию (CH-4.10.17); нет — нет и кнопки. */
  help?: { open: boolean; onToggle: () => void };
}

/**
 * Панель инструментов редактора (K-23, WK-12): стиль текста · метки · списки
 * · блоки · ссылка, картинка, файл. Нажатая — подложка --s2. Одна остановка
 * Tab, стрелки и Home/End ходят по кнопкам (APG Toolbar); фокус в поле
 * возвращает сама команда.
 */
export const Toolbar = ({
  editor,
  labels,
  compact,
  linkOpen,
  onLink,
  onInsertImage,
  onAttachFile,
  textStyleMenu = true,
  chat = false,
  help,
}: ToolbarProps) => {
  // На 375 селекта нет и так: заголовки — через «/» и `#`; в чате его нет вовсе.
  const styleMenu = textStyleMenu && !compact && !chat;
  const [styleAnchor, setStyleAnchor] = useState<HTMLElement | null>(null);
  const [stop, setStop] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      style: resolveRichTextTextStyle(current),
      active: Object.fromEntries(
        RICH_TEXT_TOGGLES.map((toggle) => [toggle, current.isActive(toggle)]),
      ) as Record<RichTextToggle, boolean>,
      can: Object.fromEntries(
        RICH_TEXT_TOGGLES.filter((toggle) => toggle !== 'link').map((toggle) => [
          toggle,
          canRunRichTextToggle(current, toggle as Exclude<RichTextToggle, 'link'>),
        ]),
      ) as Record<Exclude<RichTextToggle, 'link'>, boolean>,
      // Ссылкой становится выделение (WK-12.17): без него — только правка готовой.
      canLink: !current.state.selection.empty || current.isActive('link'),
      canTable: canInsertRichTextTable(current),
    }),
  });

  const available = (action: RichTextToolbarAction): boolean =>
    (action !== 'image' || onInsertImage !== undefined) &&
    (action !== 'file' || onAttachFile !== undefined);
  const source: readonly (readonly RichTextToolbarAction[])[] = chat
    ? compact
      ? RICH_TEXT_TOOLBAR_GROUPS_CHAT_COMPACT
      : RICH_TEXT_TOOLBAR_GROUPS_CHAT
    : compact
      ? RICH_TEXT_TOOLBAR_GROUPS_COMPACT
      : RICH_TEXT_TOOLBAR_GROUPS;
  const groups = source.map((group) => group.filter(available)).filter((group) => group.length > 0);
  // 375 с «?»: без разделителей — восемь целей по 44 как раз влезают (CH-4.10.20).
  const separators = !(chat && compact && help);
  const helpTool = chat && help !== undefined;

  const enabled = (action: RichTextToolbarAction): boolean => {
    if (action === 'link') {
      return state.canLink;
    }
    if (action === 'table') {
      return state.canTable;
    }
    if (action === 'image' || action === 'file') {
      return true;
    }
    return state.can[action];
  };

  const press = (action: RichTextToolbarAction): void => {
    if (action === 'link') {
      onLink();
    } else if (action === 'table') {
      insertRichTextTable(editor);
    } else if (action === 'image') {
      onInsertImage?.();
    } else if (action === 'file') {
      onAttachFile?.();
    } else {
      runRichTextToggle(editor, action);
    }
  };

  // APG Toolbar: одна остановка Tab, стрелки ←→ и Home/End.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const items = [...(root.current?.querySelectorAll<HTMLButtonElement>('[data-tool]') ?? [])];
    const from = items.indexOf(event.target as HTMLButtonElement);
    if (from < 0) {
      return;
    }
    const last = items.length - 1;
    const next =
      event.key === 'ArrowRight'
        ? from === last
          ? 0
          : from + 1
        : event.key === 'ArrowLeft'
          ? from === 0
            ? last
            : from - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (next === null) {
      return;
    }
    event.preventDefault();
    setStop(next);
    items[next]?.focus();
  };

  let index = styleMenu ? 1 : 0;
  // Остановка Tab — всегда на одной из кнопок: панель могла сократиться (375),
  // а запомненная кнопка — пропасть.
  const count =
    (styleMenu ? 1 : 0) + groups.reduce((sum, group) => sum + group.length, 0) + (helpTool ? 1 : 0);
  const current = Math.min(stop, count - 1);
  const tabIndex = (at: number): 0 | -1 => (at === current ? 0 : -1);

  return (
    <div
      ref={root}
      role="toolbar"
      aria-label={labels.toolbar}
      className={[
        richTextClassNames.toolbar,
        compact ? richTextClassNames.toolbarCompact : null,
        chat ? richTextClassNames.toolbarChat : null,
      ]
        .filter(Boolean)
        .join(' ')}
      onKeyDown={onKeyDown}
    >
      {styleMenu ? (
        <>
          <button
            type="button"
            data-tool=""
            className={richTextClassNames.toolStyle}
            aria-haspopup="menu"
            aria-expanded={styleAnchor !== null}
            aria-label={`${labels.textStyle}: ${labels.textStyles[state.style]}`}
            tabIndex={tabIndex(0)}
            onFocus={() => setStop(0)}
            onClick={(event) => setStyleAnchor(styleAnchor ? null : event.currentTarget)}
          >
            {labels.textStyles[state.style]}
            <span aria-hidden="true" className={richTextClassNames.toolStyleCaret}>
              ▾
            </span>
          </button>
          <span aria-hidden="true" className={richTextClassNames.toolSeparator} />
        </>
      ) : null}
      {groups.map((group, groupIndex) => (
        <Fragment key={group.join()}>
          {groupIndex > 0 && separators ? (
            <span aria-hidden="true" className={richTextClassNames.toolSeparator} />
          ) : null}
          {group.map((action) => {
            const at = index++;
            const Icon = ICONS[action];
            const pressed = isRichTextToggle(action)
              ? action === 'link'
                ? state.active.link || linkOpen
                : state.active[action]
              : undefined;
            return (
              <button
                key={action}
                type="button"
                data-tool=""
                className={richTextClassNames.tool}
                aria-label={labels.actions[action]}
                aria-pressed={pressed}
                aria-haspopup={action === 'link' ? 'dialog' : undefined}
                // `aria-disabled`, а не `disabled`: погашенная кнопка остаётся в
                // обходе стрелками и может держать остановку Tab (APG Toolbar).
                aria-disabled={enabled(action) ? undefined : true}
                tabIndex={tabIndex(at)}
                onFocus={() => setStop(at)}
                // Кнопка не забирает фокус у поля: выделение остаётся, по нему и
                // работает команда.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (enabled(action)) {
                    press(action);
                  }
                }}
              >
                <Icon aria-hidden />
              </button>
            );
          })}
        </Fragment>
      ))}
      {helpTool && help ? (
        <>
          {separators ? (
            <span aria-hidden="true" className={richTextClassNames.toolSeparator} />
          ) : null}
          <button
            type="button"
            data-tool=""
            className={[richTextClassNames.tool, richTextClassNames.toolHelp].join(' ')}
            aria-label={labels.formattingHelp ?? RICH_TEXT_DEFAULT_LABELS.formattingHelp}
            aria-pressed={help.open}
            aria-keyshortcuts="Meta+/ Control+/"
            tabIndex={tabIndex(index)}
            onFocus={() => setStop(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={help.onToggle}
          >
            <span aria-hidden="true">?</span>
          </button>
        </>
      ) : null}
      <Menu
        open={styleAnchor !== null}
        anchor={styleAnchor}
        label={labels.textStyle}
        variant="toolbar"
        onClose={() => setStyleAnchor(null)}
      >
        {RICH_TEXT_TEXT_STYLES.map((style) => (
          <MenuItem
            key={style}
            onClick={() => {
              setStyleAnchor(null);
              setRichTextTextStyle(editor, style);
            }}
          >
            {labels.textStyles[style]}
          </MenuItem>
        ))}
      </Menu>
    </div>
  );
};
