import { Banner, MentionSuggest, type MentionSuggestHandle } from '@ambt-app/ui-kit/react';
import { EditorContent, useEditor } from '@tiptap/react';
import {
  type CSSProperties,
  type FC,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  checkRichTextDocument,
  filterRichTextSlashBlocks,
  nextRichTextSlashIndex,
  type RichTextJSON,
  type RichTextSlashBlock,
  type RichTextSlashBlockSpec,
  resolveRichTextView,
  richTextClassNames,
} from '../../core/RichText';
import { useSheetPresentation } from '../../react/shared/useSheetPresentation';
import { canRunRichTextSlashBlock, runRichTextSlashBlock } from './commands';
import { mergeRichTextLabels, RichTextContext, type RichTextContextValue } from './context';
import {
  createRichTextExtensions,
  type RichTextMentionBridge,
  type RichTextSlashBridge,
} from './extensions';
import type { RichTextMentionProps } from './extensions/mention';
import type { RichTextSlashProps } from './extensions/slash';
import { LinkDialog } from './link/LinkDialog';
import type { RichTextEditorProps } from './model/types';
import { SlashMenu } from './slash/SlashMenu';
import { ShortcutsHint } from './toolbar/ShortcutsHint';
import { Toolbar } from './toolbar/Toolbar';
import { useKeyboardInset } from './useKeyboardInset';

type MentionState = Pick<RichTextMentionProps, 'clientRect' | 'command'>;
type SlashState = Pick<RichTextSlashProps, 'clientRect' | 'range' | 'query'>;

/** Высота сокращённой панели на 375: кнопки 44 и поля 2 (WikiToolbar, `mobile`). */
const COMPACT_TOOLBAR = 48;

/**
 * Оформленный текст вики (K-23, K-24, K-29; ADR-067, решения 6 и 7): TipTap 3 в
 * подпути `./editor`, только React. Чтение — тот же компонент с
 * `editable={false}`: без панели, меню «/» и подсказок.
 *
 * Документ вне схемы (`enableContentCheck`) не обрезается молча: TipTap
 * открывает пустой документ, поэтому правка выключается, `onChange` молчит —
 * иначе пустой документ записался бы поверх настоящего — и над полем сбой.
 *
 * Кит не ходит в API: имена людей, сводки задач, адреса картинок, выдачу
 * упоминаний, выбор картинки и файла передаёт потребитель.
 */
export const RichTextEditor: FC<RichTextEditorProps> = ({
  content,
  label,
  editable = true,
  onChange,
  errorTitle = 'Could not open the document',
  errorText = 'It contains blocks this version cannot show. Nothing was changed.',
  resolvePerson,
  resolveTask,
  resolveImage,
  onOpenImage,
  onMentionQuery,
  mentionOptions = [],
  mentionStatus,
  presentation = 'auto',
  shortcutsHint = false,
  onHideShortcutsHint,
  onInsertImage,
  onAttachFile,
  labels: labelsProp,
  className,
  ...rest
}) => {
  const [invalid, setInvalid] = useState(false);
  const [mention, setMention] = useState<MentionState | null>(null);
  const [slash, setSlash] = useState<SlashState | null>(null);
  const [slashActive, setSlashActive] = useState(0);
  const [link, setLink] = useState<{ current: string | null } | null>(null);
  const [linkAnchor, setLinkAnchor] = useState<HTMLSpanElement | null>(null);
  const [linkStyle, setLinkStyle] = useState<CSSProperties>({});
  const suggest = useRef<MentionSuggestHandle>(null);
  const openLinkRef = useRef<() => void>(() => undefined);
  const root = useRef<HTMLDivElement>(null);
  const slashId = useId();
  const view = resolveRichTextView({ editable, invalid, className });
  const compact = useSheetPresentation(presentation) === 'sheet';
  const keyboard = useKeyboardInset(view.editable && compact);
  const labels = useMemo(() => mergeRichTextLabels(labelsProp), [labelsProp]);

  const latest = useRef({
    onChange,
    onMentionQuery,
    invalid,
    slash,
    slashBlocks: [] as RichTextSlashBlockSpec[],
    slashActive,
    labels,
    onInsertImage,
    onAttachFile,
  });
  latest.current = {
    onChange,
    onMentionQuery,
    invalid,
    slash,
    slashBlocks: latest.current.slashBlocks,
    slashActive,
    labels,
    onInsertImage,
    onAttachFile,
  };

  // Подсказки TipTap живут в плагинах, их состояние — здесь.
  const mentionBridge = useRef<RichTextMentionBridge | null>(null);
  mentionBridge.current = {
    start: ({ clientRect, command, query }) => {
      setMention({ clientRect, command });
      latest.current.onMentionQuery?.(query);
    },
    update: ({ clientRect, command, query }) => {
      setMention({ clientRect, command });
      latest.current.onMentionQuery?.(query);
    },
    exit: () => {
      setMention(null);
      latest.current.onMentionQuery?.(null);
    },
    keyDown: (event) => suggest.current?.onKeyDown(event) ?? false,
  };

  const selectSlash = (block: RichTextSlashBlock): void => {
    const state = latest.current.slash;
    if (editor && state) {
      runRichTextSlashBlock(editor, block, state.range, latest.current);
    }
  };

  const slashBridge = useRef<RichTextSlashBridge | null>(null);
  slashBridge.current = {
    start: ({ clientRect, range, query }) => {
      setSlash({ clientRect, range, query });
      setSlashActive(0);
    },
    update: ({ clientRect, range, query }) => {
      setSlash({ clientRect, range, query });
      setSlashActive(0);
    },
    exit: () => setSlash(null),
    keyDown: (event) => {
      const { slashBlocks: blocks, slashActive: active } = latest.current;
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) {
        return false;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        setSlashActive(nextRichTextSlashIndex(blocks.length, active, event.key));
        return true;
      }
      if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) {
        const block = blocks[active];
        if (!block) {
          return false;
        }
        event.preventDefault();
        selectSlash(block.id);
        return true;
      }
      return false;
    },
  };

  const extensions = useMemo(
    () =>
      createRichTextExtensions({
        mention: mentionBridge,
        slash: slashBridge,
        placeholder: () => latest.current.labels.placeholder,
      }),
    [],
  );

  const editor = useEditor({
    extensions,
    content,
    editable: view.editable,
    enableContentCheck: true,
    onContentError: () => setInvalid(true),
    // `enableContentCheck` ловит только чужие узлы и метки. Атрибуты (адрес
    // ссылки, id упоминания, уровень заголовка) сверяются с белым списком
    // решения 6 целиком: документ с нарушением — тот же сбой без правки.
    onCreate: ({ editor: created }) => {
      if (checkRichTextDocument(created.getJSON() as RichTextJSON).length > 0) {
        setInvalid(true);
      }
    },
    editorProps: {
      attributes: {
        class: view.contentClassName,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
      },
      // ⌘K / Ctrl+K — окно ссылки, как в панели. Свойства редактора
      // запоминаются при создании, поэтому вызов — через ref на свежую функцию.
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          openLinkRef.current();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: current, transaction }) => {
      if (latest.current.invalid || !transaction.docChanged) {
        return;
      }
      latest.current.onChange?.(current.getJSON());
    },
  });

  const slashBlocks = useMemo(
    () =>
      slash === null
        ? []
        : filterRichTextSlashBlocks({
            query: slash.query,
            labels: labels.blocks,
            compact,
            available: (id) =>
              (id !== 'image' || onInsertImage !== undefined) &&
              (id !== 'file' || onAttachFile !== undefined) &&
              (editor === null || canRunRichTextSlashBlock(editor, id)),
          }),
    // Где каретка — читается через editor, а меняется вместе с `slash`.
    [slash, labels, compact, onInsertImage, onAttachFile, editor],
  );

  latest.current.slashBlocks = slashBlocks;

  useEffect(() => {
    editor?.setEditable(view.editable, false);
  }, [editor, view.editable]);

  // Клавиатура выехала или ушла — каретку возвращаем в видимую часть над панелью.
  useEffect(() => {
    if (editor && !editor.isDestroyed && editor.isFocused && keyboard > 0) {
      editor.commands.scrollIntoView();
    }
  }, [editor, keyboard]);

  // Меню «/» — всплывающий список по APG: поле называет активный пункт.
  const slashOpen = view.editable && slash !== null;
  const slashOption = slashOpen ? slashBlocks[slashActive] : undefined;
  useLayoutEffect(() => {
    const dom = editor?.view.dom;
    if (!dom || !slashOpen) {
      return;
    }
    dom.setAttribute('aria-controls', slashId);
    if (slashOption) {
      dom.setAttribute('aria-activedescendant', `${slashId}-${slashOption.id}`);
    } else {
      dom.removeAttribute('aria-activedescendant');
    }
    return () => {
      dom.removeAttribute('aria-controls');
      dom.removeAttribute('aria-activedescendant');
    };
  }, [editor, slashOpen, slashOption, slashId]);

  /** Окно ссылки — у выделения: невидимый якорь на его месте. */
  const openLink = (): void => {
    if (!editor || !root.current) {
      return;
    }
    const { from, to, empty } = editor.state.selection;
    const href = editor.getAttributes('link').href;
    const current = typeof href === 'string' ? href : null;
    if (empty && current === null) {
      return;
    }
    const start = editor.view.coordsAtPos(from);
    const end = editor.view.coordsAtPos(to);
    const box = root.current.getBoundingClientRect();
    setLinkStyle({
      left: start.left - box.left,
      top: start.top - box.top,
      width: Math.max(1, end.right - start.left),
      height: Math.max(1, end.bottom - start.top),
    });
    setLink({ current });
  };
  openLinkRef.current = openLink;

  const context = useMemo<RichTextContextValue>(
    () => ({ resolvePerson, resolveTask, resolveImage, onOpenImage, labels }),
    [resolvePerson, resolveTask, resolveImage, onOpenImage, labels],
  );

  const mentionAnchor = useMemo(
    () =>
      editor && mention
        ? { element: editor.view.dom, getRect: () => mention.clientRect?.() ?? null }
        : null,
    [editor, mention],
  );

  const toolbar =
    editor && view.editable ? (
      <Toolbar
        editor={editor}
        labels={labels}
        compact={compact}
        linkOpen={link !== null}
        onLink={openLink}
        onInsertImage={onInsertImage}
        onAttachFile={onAttachFile}
      />
    ) : null;

  return (
    <RichTextContext.Provider value={context}>
      <div
        {...rest}
        ref={root}
        className={[
          view.rootClassName,
          view.editable && compact ? richTextClassNames.rootCompact : null,
        ]
          .filter(Boolean)
          .join(' ')}
        // На 375 снизу держится место под панелью и клавиатурой: на iOS окно
        // раскладки с клавиатурой не сжимается, и без него панель закрыла бы
        // строку с кареткой.
        style={
          view.editable && compact
            ? { ...rest.style, paddingBottom: keyboard + COMPACT_TOOLBAR }
            : rest.style
        }
      >
        {view.showError ? (
          <Banner className={view.errorClassName} tone="danger" title={errorTitle}>
            {errorText}
          </Banner>
        ) : null}
        {toolbar && !compact ? (
          <div className={richTextClassNames.toolbarBar}>{toolbar}</div>
        ) : null}
        {toolbar && !compact && shortcutsHint ? (
          <ShortcutsHint labels={labels} onHide={onHideShortcutsHint} />
        ) : null}
        <EditorContent editor={editor} />
        {toolbar && compact ? (
          <div className={richTextClassNames.toolbarDock} style={{ bottom: keyboard }}>
            {toolbar}
          </div>
        ) : null}
        {view.editable ? (
          <MentionSuggest
            ref={suggest}
            open={mention !== null}
            anchor={mentionAnchor}
            options={mentionOptions}
            status={mentionStatus}
            label={labels.mentionList}
            emptyText={labels.mentionEmpty}
            loadingText={labels.mentionLoading}
            errorText={labels.mentionError}
            onSelect={(option) => mention?.command({ id: option.value })}
            onClose={() => setMention(null)}
          />
        ) : null}
        {slashOpen && slash ? (
          <SlashMenu
            id={slashId}
            blocks={slashBlocks}
            active={slashActive}
            labels={labels}
            getRect={() => slash.clientRect?.() ?? null}
            compact={compact}
            bottom={keyboard + COMPACT_TOOLBAR}
            onSelect={selectSlash}
            onHover={setSlashActive}
          />
        ) : null}
        <span ref={setLinkAnchor} className={richTextClassNames.linkAnchor} style={linkStyle} />
        {editor && link ? (
          <LinkDialog
            editor={editor}
            anchor={linkAnchor}
            current={link.current}
            labels={labels}
            presentation={presentation}
            sheet={compact}
            onClose={() => setLink(null)}
          />
        ) : null}
      </div>
    </RichTextContext.Provider>
  );
};
