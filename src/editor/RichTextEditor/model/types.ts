import type {
  MentionOption,
  MentionSuggestStatus,
  MessageChipProps,
  SheetPresentation,
  TaskChipProps,
  WikiPageChipProps,
} from '@ambt-app/ui-kit/react';
import type { JSONContent } from '@tiptap/core';
import type { HTMLAttributes } from 'react';
import type {
  RichTextImageWidth,
  RichTextProfile,
  RichTextSlashBlock,
  RichTextTextStyle,
  RichTextToolbarAction,
} from '../../../core/RichText';

/** Документ — JSON ProseMirror по схеме ADR-067 (решение 6). */
export type RichTextDocument = JSONContent;

export type { RichTextImageWidth };

/** Человек для упоминания `@[uuid]`: имя строкой. `former` — ушёл из вики. */
export interface RichTextPerson {
  label: string;
  former?: boolean;
  /**
   * Это я (CH-8.3.1): упоминание меня — заливка --accent вместо подложки. Признак человека, не
   * отдела и не @канал; бывшему участнику не ставится.
   */
  self?: boolean;
  /**
   * Адрес карточки человека — упоминание в чтении становится ссылкой (ADR-074,
   * решение 2): `entityDrawerHref({ kind: 'user', ref: id })`. Ctrl/Cmd/Shift и
   * средняя кнопка открывают его в новой вкладке, обычный клик — `onOpenPerson`.
   */
  href?: string;
  /**
   * Доступное имя упоминания-ссылки: «Открыть карточку: Д. Соколова» (K-41).
   * Без него читается видимый текст «@Д. Соколова».
   */
  ariaLabel?: string;
}

/**
 * Отдел для упоминания `@[dept:<uuid>]` (ADR-104): название строкой. `deleted` — отдела больше нет:
 * «@Удалённый отдел» на --s2, без перехода (так же, как `null` от `resolveDepartment`).
 */
export interface RichTextDepartment {
  label: string;
  deleted?: boolean;
  /** Доступное имя чипа-кнопки: «Участники отдела: Бэкенд». Без него читается видимый текст. */
  ariaLabel?: string;
}

/**
 * Сводка задачи для чипа K-25: всё, кроме ключа. Нет доступа — `{ unavailable:
 * 'noAccess' }`, задача удалена — `{ unavailable: 'deleted' }` (K-39). Ключа
 * нет в тексте как задачи — `null`: ключ текстом.
 */
export type RichTextTask = Omit<TaskChipProps, 'taskKey'>;

/**
 * Сводка страницы для чипа K-38 (`WikiPageChip`): всё, кроме номера, — ссылка
 * шторки (`href`, `onClick`), название и пространство или состояние
 * (`unavailable`, `trashed`, `archived`, ADR-074, решение 5). Сводки ещё
 * нет — `null`: токен `[[wiki:N]]` текстом.
 */
export type RichTextPage = Omit<WikiPageChipProps, 'number'>;

/**
 * Сводка сообщения для чипа K-63 (`MessageChip`): всё, что рисует чип, — ссылка (`href`), автор,
 * начало текста и беседа (`note`) или состояние (`unavailable`, ADR-099, решение 7). Сводки ещё
 * нет — `null`: токен `[[chat:<uuid>]]` текстом.
 */
export type RichTextMessage = MessageChipProps;

/** Картинка-вложение: адрес и имя файла. Вложения нет — `null`. */
export interface RichTextImage {
  src: string;
  name: string;
}

/** Подписи редактора. Умолчания кита — английские, свои — из i18n. */
/**
 * Узлы, у пустой строки которых бывает своя подсказка (`emptyHints`): пункт
 * чек-листа и пункт списка.
 */
export type RichTextEmptyHintNode = 'taskItem' | 'listItem';

/** Подсказки пустых строк по узлу-родителю — `RichTextEditorProps.emptyHints`. */
export type RichTextEmptyHints = Partial<Record<RichTextEmptyHintNode, string>>;

export interface RichTextLabels {
  /** Упоминание человека, которого больше нет: «Бывший участник». */
  formerPerson: string;
  /** Упоминание удалённого отдела: «Удалённый отдел» (без «@», его ставит кит). */
  deletedDepartment: string;
  /** `@канал` (ADR-104): «канал» / «channel» (без «@», его ставит кит). */
  channelMention: string;
  /** Имя группы ширины картинки: «Ширина картинки». */
  imageWidth: string;
  imageWidthFull: string;
  imageWidthSmall: string;
  /** Поле подписи картинки: «Подпись — необязательно». */
  imageCaption: string;
  /** Вложение картинки удалено: «Картинка удалена». */
  imageMissing: string;
  /** Подсказка упоминаний: имя списка и состояния. */
  mentionList: string;
  mentionEmpty: string;
  mentionLoading: string;
  mentionError: string;
  /**
   * Группы подсказки «@» в чате (AMBT-695, K7b; CH-8.1.1): заголовки при `mentionGrouped`. Умолчания
   * английские — «People», «Departments», «Everyone».
   */
  mentionGroupPeople: string;
  mentionGroupDepartments: string;
  mentionGroupAll: string;
  /**
   * Строка клавиш под подсказкой, от 768: «↑↓ выбрать · ↵ вставить · Esc закрыть» (CH-8.1.1). Пустая —
   * строки нет (умолчание).
   */
  mentionKeys: string;
  /** Пояснение под «Никого не нашли» (CH-8.1.3). Пустое — одна строка (умолчание). */
  mentionEmptyHint: string;
  /** Подсказка страниц «[[» (K-44): имя списка и состояния. */
  pageList: string;
  pageEmpty: string;
  pageLoading: string;
  pageError: string;
  /** Пустая строка в правке: «Введите «/», чтобы выбрать блок». */
  placeholder: string;
  /** Панель K-23: имя `toolbar`, стиль текста, кнопки. */
  toolbar: string;
  textStyle: string;
  /**
   * «?» в конце панели chat (K-64): справка по форматированию и её сочетание. Необязательна,
   * чтобы словарь потребителя с аннотацией `RichTextLabels` не ломался на миноре; без неё —
   * `RICH_TEXT_DEFAULT_LABELS.formattingHelp`.
   */
  formattingHelp?: string;
  textStyles: Record<RichTextTextStyle, string>;
  actions: Record<RichTextToolbarAction, string>;
  /** Меню «/» K-24: заголовок, блоки, пустая выдача. */
  blocksTitle: string;
  blocks: Record<RichTextSlashBlock, string>;
  blocksEmpty: string;
  /** Окно ссылки (WK-12.17…12.22). */
  link: string;
  linkAddress: string;
  linkApply: string;
  linkRemove: string;
  linkErrorScheme: string;
  linkErrorLength: string;
  /** Пробел или невидимый символ в адресе (AMBT-460). */
  linkErrorInvisible: string;
  /** Подсказка сокращений: «Быстрее с клавиатуры:», подписи сокращений, «Скрыть». */
  hintLead: string;
  hintHeading: string;
  hintList: string;
  hintOrdered: string;
  hintChecklist: string;
  hintCode: string;
  hintQuote: string;
  hintHide: string;
  /** Место загрузки картинки (WK-15.1…15.2). */
  imageUploading: string;
  imageCancel: string;
  imageFailed: string;
  imageRetry: string;
  /** Меню ячейки «⋯» (WK-15.6): имя кнопки, заголовок «Таблица», пункты. */
  tableMenu: string;
  table: string;
  tableRowBefore: string;
  tableRowAfter: string;
  tableRowDelete: string;
  tableColumnBefore: string;
  tableColumnAfter: string;
  tableColumnDelete: string;
  /** 375: строка под таблицей «Таблицу можно изменить с компьютера». */
  tableLocked: string;
  /** Подписи листа (ADR-058): выход и ручка. */
  close: string;
  expand: string;
  collapse: string;
}

export interface RichTextEditorProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'content'> {
  /**
   * Документ при монтировании. Дальше редактор ведёт его сам: новый документ
   * снаружи (другая версия, чужая правка) — новый `key` у компонента.
   */
  content: RichTextDocument | null;
  /** Доступное имя поля правки: «Текст страницы». */
  label: string;
  /** Править можно; `false` — чтение тем же компонентом (решение 7). */
  editable?: boolean;
  /**
   * Профиль схемы (ADR-078, решение 2), задаётся при монтировании: `wiki` (по
   * умолчанию) — страница вики; `tracker` — описание и комментарий задачи:
   * плотный текст, сбой схемы — по профилю. С ADR-090 (решение 7) в трекере
   * есть картинка, `uploadImage`, `onAttachFile` и `onDropFiles` — как в вики;
   * вставка срезает картинку, чей id не знает `resolveImage` и которой нет в
   * этом документе (подпись остаётся абзацем).
   */
  profile?: RichTextProfile;
  /**
   * Только `profile="chat"` в правке (CH-4.5.2, AMBT-635): текст длиннее предела потребителя
   * (4000 знаков) — рамка поля `--err` (и в фокусе), `aria-invalid` у поля. Длину считает
   * потребитель (`onTextLength`), как и текст ошибки под полем.
   */
  overLimit?: boolean;
  /**
   * Только `profile="chat"` в правке (CH-4.5.1…4.5.3, AMBT-635): под полем виден счётчик (с 3500
   * знаков) — поле ужато до 72 px, на 375 — до 96, чтобы длинный текст не выталкивал ленту с
   * экрана. С `overLimit` ужато так же. Когда показывать счётчик, решает потребитель.
   */
  counterShown?: boolean;
  /**
   * Куда вынести панель форматирования (CH-4.10.x, кадр `fmBar`): строка набора чата на 375 ставит
   * поле между скрепкой и «Отправить» — панель в корне редактора зажата в ширину поля (видно пять
   * из восьми целей), а кадр держит её строкой во всю ширину над рядом. Узел — контейнер
   * потребителя: панель встаёт в него порталом, события и фокус остаются у редактора. `undefined`
   * (по умолчанию) — панель над полем, как прежде; `null` — контейнер ещё не смонтирован, панели
   * пока нет (ref-колбэк в состояние: `useState<HTMLElement | null>`). Действует там, где панель
   * стоит над полем, — сокращённая `chat` на 375; всплывающая над выделением (от 768) остаётся
   * у выделения.
   */
  toolbarContainer?: HTMLElement | null;
  /**
   * Узел потребителя, по рамке которого встаёт лист подсказки «@» на 375 (AMBT-707, CH-8.1.6, CH-8.1.9):
   * во всю его ширину, над ним с зазором 6. Нужен чату: в кадре панель идёт по ряду «скрепка |
   * поле | отправить», а узел редактора — только поле между кнопками. `undefined`/`null` —
   * по узлу редактора, как прежде. Действует на листе без дока (у чата дока нет) и только для
   * «@»; от 768 панель остаётся у каретки.
   */
  mentionContainer?: HTMLElement | null;
  /**
   * Селект «Стиль текста» в панели. `false` — без него (поле «Описание» в «Новой
   * задаче», ширина 486, TW-13.39…13.43): заголовки — через «/» и `#`. По
   * умолчанию `true`; на 375 селекта нет и так; в профиле `chat` его нет вовсе.
   */
  textStyleMenu?: boolean;
  /**
   * ⌘/Ctrl+↵ — «Сохранить» или «Отправить» у потребителя (TW-14.90…14.97,
   * NF-07.45). Без него ⌘/Ctrl+↵ — перенос строки, как прежде. В профиле `chat`
   * (K-64, CH-4.10.5) отправляет и простой ↵; ⇧↵ — новая строка. В списке и блоке кода
   * ↵ остаётся переносом, отправка — ⌘/Ctrl+↵; при открытой подсказке ↵ выбирает пункт.
   */
  onSubmit?: () => void;
  /**
   * Длина текста в кодовых точках — длина проекции трекера (ADR-078, решения 1 и
   * 5): при монтировании и после каждой правки. Предел 10 000 и счётчик «10 214 /
   * 10 000» — у потребителя.
   */
  onTextLength?: (length: number) => void;
  /**
   * Документ после правки — только правки человека и только документа в схеме:
   * открытие страницы и сбой схемы его не вызывают.
   */
  onChange?: (document: RichTextDocument) => void;
  /** Документ вне схемы: заголовок и текст сбоя. */
  errorTitle?: string;
  errorText?: string;

  /** Имя человека по `id` упоминания. Справочник ещё грузится — верните заглушку. */
  resolvePerson?: (id: string) => RichTextPerson | null;
  /**
   * Название отдела по `id` упоминания `@[dept:<uuid>]` (профиль `chat`, ADR-104). `null` — отдела нет:
   * «@Удалённый отдел». Незнакомый `@[dept:…]` во вставке Markdown остаётся текстом.
   */
  resolveDepartment?: (id: string) => RichTextDepartment | null;
  /**
   * Нажатие на упоминание отдела в чтении — список участников отдела (ADR-104; поповер у чипа на 1440 и
   * 768, лист на 375): `anchor` — сам чип. Удалённый отдел не кликается; в правке — только с
   * `linksWhileEditing`.
   */
  onOpenDepartment?: (id: string, anchor: HTMLElement) => void;
  /** Сводка задачи по ключу; `null` — задачи нет, ключ остаётся текстом (WK-09.1). */
  resolveTask?: (key: string) => RichTextTask | null;
  /** Сводка страницы вики по номеру (узел `pageRef`); `null` — токен текстом. */
  resolvePage?: (number: string) => RichTextPage | null;
  /** Сводка сообщения чата по id (узел `messageRef`, K-63); `null` — токен текстом. */
  resolveMessage?: (id: string) => RichTextMessage | null;
  /**
   * Справка по форматированию, профиль `chat` (K-64): «?» в конце панели и ⌘/ · Ctrl+/ из
   * поля просят её открыть или закрыть — `onHelp(!helpOpen)`, Esc при открытой — `onHelp(false)`.
   * Саму справку (`ChatFmtHelp`) рисует потребитель: что набрать и что получится. Без `onHelp`
   * «?» и сочетания нет.
   */
  helpOpen?: boolean;
  onHelp?: (open: boolean) => void;
  /**
   * Адрес картинки по `attachmentId`; `null` — вложение удалено («Картинка
   * удалена»). В трекере — по списку готовых файлов задачи, в поле комментария —
   * ещё и черновиков этого комментария (ADR-090, решения 2 и 7).
   */
  resolveImage?: (attachmentId: string) => RichTextImage | null;
  /** Нажатие по картинке в чтении — просмотр K-30 у потребителя. */
  onOpenImage?: (attachmentId: string) => void;
  /**
   * Обычный клик по упоминанию человека в чтении — карточка человека
   * (`openEntityDrawer({ kind: 'user', ref: id })`, ADR-074). С `href` у
   * человека упоминание — ссылка, без него — кнопка. Бывший участник не
   * кликается; в правке — только с `linksWhileEditing`.
   */
  onOpenPerson?: (id: string) => void;
  /**
   * Ссылки и в правке (WK-12.23…12.29): упоминание человека и чип задачи
   * нажимаются, с наведением и фокусом, — правка страницы вики; черновик не
   * теряется, переход делает шторка поверх. По умолчанию выключено: в полях
   * трекера в редакторе упоминание — не ссылка (K-41), чип задачи — текст.
   */
  linksWhileEditing?: boolean;
  /**
   * Origin своего стенда — `window.location.origin` (ADR-074, решение 11).
   * С ним ссылка на задачу или страницу этого стенда при вставке и автоссылке
   * становится узлом `taskRef` или `pageRef` без метки `link`; ⌘/Ctrl+Z
   * сразу после — снова ссылка. Ссылка с подписью, в коде, с `#…` или
   * `?comment=` остаётся ссылкой. Без него превращения нет.
   */
  entityLinkOrigin?: string;

  /**
   * Набранное после «@»: потребитель фильтрует справочник и отдаёт
   * `mentionOptions`. `null` — подсказка закрылась.
   */
  onMentionQuery?: (query: string | null) => void;
  mentionOptions?: readonly MentionOption[];
  mentionStatus?: MentionSuggestStatus;
  /**
   * Заголовки групп «Люди / Отделы / Все» в подсказке «@» (AMBT-695, K7b; CH-8.1.1) — по виду пунктов
   * `mentionOptions` (`MentionOption.kind`), порядок задаёт потребитель. Включает потребитель: только
   * пока запрос пуст в канале и треде; набранный запрос, ЛС и группа ЛС — плоский список. Подписи —
   * `labels.mentionGroup*`. Отдел и @канал в выдаче кладут в текст узлы `departmentMention` и
   * `channelMention` — только профиль `chat`.
   */
  mentionGrouped?: boolean;

  /**
   * Набранное после «[[» (ADR-074, решение 6): потребитель ищет страницы и
   * отдаёт `pageOptions` (`value` — номер страницы, `label` — название, `hint` —
   * пространство, `meta` — номер), выбор ставит узел `pageRef`. `null` —
   * подсказка закрылась. Без него подсказки нет, «[[» — текст.
   */
  onPageQuery?: (query: string | null) => void;
  pageOptions?: readonly MentionOption[];
  pageStatus?: MentionSuggestStatus;
  /** Сноска под списком страниц: «Показаны первые 20 — уточните запрос». */
  pageNote?: string;

  /**
   * Вид правки (ADR-058): `auto` — от 768 полная панель над текстом, уже —
   * сокращённая и только блоки простого текста в «/». Сокращённая панель стоит
   * над экранной клавиатурой, пока поле в фокусе и клавиатура выехала, иначе —
   * над текстом, в потоке: подвал контейнера она не закрывает (AMBT-319).
   */
  presentation?: SheetPresentation;
  /** Строка подсказки сокращений под панелью (WK-12, первый вход в правку). */
  shortcutsHint?: boolean;
  /** «Скрыть» в подсказке: потребитель запоминает, что её больше не показывать. */
  onHideShortcutsHint?: () => void;
  /**
   * Загрузка картинки в текст — у потребителя (ADR-068): файл из панели, «/»,
   * перетаскивания или буфера; `onProgress` — 0–100, `signal` — «Отменить».
   * Узел встаёт в документ после ответа с `attachmentId`; отказ — «Не
   * загрузилась» и «Повторить». Без него «Картинки» нет нигде; на 375 — тоже.
   */
  uploadImage?: (
    file: File,
    options: { signal: AbortSignal; onProgress: (percent: number) => void },
  ) => Promise<{ attachmentId: string }>;
  /**
   * «Файл» в панели и «/»: файл уходит во «Вложения» страницы или задачи, в поле
   * комментария — в его черновики, а не в текст (WK-10, ADR-090, решение 7).
   */
  onAttachFile?: () => void;
  /**
   * Файлы, брошенные в текст правки или вставленные из буфера, которые не встают
   * в текст картинкой (не картинки или нет `uploadImage`): уходят во «Вложения»
   * страницы (WK-10, AMBT-118). Без него такие файлы редактор не принимает.
   */
  onDropFiles?: (files: File[]) => void;
  /**
   * Подсказки пустых строк по узлу-родителю, видны в правке всегда, а не только
   * под кареткой: пустой пункт чек-листа — «упомяните задачу ключом, например
   * DEV-14» (шаблон «Протокол встречи», WK-21.5, AMBT-140). Остальные пустые
   * строки — с общей подсказкой `labels.placeholder` под кареткой, как прежде.
   */
  emptyHints?: RichTextEmptyHints;

  labels?: RichTextLabelsInput;
}

/** Подписи от потребителя: любые из плоских и любые пункты групп. */
export type RichTextLabelsInput = Partial<
  Omit<RichTextLabels, 'textStyles' | 'actions' | 'blocks'>
> & {
  textStyles?: Partial<RichTextLabels['textStyles']>;
  actions?: Partial<RichTextLabels['actions']>;
  blocks?: Partial<RichTextLabels['blocks']>;
};
