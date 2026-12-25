import { Banner, MentionSuggest, type MentionSuggestHandle } from '@ambt-app/ui-kit/react';
import type { EditorState } from '@tiptap/pm/state';
import { EditorContent, useEditor } from '@tiptap/react';
import { exitSuggestion } from '@tiptap/suggestion';
import {
  type ChangeEvent,
  type CSSProperties,
  type FC,
  type FocusEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { MENTION_WIKI_WIDTH } from '../../core/MentionSuggest';
import {
  checkRichTextDocument,
  filterRichTextSlashBlocks,
  isRichTextImageFile,
  nextRichTextSlashIndex,
  RICH_TEXT_IMAGE_TYPES,
  type RichTextJSON,
  type RichTextSlashBlock,
  type RichTextSlashBlockSpec,
  resolveRichTextView,
  richTextClassNames,
  richTextLength,
  richTextProjection,
} from '../../core/RichText';
import { useSheetPresentation } from '../../react/shared/useSheetPresentation';
import { canRunRichTextSlashBlock, runRichTextSlashBlock } from './commands';
import { mergeRichTextLabels, RichTextContext, type RichTextContextValue } from './context';
import {
  createRichTextExtensions,
  type RichTextMentionBridge,
  type RichTextPageSuggestBridge,
  type RichTextSlashBridge,
} from './extensions';
import { RICH_TEXT_MENTION_KEY, type RichTextMentionProps } from './extensions/mention';
import type { RichTextPageSuggestProps } from './extensions/pageSuggest';
import type { RichTextSlashProps } from './extensions/slash';
import {
  addRichTextUpload,
  findRichTextUpload,
  finishRichTextUpload,
  removeRichTextUpload,
  resolveRichTextDropPos,
  resolveRichTextUploadPos,
} from './extensions/uploads';
import { LinkDialog } from './link/LinkDialog';
import type { RichTextEditorProps } from './model/types';
import { SlashMenu } from './slash/SlashMenu';
import { CellMenu } from './table/CellMenu';
import { SelectionToolbar } from './toolbar/SelectionToolbar';
import { ShortcutsHint } from './toolbar/ShortcutsHint';
import { readVisibleSelectionRect } from './toolbar/selectionRect';
import { Toolbar } from './toolbar/Toolbar';
import { useKeyboardInset } from './useKeyboardInset';
import { type RichTextUpload, UploadView } from './views/UploadView';

/** В буфере есть текст — HTML или простой: вставка текста, а не файла. */
const hasClipboardText = (data: DataTransfer | null): boolean =>
  Boolean(data?.getData('text/html') || data?.getData('text/plain'));

/**
 * Брошенные, вставленные или выбранные файлы: растровые картинки (png, jpeg,
 * gif, webp) — в текст, если их есть кому грузить (`uploadImage`), остальное, в
 * том числе SVG и HEIC, — во «Вложения» через `onDropFiles` (WK-10; ADR-068,
 * решение 8; ADR-090, решение 7).
 */
const splitDroppedFiles = (
  source: { files: FileList | null } | null,
  canUpload: boolean,
): { images: File[]; others: File[] } => {
  const images: File[] = [];
  const others: File[] = [];
  for (const file of Array.from(source?.files ?? [])) {
    (canUpload && isRichTextImageFile(file) ? images : others).push(file);
  }
  return { images, others };
};

/** Блоки, где ↵ остаётся переносом даже в чате: пункт списка и блок кода (отправка — ⌘/Ctrl+↵). */
const KEEPS_ENTER = new Set(['listItem', 'taskItem', 'codeBlock']);

const enterBelongsToBlock = (state: EditorState): boolean => {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    if (KEEPS_ENTER.has($from.node(depth).type.name)) {
      return true;
    }
  }
  return false;
};

type MentionState = Pick<RichTextMentionProps, 'clientRect' | 'command' | 'query'>;
type PageState = Pick<RichTextPageSuggestProps, 'clientRect' | 'command' | 'query'>;
type SlashState = Pick<RichTextSlashProps, 'clientRect' | 'range' | 'query'>;

/** Высота сокращённой панели на 375: кнопки 44 и поля 2 (WikiToolbar, `mobile`). */
const COMPACT_TOOLBAR = 48;

/**
 * Оформленный текст вики (K-23, K-24, K-29; ADR-067, решения 6 и 7): TipTap 3 в
 * подпути `./editor`, только React. Чтение — тот же компонент с
 * `editable={false}`: без панели, меню «/» и подсказок. Поля трекера —
 * `profile="tracker"` (K-57; ADR-078, решения 2 и 9).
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
  profile: profileProp = 'wiki',
  overLimit = false,
  counterShown = false,
  toolbarContainer,
  mentionContainer,
  textStyleMenu = true,
  onSubmit,
  helpOpen = false,
  onHelp,
  onTextLength,
  onChange,
  errorTitle = 'Could not open the document',
  errorText = 'It contains blocks this version cannot show. Nothing was changed.',
  resolvePerson,
  resolveDepartment,
  onOpenDepartment,
  resolveTask,
  resolvePage,
  resolveMessage,
  resolveImage,
  onOpenImage,
  onOpenPerson,
  linksWhileEditing = false,
  entityLinkOrigin,
  onMentionQuery,
  mentionOptions = [],
  mentionStatus,
  mentionGrouped = false,
  onPageQuery,
  pageOptions = [],
  pageStatus,
  pageNote,
  presentation = 'auto',
  shortcutsHint = false,
  onHideShortcutsHint,
  uploadImage,
  onAttachFile,
  onDropFiles,
  emptyHints,
  labels: labelsProp,
  className,
  ...rest
}) => {
  const [invalid, setInvalid] = useState(false);
  const [mention, setMention] = useState<MentionState | null>(null);
  const [page, setPage] = useState<PageState | null>(null);
  // Схема собирается при монтировании: профиль дальше не меняется.
  const [profile] = useState(profileProp);
  const [slash, setSlash] = useState<SlashState | null>(null);
  const [slashActive, setSlashActive] = useState(0);
  const [link, setLink] = useState<{ current: string | null } | null>(null);
  const [linkAnchor, setLinkAnchor] = useState<HTMLSpanElement | null>(null);
  const [linkStyle, setLinkStyle] = useState<CSSProperties>({});
  const suggest = useRef<MentionSuggestHandle>(null);
  const pageSuggest = useRef<MentionSuggestHandle>(null);
  const openLinkRef = useRef<() => void>(() => undefined);
  const root = useRef<HTMLDivElement>(null);
  const slashId = useId();
  const view = resolveRichTextView({
    editable,
    invalid,
    className,
    profile,
    overLimit,
    counterShown,
  });
  const compact = useSheetPresentation(presentation) === 'sheet';
  const keyboard = useKeyboardInset(view.editable && compact);
  /** Фокус внутри поля: в тексте, на панели или в его окнах (порталы — по дереву React). */
  const [focused, setFocused] = useState(false);
  /**
   * 375: сокращённая панель стыкуется над клавиатурой, только пока в поле печатают
   * (кадр TaskText `kb`). Без клавиатуры — узкое окно на компьютере, клавиатура
   * убрана, фокус ушёл — панель стоит в потоке над полем (кадр TaskText `field`):
   * прижатая к низу окна, она легла бы на подвал шторки или модалки потребителя
   * и закрыла бы «Сохранить» и «Создать» (AMBT-319). Подвал, прижатый к низу
   * окна раскладки, с выехавшей клавиатурой уходит под неё, и панель над
   * клавиатурой его не задевает.
   */
  // Чат (K-64): панель 375 стоит в нижнем блоке потребителя всегда (CH-4.10.9), над
  // клавиатурой её не стыкуют.
  const chat = profile === 'chat';
  const docked = view.editable && compact && !chat && focused && keyboard > 0;
  /** Высота сокращённой панели над клавиатурой; без стыковки — 0. */
  const dockBottom = docked ? COMPACT_TOOLBAR : 0;
  /**
   * Низ листа подсказок («@», «[[») на 375: над сокращённой панелью и клавиатурой, плоским листом
   * (WK-14.6, строки 52). У чата панели-дока нет, и его кадры (CH-8.1.6, CH-8.1.9) — обычная панель
   * во всю ширину поля над ним со строками 44, а не лист у низа окна (AMBT-707).
   */
  const sheetBottom = compact && !chat ? keyboard + dockBottom : undefined;
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState<RichTextUpload[]>([]);
  const uploadElements = useRef(new Map<string, HTMLElement>());
  const uploadControllers = useRef(new Map<string, AbortController>());
  // Картинки грузятся только с компьютера (WK-12.10): на 375 выбора нет — и в
  // вики, и в полях трекера (ADR-090, решение 7).
  // В чате картинок и файлов в тексте нет: вложения — скрепкой потребителя.
  const canUpload = uploadImage !== undefined && !compact && !chat;
  const attachFile = chat ? undefined : onAttachFile;
  const dropFiles = chat ? undefined : onDropFiles;
  const onInsertImage = canUpload ? () => fileInput.current?.click() : undefined;
  const uploadSeq = useRef(0);
  /** Узел места загрузки: декорация ProseMirror, React рисует в него порталом. */
  const uploadsBridge = useRef({
    element: (id: string): HTMLElement => {
      let element = uploadElements.current.get(id);
      if (!element) {
        element = document.createElement('div');
        uploadElements.current.set(id, element);
      }
      return element;
    },
  });
  /** 375: таблица только читается, под ней — строка-замок (WK-12.10). */
  const tableLock = useRef<string | null>(null);
  /** Shift+F10 / Mod-Alt-Enter в ячейке — меню ячейки; открывает его `CellMenu`. */
  const cellMenu = useRef<(() => boolean) | null>(null);
  const labels = useMemo(() => mergeRichTextLabels(labelsProp), [labelsProp]);

  const latest = useRef({
    uploadImage,
    canUpload,
    onChange,
    onMentionQuery,
    onPageQuery,
    onSubmit,
    onHelp,
    helpOpen,
    chat,
    suggestOpen: false,
    onTextLength,
    invalid,
    slash,
    slashBlocks: [] as RichTextSlashBlockSpec[],
    slashActive,
    labels,
    onInsertImage,
    onAttachFile: attachFile,
    onDropFiles: dropFiles,
    emptyHints,
    entityLinkOrigin,
    resolvePerson,
    resolveDepartment,
    resolveImage,
  });
  latest.current = {
    uploadImage,
    canUpload,
    onChange,
    onMentionQuery,
    onPageQuery,
    onSubmit,
    onHelp,
    helpOpen,
    chat,
    // Открытая подсказка забирает ↵ и Esc себе: плагины TipTap идут после свойств редактора.
    suggestOpen: mention !== null || page !== null || slash !== null,
    onTextLength,
    invalid,
    slash,
    slashBlocks: latest.current.slashBlocks,
    slashActive,
    labels,
    onInsertImage,
    onAttachFile: attachFile,
    onDropFiles: dropFiles,
    emptyHints,
    entityLinkOrigin,
    resolvePerson,
    resolveDepartment,
    resolveImage,
  };

  // Подсказки TipTap живут в плагинах, их состояние — здесь.
  const mentionBridge = useRef<RichTextMentionBridge | null>(null);
  mentionBridge.current = {
    start: ({ clientRect, command, query }) => {
      setMention({ clientRect, command, query });
      latest.current.onMentionQuery?.(query);
    },
    update: ({ clientRect, command, query }) => {
      setMention({ clientRect, command, query });
      latest.current.onMentionQuery?.(query);
    },
    exit: () => {
      setMention(null);
      latest.current.onMentionQuery?.(null);
    },
    keyDown: (event) => suggest.current?.onKeyDown(event) ?? false,
  };

  const pageBridge = useRef<RichTextPageSuggestBridge | null>(null);
  pageBridge.current = {
    start: ({ clientRect, command, query }) => {
      setPage({ clientRect, command, query });
      latest.current.onPageQuery?.(query);
    },
    update: ({ clientRect, command, query }) => {
      setPage({ clientRect, command, query });
      latest.current.onPageQuery?.(query);
    },
    exit: () => {
      setPage(null);
      latest.current.onPageQuery?.(null);
    },
    keyDown: (event) => pageSuggest.current?.onKeyDown(event) ?? false,
  };

  /** Длина проекции трекера — потребителю, если он спросил (ADR-078, решение 5). */
  const reportLength = (document: RichTextJSON): void => {
    latest.current.onTextLength?.(richTextLength(richTextProjection(document)));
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
        profile,
        mention: mentionBridge,
        pages: pageBridge,
        pageSuggest: () => latest.current.onPageQuery !== undefined,
        slash: slashBridge,
        placeholder: () => latest.current.labels.placeholder,
        emptyHints: () => latest.current.emptyHints ?? {},
        codeBlockLabel: () => latest.current.labels.actions.codeBlock,
        uploads: uploadsBridge,
        canDropFiles: () => latest.current.canUpload,
        tableLock,
        cellMenu,
        entityLinkOrigin: () => latest.current.entityLinkOrigin,
        knowsPerson: (id) => latest.current.resolvePerson?.(id) != null,
        knowsDepartment: (id) => latest.current.resolveDepartment?.(id) != null,
        knowsAttachment: (id) => latest.current.resolveImage?.(id) != null,
      }),
    // `profile` — из `useState` и не меняется: схема собирается один раз.
    [profile],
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
      const document = created.getJSON() as RichTextJSON;
      if (checkRichTextDocument(document, { profile }).length > 0) {
        setInvalid(true);
        return;
      }
      reportLength(document);
    },
    editorProps: {
      attributes: {
        class: view.contentClassName,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        // Как класс: только поле набора чата в правке — не просмотр и не документ вне схемы.
        ...(overLimit && profile === 'chat' && view.editable ? { 'aria-invalid': 'true' } : {}),
      },
      // 375: низ видимой части — над панелью, а не над клавиатурой. ProseMirror
      // докручивает каретку, только когда она вышла за край (запас 5px), и
      // строка прямо над клавиатурой оставалась бы под панелью. `useEditor`
      // передаёт свойства редактору на каждой отрисовке — смена вида доходит.
      scrollThreshold: { top: 0, right: 0, bottom: dockBottom, left: 0 },
      scrollMargin: { top: 5, right: 5, bottom: dockBottom + 5, left: 5 },
      // ⌘K / Ctrl+K — окно ссылки, как в панели. Свойства редактора
      // запоминаются при создании, поэтому вызов — через ref на свежую функцию.
      // Картинка перетаскиванием и из буфера (WK-15): файл грузит потребитель,
      // в тексте пока — место загрузки. Прочие файлы — во «Вложения» страницы
      // через `onDropFiles` (WK-10, AMBT-118): раньше они молча пропадали. Свои
      // узлы при переносе — как обычно.
      handleDrop: (view, event, _slice, moved) => {
        if (moved) {
          return false;
        }
        const { canUpload: upload, onDropFiles: attach } = latest.current;
        const { images, others } = splitDroppedFiles(event.dataTransfer, upload);
        const attached = attach ? others : [];
        if (images.length === 0 && attached.length === 0) {
          return false;
        }
        event.preventDefault();
        if (images.length > 0) {
          const at =
            resolveRichTextDropPos(view, { left: event.clientX, top: event.clientY }) ?? undefined;
          startUploadsRef.current(images, at);
        }
        if (attached.length > 0) {
          attach?.(attached);
        }
        return true;
      },
      handlePaste: (_view, event) => {
        const { canUpload: upload, onDropFiles: attach } = latest.current;
        const { images, others } = splitDroppedFiles(event.clipboardData, upload);
        // Во «Вложения» — только буфер без текста. Фрагмент Word или Excel несёт
        // и HTML, и его снимок картинкой: это вставка текста, а не файла, и
        // таблица должна встать в документ (ревью #112).
        const attached = attach && !hasClipboardText(event.clipboardData) ? others : [];
        if (images.length === 0 && attached.length === 0) {
          return false;
        }
        if (images.length > 0) {
          startUploadsRef.current(images);
        }
        if (attached.length > 0) {
          attach?.(attached);
        }
        return true;
      },
      handleKeyDown: (view, event) => {
        const {
          onSubmit: submit,
          onHelp: help,
          helpOpen: helpShown,
          chat: isChat,
        } = latest.current;
        if (isChat) {
          // ⌘/ · Ctrl+/ — справка по форматированию; Esc закрывает открытую (CH-4.10.17).
          if (
            help &&
            (event.metaKey || event.ctrlKey) &&
            !event.altKey &&
            (event.key === '/' || event.code === 'Slash')
          ) {
            event.preventDefault();
            help(!helpShown);
            return true;
          }
          if (help && helpShown && event.key === 'Escape' && !latest.current.suggestOpen) {
            event.preventDefault();
            help(false);
            return true;
          }
          // ↵ отправляет, ⇧↵ — новая строка (CH-4.10.5). Выбор в открытой подсказке, ввод
          // через IME, список и блок кода остаются за собой.
          if (
            submit &&
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.isComposing &&
            event.keyCode !== 229 &&
            !latest.current.suggestOpen &&
            !enterBelongsToBlock(view.state)
          ) {
            event.preventDefault();
            submit();
            return true;
          }
        }
        // ⌘/Ctrl+↵ — отправка у потребителя, а не перенос строки (TipTap
        // ставит `hardBreak` на Mod-Enter). Свойства редактора идут раньше
        // плагинов, поэтому и при открытой подсказке.
        if (submit && (event.metaKey || event.ctrlKey) && event.key === 'Enter') {
          event.preventDefault();
          submit();
          return true;
        }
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
      const document = current.getJSON();
      latest.current.onChange?.(document);
      reportLength(document as RichTextJSON);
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
              (id !== 'image' || canUpload) &&
              (id !== 'file' || attachFile !== undefined) &&
              (editor === null || canRunRichTextSlashBlock(editor, id)),
          }),
    // Где каретка — читается через editor, а меняется вместе с `slash`.
    [slash, labels, compact, canUpload, attachFile, editor],
  );

  latest.current.slashBlocks = slashBlocks;

  useEffect(() => {
    editor?.setEditable(view.editable, false);
  }, [editor, view.editable]);

  // Запрос с пробелом («скворцов вяч») ещё может быть именем, пока выдача не пуста. Пустая выдача
  // после пробела — это обычный текст с «@»: подсказку закрываем, и она не залипает над ним (AMBT-651).
  // Без пробела пустая выдача остаётся подсказкой «никого нет», как была. Пока выдача грузится или
  // не пришла, не закрываем: пустой список там — отсутствие ответа, а не его содержание.
  const mentionQuery = mention?.query;
  const mentionEmpty = mentionOptions.length === 0 && (mentionStatus ?? 'ready') === 'ready';
  useEffect(() => {
    if (editor && !editor.isDestroyed && mentionEmpty && mentionQuery && /\s/.test(mentionQuery)) {
      exitSuggestion(editor.view, RICH_TEXT_MENTION_KEY);
    }
  }, [editor, mentionEmpty, mentionQuery]);

  // Строка-замок таблиц перерисовывается, когда меняется вид правки.
  const lockLabel = view.editable && compact ? labels.tableLocked : null;
  tableLock.current = lockLabel;
  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      editor.view.dispatch(editor.state.tr.setMeta('richTextTableLock', lockLabel));
    }
  }, [editor, lockLabel]);

  const forgetUpload = (id: string): void => {
    uploadControllers.current.delete(id);
    uploadElements.current.delete(id);
    setUploads((list) => list.filter((upload) => upload.id !== id));
  };

  /** Загрузка одного файла: прогресс, готово — картинка на месте, сбой — «Повторить». */
  const runUpload = (id: string, file: File): void => {
    const upload = latest.current.uploadImage;
    if (!upload || !editor) {
      return;
    }
    const controller = new AbortController();
    uploadControllers.current.set(id, controller);
    const patch = (next: Partial<RichTextUpload>): void =>
      setUploads((list) => list.map((item) => (item.id === id ? { ...item, ...next } : item)));
    setUploads((list) => [
      ...list.filter((item) => item.id !== id),
      { id, file, status: 'uploading', progress: 0 },
    ]);
    upload(file, {
      signal: controller.signal,
      onProgress: (percent) => patch({ progress: Math.min(100, Math.max(0, percent)) }),
    }).then(
      ({ attachmentId }) => {
        if (controller.signal.aborted || editor.isDestroyed) {
          return;
        }
        const image = editor.schema.nodes.image?.create({
          attachmentId,
          width: 'full',
          caption: null,
        });
        // Не встала (документ успел поменяться так, что места нет) — сбой с
        // «Повторить», а не вечная полоса.
        try {
          const tr = image ? finishRichTextUpload(editor.state, id, image) : null;
          if (tr) {
            editor.view.dispatch(tr);
          }
        } catch {
          patch({ status: 'error' });
          return;
        }
        forgetUpload(id);
      },
      () => {
        if (!controller.signal.aborted) {
          patch({ status: 'error' });
        }
      },
    );
  };

  const startUploads = (files: readonly File[], pos?: number): void => {
    if (!editor || files.length === 0) {
      return;
    }
    const at = resolveRichTextUploadPos(editor.state, pos);
    for (const file of files) {
      uploadSeq.current += 1;
      const id = `upload-${uploadSeq.current}`;
      editor.view.dispatch(addRichTextUpload(editor.state.tr, id, at));
      runUpload(id, file);
    }
  };
  const startUploadsRef = useRef(startUploads);
  startUploadsRef.current = startUploads;

  const cancelUpload = (id: string): void => {
    uploadControllers.current.get(id)?.abort();
    if (editor && findRichTextUpload(editor.state, id) !== null) {
      editor.view.dispatch(removeRichTextUpload(editor.state.tr, id));
    }
    forgetUpload(id);
  };

  const pickFiles = (event: ChangeEvent<HTMLInputElement>): void => {
    // Окно выбора просит только растр, но «Все файлы» в нём остаются: нерастровый
    // файл уходит во «Вложения», а не узлом картинки.
    const { images, others } = splitDroppedFiles(event.target, true);
    startUploads(images);
    if (others.length > 0) {
      latest.current.onDropFiles?.(others);
    }
    event.target.value = '';
  };

  const trackFocus = (event: FocusEvent<HTMLDivElement>): void => {
    setFocused(true);
    rest.onFocus?.(event);
  };
  // Фокус ушёл из поля по DOM — но окно ссылки в портале тут же вернёт его через
  // `onFocus`: синтетические события React всплывают по дереву компонентов.
  const trackBlur = (event: FocusEvent<HTMLDivElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setFocused(false);
    }
    rest.onBlur?.(event);
  };

  // Клавиатура выехала или ушла, панель встала над ней — каретку возвращаем в
  // видимую часть над панелью. `docked` в зависимостях: фокус переходит в поле
  // из названия при уже открытой клавиатуре, высота та же, а панель только что
  // встала над кареткой (AMBT-319).
  // biome-ignore lint/correctness/useExhaustiveDependencies: высота клавиатуры в теле не читается, её смена и есть повод докрутить
  useEffect(() => {
    if (editor && !editor.isDestroyed && editor.isFocused && docked) {
      editor.commands.scrollIntoView();
    }
  }, [editor, keyboard, docked]);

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
    // Видимая часть выделения: у прокрученного поля чата начало текста лежит выше поля.
    const rect = readVisibleSelectionRect(editor, from, to);
    const box = root.current.getBoundingClientRect();
    setLinkStyle({
      left: rect.left - box.left,
      top: rect.top - box.top,
      width: Math.max(1, rect.right - rect.left),
      height: Math.max(1, rect.bottom - rect.top),
    });
    setLink({ current });
  };
  openLinkRef.current = openLink;

  const context = useMemo<RichTextContextValue>(
    () => ({
      resolvePerson,
      resolveDepartment,
      onOpenDepartment,
      resolveTask,
      resolvePage,
      resolveMessage,
      resolveImage,
      onOpenImage,
      onOpenPerson,
      linksWhileEditing,
      labels,
      compact,
      editable: view.editable,
    }),
    [
      resolvePerson,
      resolveDepartment,
      onOpenDepartment,
      resolveTask,
      resolvePage,
      resolveMessage,
      resolveImage,
      onOpenImage,
      onOpenPerson,
      linksWhileEditing,
      labels,
      compact,
      view.editable,
    ],
  );

  const pageAnchor = useMemo(
    () =>
      editor && page
        ? { element: editor.view.dom, getRect: () => page.clientRect?.() ?? null }
        : null,
    [editor, page],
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
        onAttachFile={attachFile}
        textStyleMenu={textStyleMenu}
        chat={chat}
        help={chat && onHelp ? { open: helpOpen, onToggle: () => onHelp(!helpOpen) } : undefined}
      />
    ) : null;
  const toolbarBar = toolbar ? (
    <div
      className={docked ? richTextClassNames.toolbarDock : richTextClassNames.toolbarBar}
      style={docked ? { bottom: keyboard } : undefined}
    >
      {toolbar}
    </div>
  ) : null;
  // Чат от 768: панель всплывает над выделением, а не стоит над полем (CH-4.10.6).
  const bubble = chat && !compact;

  return (
    <RichTextContext.Provider value={context}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: фокус и уход фокуса только отслеживаются (где стоит сокращённая панель), действия у обёртки нет */}
      <div
        {...rest}
        ref={root}
        className={[
          view.rootClassName,
          view.editable && compact ? richTextClassNames.rootCompact : null,
          docked ? richTextClassNames.rootDocked : null,
        ]
          .filter(Boolean)
          .join(' ')}
        onFocus={trackFocus}
        onBlur={trackBlur}
        // Панель над клавиатурой: снизу держится место под панелью и клавиатурой —
        // на iOS окно раскладки с клавиатурой не сжимается, и без него панель
        // закрыла бы строку с кареткой.
        style={docked ? { ...rest.style, paddingBottom: keyboard + COMPACT_TOOLBAR } : rest.style}
      >
        {view.showError ? (
          <Banner className={view.errorClassName} tone="danger" title={errorTitle}>
            {errorText}
          </Banner>
        ) : null}
        {/* Одна обёртка на оба места сокращённой панели: при стыковке меняется
            только класс, панель не перемонтируется и не теряет свои меню. */}
        {toolbar && editor && bubble ? (
          <SelectionToolbar editor={editor} focused={focused}>
            {toolbar}
          </SelectionToolbar>
        ) : null}
        {toolbar && !bubble && toolbarContainer !== null
          ? toolbarContainer
            ? createPortal(toolbarBar, toolbarContainer)
            : toolbarBar
          : null}
        {toolbar && !compact && !chat && shortcutsHint ? (
          <ShortcutsHint labels={labels} onHide={onHideShortcutsHint} />
        ) : null}
        <EditorContent editor={editor} />
        {canUpload ? (
          <input
            ref={fileInput}
            className={richTextClassNames.fileInput}
            type="file"
            accept={RICH_TEXT_IMAGE_TYPES.join(',')}
            multiple
            tabIndex={-1}
            aria-hidden="true"
            onChange={pickFiles}
          />
        ) : null}
        {uploads.map((upload) =>
          createPortal(
            <UploadView
              upload={upload}
              labels={labels}
              onCancel={() => cancelUpload(upload.id)}
              onRetry={() => runUpload(upload.id, upload.file)}
            />,
            uploadsBridge.current.element(upload.id),
            upload.id,
          ),
        )}
        {editor && view.editable && !compact ? (
          <CellMenu editor={editor} labels={labels} root={root} opener={cellMenu} />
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
            emptyDescription={labels.mentionEmptyHint || undefined}
            loadingText={labels.mentionLoading}
            errorText={labels.mentionError}
            groups={
              mentionGrouped
                ? {
                    person: labels.mentionGroupPeople,
                    department: labels.mentionGroupDepartments,
                    channel: labels.mentionGroupAll,
                  }
                : undefined
            }
            keysHint={labels.mentionKeys || undefined}
            // Панель чата — 340 во всех режимах кадра (CH-8.1.1…8.1.5), панель вики — 290 (WikiEditBits,
            // AMBT-702): не по содержимому. Трекер — по содержимому до 340 (NF-07.5).
            fixedWidth={chat ? true : profile === 'wiki' ? MENTION_WIKI_WIDTH : false}
            // На 375 — лист над сокращённой панелью и клавиатурой, как «/» (WK-14.6).
            sheetBottom={sheetBottom}
            sheetField={mentionContainer}
            presentation={presentation}
            onSelect={(option) => mention?.command({ id: option.value, kind: option.kind })}
            onClose={() => setMention(null)}
          />
        ) : null}
        {view.editable && onPageQuery ? (
          <MentionSuggest
            ref={pageSuggest}
            kind="pages"
            query={page?.query}
            open={page !== null}
            anchor={pageAnchor}
            options={pageOptions}
            status={pageStatus}
            note={pageNote}
            label={labels.pageList}
            emptyText={labels.pageEmpty}
            loadingText={labels.pageLoading}
            errorText={labels.pageError}
            sheetBottom={sheetBottom}
            presentation={presentation}
            onSelect={(option) => page?.command({ number: option.value })}
            onClose={() => setPage(null)}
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
            bottom={keyboard + dockBottom}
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
