import { Button, Drawer, Modal, RICH_TEXT_TRACKER_MAX_LENGTH } from '@ambt-app/ui-kit/react';
import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { MentionOption } from '../../core';
import all from '../fixtures/all.json';
import trackerBlocks from '../fixtures/tracker/projection/kit_blocks.json';
import type { RichTextDocument, RichTextEditorProps } from './model/types';
import { RichTextEditor } from './RichTextEditor';

/**
 * Оформленный текст вики (K-29; ADR-067, решения 6 и 7) — подпуть `./editor`.
 * Документ — сводная фикстура схемы (`src/editor/fixtures/all.json`): все узлы
 * и метки белого списка. Колонка текста: 720 на 1440 (WikiDoc), 640 на 768,
 * 343 на 375. В правке — панель K-23, подсказка сокращений, меню «/» K-24,
 * окно ссылки (⌘K или «Ссылка» на выделении), «⋯» ячейки таблицы и загрузка
 * картинки (панель, «/», перетаскивание, буфер; файл с «fail» в имени не
 * загрузится — видно «Повторить»).
 */

const PEOPLE: Record<string, string> = {
  '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11': 'Д. Соколова',
  '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c12': 'М. Орлов',
};

const SCHEMA_PNG = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420"><rect width="960" height="420" fill="#e9e6df"/><g fill="none" stroke="#8a8579" stroke-width="3"><rect x="60" y="150" width="200" height="120" rx="10"/><rect x="380" y="150" width="200" height="120" rx="10"/><rect x="700" y="150" width="200" height="120" rx="10"/><path d="M260 210h120M580 210h120"/></g></svg>',
)}`;

const consumer: Pick<
  RichTextEditorProps,
  'resolvePerson' | 'resolveTask' | 'resolvePage' | 'resolveImage' | 'labels'
> = {
  resolvePerson: (id) => (PEOPLE[id] ? { label: PEOPLE[id] } : null),
  resolveTask: (key) =>
    key === 'DEV-14'
      ? {
          href: '#DEV-14',
          title: 'Перевести шлюз на новый маршрут',
          status: 'В работе',
          statusTone: 'progress',
          type: 'task',
        }
      : null,
  // Страница 128 из `all.json` — чип K-38 (ADR-074, решение 12, п. 2).
  resolvePage: (number) =>
    number === '128'
      ? { href: '#wiki-128', title: 'Протокол встречи 07.11', space: 'Разработка' }
      : null,
  resolveImage: () => ({ src: SCHEMA_PNG, name: 'схема-потоков-v2.png' }),
  labels: {
    formerPerson: 'Бывший участник',
    imageWidth: 'Ширина картинки',
    imageWidthFull: 'Во всю ширину',
    imageWidthSmall: 'Меньше',
    imageCaption: 'Подпись — необязательно',
    imageMissing: 'Картинка удалена',
    mentionList: 'Упомянуть',
    mentionEmpty: 'Никого не нашли. Человек появится здесь, когда впервые откроет вики',
    mentionLoading: 'Загружаем людей…',
    mentionError: 'Не удалось загрузить людей',
    placeholder: 'Введите «/», чтобы выбрать блок',
    toolbar: 'Оформление текста',
    textStyle: 'Стиль текста',
    textStyles: {
      paragraph: 'Абзац',
      heading1: 'Заголовок 1',
      heading2: 'Заголовок 2',
      heading3: 'Заголовок 3',
    },
    actions: {
      bold: 'Жирный',
      italic: 'Курсив',
      strike: 'Зачёркнутый',
      code: 'Код в строке',
      bulletList: 'Маркированный список',
      orderedList: 'Нумерованный список',
      taskList: 'Чек-лист',
      blockquote: 'Цитата',
      codeBlock: 'Блок кода',
      table: 'Таблица',
      link: 'Ссылка',
      image: 'Картинка',
      file: 'Файл',
    },
    blocksTitle: 'Блоки',
    blocks: {
      heading1: 'Заголовок 1',
      heading2: 'Заголовок 2',
      heading3: 'Заголовок 3',
      bulletList: 'Список',
      orderedList: 'Нумерованный список',
      taskList: 'Чек-лист',
      table: 'Таблица',
      codeBlock: 'Код',
      blockquote: 'Цитата',
      horizontalRule: 'Разделитель',
      image: 'Картинка',
      file: 'Файл',
    },
    blocksEmpty: 'Нет такого блока',
    link: 'Ссылка',
    linkAddress: 'Адрес',
    linkApply: 'Применить',
    linkRemove: 'Убрать ссылку',
    linkErrorScheme: 'Адрес должен начинаться с http:// или https://',
    linkErrorLength: 'Адрес длиннее 2048 знаков',
    linkErrorInvisible: 'В адресе пробел или невидимый символ',
    hintLead: 'Быстрее с клавиатуры:',
    hintHeading: 'заголовок',
    hintList: 'список',
    hintOrdered: 'нумерованный',
    hintChecklist: 'чек-лист',
    hintCode: 'код',
    hintQuote: 'цитата',
    hintHide: 'Скрыть',
    imageUploading: 'Загрузка картинки',
    imageCancel: 'Отменить',
    imageFailed: 'Не загрузилась',
    imageRetry: 'Повторить',
    tableMenu: 'Действия с ячейкой',
    table: 'Таблица',
    tableRowBefore: 'Строка выше',
    tableRowAfter: 'Строка ниже',
    tableRowDelete: 'Удалить строку',
    tableColumnBefore: 'Столбец слева',
    tableColumnAfter: 'Столбец справа',
    tableColumnDelete: 'Удалить столбец',
    tableLocked: 'Таблицу можно изменить с компьютера',
    close: 'Закрыть',
    expand: 'Развернуть',
    collapse: 'Свернуть',
  },
};

/**
 * Загрузка «как у потребителя»: 3 с с прогрессом; файл с «fail» в имени не
 * загружается — видно «Не загрузилась» и «Повторить».
 */
const fakeUpload: RichTextEditorProps['uploadImage'] = (file, { signal, onProgress }) =>
  new Promise((resolve, reject) => {
    let percent = 0;
    const timer = window.setInterval(() => {
      percent += 10;
      onProgress(percent);
      if (percent >= 100) {
        window.clearInterval(timer);
        if (file.name.includes('fail')) {
          reject(new Error('upload failed'));
        } else {
          resolve({ attachmentId: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c21' });
        }
      }
    }, 300);
    signal.addEventListener('abort', () => window.clearInterval(timer));
  });

interface PageProps {
  /** Колонка текста страницы. */
  width: 720 | 640 | 343;
  editable: boolean;
  content: RichTextDocument;
}

/** Страница вики: колонка текста и подсказка упоминаний по набранному. */
const Page = ({ width, editable, content }: PageProps) => {
  const [query, setQuery] = useState<string | null>(null);
  const [hint, setHint] = useState(true);
  const options = Object.entries(PEOPLE)
    .filter(([, name]) => query !== null && name.toLowerCase().includes(query.toLowerCase()))
    .map(([value, label]) => ({
      value,
      label,
      hint: `${label.slice(3).toLowerCase()}@taiga.team`,
    }));
  return (
    <div style={{ width, maxWidth: '100%' }}>
      <RichTextEditor
        content={content}
        label="Текст страницы"
        editable={editable}
        onMentionQuery={setQuery}
        mentionOptions={options}
        onOpenImage={() => undefined}
        shortcutsHint={hint}
        onHideShortcutsHint={() => setHint(false)}
        uploadImage={fakeUpload}
        onAttachFile={() => undefined}
        presentation={width === 343 ? 'sheet' : 'panel'}
        // Ссылка этого Storybook на задачу или страницу (`/wiki/p/21`) при вставке — узел.
        entityLinkOrigin={window.location.origin}
        {...consumer}
      />
    </div>
  );
};

const meta = {
  title: 'Editor/RichTextEditor',
  component: Page,
  args: { width: 720, editable: false, content: all as RichTextDocument },
  argTypes: {
    width: { control: 'inline-radio', options: [720, 640, 343] },
  },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

/** K-29, WK-07: чтение на 1440. */
export const Reading: Story = {};

/** Правка на 1440: упоминание по «@», чипы задач по ключу, картинка — выбор ширины и подпись. */
export const Editing: Story = { args: { editable: true } };

/** 768: колонка 640. */
export const Tablet: Story = { args: { width: 640, editable: true } };

/** 375: таблица и код прокручиваются вбок, «Меньше» — во всю ширину. */
export const Narrow: Story = { args: { width: 343 } };

/** 375, правка: сокращённая панель над клавиатурой, в «/» — только простой текст. */
export const NarrowEditing: Story = { args: { width: 343, editable: true } };

/** Пустая страница: «Введите «/», чтобы выбрать блок». */
export const Empty: Story = {
  args: { editable: true, content: { type: 'doc', content: [{ type: 'paragraph' }] } },
};

/** Документ вне схемы: сбой без правки (`enableContentCheck`). */
export const OutsideSchema: Story = {
  render: () => (
    <div style={{ width: 720 }}>
      <RichTextEditor
        content={{
          type: 'doc',
          content: [{ type: 'callout', content: [{ type: 'text', text: '?' }] }],
        }}
        label="Текст страницы"
        errorTitle="Документ не открылся"
        errorText="В нём есть блоки, которые эта версия не показывает. Ничего не изменено."
      />
    </div>
  ),
};

const PAGES = [
  { value: '128', label: 'Протокол встречи 07.11', hint: 'Разработка', meta: '128' },
  { value: '42', label: 'Регламент выкладки', hint: 'Эксплуатация', meta: '42' },
  { value: '7', label: 'Переезд авторизации', hint: 'Разработка', meta: '7' },
];

interface TrackerFieldProps {
  /** Шторка 760 (описание, комментарий), поле «Новой задачи» 486, 375 — 343. */
  width: 760 | 486 | 343;
  content: RichTextDocument;
  /** Файлы задачи (ADR-090, решение 7): «Картинка», «Файл», бросок и скриншот из буфера. */
  files?: boolean;
}

/** Описание с картинкой задачи и картинкой удалённого файла (NF-30.8, NF-30.11). */
const TRACKER_IMAGES: RichTextDocument = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [{ type: 'text', text: 'После входа через старый шлюз — 502:' }],
    },
    {
      type: 'image',
      attrs: {
        attachmentId: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c21',
        width: 'full',
        caption: '502 после входа через старый шлюз',
      },
    },
    { type: 'paragraph', content: [{ type: 'text', text: 'Старый скриншот удалили:' }] },
    {
      type: 'image',
      attrs: {
        attachmentId: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c99',
        width: 'small',
        caption: 'Редирект после входа',
      },
    },
  ],
};

/** Готовые файлы задачи — резолвер картинок трекера: id вне списка — «Картинка удалена». */
const resolveTrackerImage: RichTextEditorProps['resolveImage'] = (id) =>
  id === '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c21' ? { src: SCHEMA_PNG, name: 'вход-502.png' } : null;

/**
 * Поле трекера (K-57; ADR-078, решения 2 и 9): профиль `tracker`, «[[» —
 * страницы, ⌘↵ — «Сохранить», счётчик проекции «N / 10 000» под полем.
 */
const TrackerField = ({ width, content, files = false }: TrackerFieldProps) => {
  const [query, setQuery] = useState<string | null>(null);
  const [length, setLength] = useState(0);
  const [saved, setSaved] = useState(0);
  const needle = query?.toLowerCase() ?? '';
  return (
    <div style={{ width, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <RichTextEditor
        content={content}
        label="Описание"
        profile="tracker"
        textStyleMenu={width !== 486}
        presentation={width === 343 ? 'sheet' : 'panel'}
        onSubmit={() => setSaved((count) => count + 1)}
        onTextLength={setLength}
        onPageQuery={setQuery}
        pageOptions={PAGES.filter((page) => page.label.toLowerCase().includes(needle))}
        {...consumer}
        resolveImage={files ? resolveTrackerImage : consumer.resolveImage}
        uploadImage={files ? fakeUpload : undefined}
        onAttachFile={files ? () => undefined : undefined}
        onDropFiles={files ? () => undefined : undefined}
        labels={{
          ...consumer.labels,
          imageUploading: 'Загружается',
          imageCancel: 'Отменить',
          imageFailed: 'Не загрузилась',
          imageRetry: 'Повторить',
          pageList: 'Связать со страницей вики',
          pageEmpty: 'Страниц не нашли',
          pageLoading: 'Ищем страницы…',
          pageError: 'Не удалось найти страницы',
        }}
      />
      <span
        style={{
          fontFamily: 'var(--fm)',
          fontSize: 11,
          color: length > RICH_TEXT_TRACKER_MAX_LENGTH ? 'var(--err)' : 'var(--sub)',
        }}
      >
        {length} / {RICH_TEXT_TRACKER_MAX_LENGTH} · ⌘↵ нажато: {saved}
      </span>
    </div>
  );
};

/** K-57 · TW-14.90…14.97: описание задачи в правке без файлов — панель без «Картинки» и «Файла», «/» — 10 блоков. */
export const TrackerDescription: StoryObj<typeof TrackerField> = {
  render: (args) => <TrackerField {...args} />,
  args: { width: 760, content: trackerBlocks.doc as RichTextDocument },
};

/**
 * NF-30.8, NF-30.11 (ADR-090, решение 7): описание с файлами задачи — «Картинка» и
 * «Файл» в панели и «/», вставка скриншота грузит его сразу (имя с «fail» — сбой),
 * картинка удалённого файла — «Картинка удалена».
 */
export const TrackerDescriptionWithImages: StoryObj<typeof TrackerField> = {
  render: (args) => <TrackerField {...args} />,
  args: { width: 760, content: TRACKER_IMAGES, files: true },
};

/** NF-30.8 · 375: картинки в тексте видны, вставки нет. */
export const TrackerNarrowWithImages: StoryObj<typeof TrackerField> = {
  render: (args) => <TrackerField {...args} />,
  args: { width: 343, content: TRACKER_IMAGES, files: true },
};

/** K-57 · TW-13.39…13.43: поле «Описание» в «Новой задаче» — без селекта стиля. */
export const TrackerNewTaskField: StoryObj<typeof TrackerField> = {
  render: (args) => <TrackerField {...args} />,
  args: { width: 486, content: { type: 'doc', content: [{ type: 'paragraph' }] } },
};

/** K-57 · NF-07.50: 375 — сокращённая панель над клавиатурой, таблица только просмотр. */
export const TrackerNarrow: StoryObj<typeof TrackerField> = {
  render: (args) => <TrackerField {...args} />,
  args: { width: 343, content: trackerBlocks.doc as RichTextDocument },
};

interface ChatFieldProps {
  width: number;
  content: RichTextDocument;
  helpOpen?: boolean;
  /** Выше предела длины потребителя: рамка `--err` (CH-4.5.2). */
  overLimit?: boolean;
  /** Счётчик виден (с 3500 знаков): поле ужато до 72, на 375 — до 96. */
  counterShown?: boolean;
  /** Панель — строкой над рядом, а не в корне поля (CH-4.10.x `fmBar`, 375). */
  barAbove?: boolean;
  /** Подсказка «@» с людьми, отделами и @канал (CH-8.1.x). */
  mention?: boolean;
}

const CHAT_MENTION_OPTIONS: MentionOption[] = [
  {
    value: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11',
    label: 'Д. Соколова',
    hint: 'd.sokolova@taiga.team',
    initials: 'ДС',
  },
  {
    value: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c12',
    label: 'Т. Алиев',
    hint: 't.aliev@taiga.team',
    initials: 'ТА',
  },
  {
    value: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22',
    label: '@Бэкенд',
    kind: 'department',
    hint: 'увидят 5 из 6',
  },
  { value: 'channel', label: '@канал', kind: 'channel', hint: 'уведомит 11 человек' },
];

/** Фрагмент строки набора для кадров ниже: длинный текст ложится в 8 строк и прокручивается. */
const CHAT_LONG: RichTextDocument = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Итоги выкладки 1.6' }] },
    {
      type: 'bulletList',
      content: ['доски', 'вики', 'уведомления', 'чат', 'токены'].map((text) => ({
        type: 'listItem',
        content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
      })),
    },
    {
      type: 'blockquote',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'откат — по рунбуку' }] }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Код в строке — ' },
        { type: 'text', text: 'rollback.md', marks: [{ type: 'code' }] },
      ],
    },
  ],
};

/**
 * Строка набора чата (K-64; CH-4.10.5…4.10.23): профиль `chat`, ↵ отправляет, ⇧↵ — строка,
 * над выделением всплывает панелька с «?», на 375 панель стоит над полем всегда. Справку
 * (`ChatFmtHelp`) рисует потребитель — здесь вместо неё строка с состоянием.
 */
const ChatField = ({
  width,
  content,
  helpOpen: initialHelp = false,
  overLimit = false,
  counterShown = false,
  barAbove = false,
  mention = false,
}: ChatFieldProps) => {
  const [help, setHelp] = useState(initialHelp);
  const [sent, setSent] = useState(0);
  const [bar, setBar] = useState<HTMLElement | null>(null);
  /** Ряд «скрепка | поле | отправить» чата (CH-8.1.6): по нему встаёт лист «@» на 375 (AMBT-707). */
  const [row, setRow] = useState<HTMLElement | null>(null);
  const editor = (
    <RichTextEditor
      mentionContainer={mention ? row : undefined}
      toolbarContainer={barAbove ? bar : undefined}
      content={content}
      label="Сообщение"
      profile="chat"
      overLimit={overLimit}
      counterShown={counterShown}
      presentation={width <= 375 ? 'sheet' : 'panel'}
      onSubmit={() => setSent((count) => count + 1)}
      helpOpen={help}
      onHelp={setHelp}
      {...consumer}
      {...(mention
        ? {
            onMentionQuery: () => undefined,
            mentionOptions: CHAT_MENTION_OPTIONS,
            mentionGrouped: true,
          }
        : {})}
      labels={{
        ...consumer.labels,
        ...(mention
          ? {
              mentionList: 'Упомянуть',
              mentionGroupPeople: 'Люди',
              mentionGroupDepartments: 'Отделы',
              mentionGroupAll: 'Все',
            }
          : {}),
        toolbar: 'Форматирование',
        formattingHelp: 'Справка по форматированию · ⌘/',
        actions: {
          bold: 'Жирный',
          italic: 'Курсив',
          strike: 'Зачёркнутый',
          code: 'Код в строке',
          link: 'Ссылка',
          blockquote: 'Цитата',
          bulletList: 'Маркированный список',
          orderedList: 'Нумерованный список',
        },
      }}
    />
  );
  return (
    <div style={{ width, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {barAbove ? <div ref={setBar} /> : null}
      {mention ? (
        <div ref={setRow} style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
          <Button variant="secondary" aria-label="Прикрепить файл">
            +
          </Button>
          <div style={{ flex: 1, minWidth: 0 }}>{editor}</div>
          <Button variant="primary" aria-label="Отправить">
            →
          </Button>
        </div>
      ) : (
        editor
      )}
      <span style={{ font: '12px var(--fm)', color: 'var(--sub)' }}>
        Отправлено: {sent} · справка: {help ? 'открыта' : 'закрыта'}
      </span>
    </div>
  );
};

/** K-64 · CH-4.10.5: длинный текст — поле растёт до 8 строк (184) и прокручивается. */
export const ChatComposer: StoryObj<typeof ChatField> = {
  render: (args) => <ChatField {...args} />,
  args: { width: 640, content: CHAT_LONG },
};

/** AMBT-635 · CH-4.5.1: счётчик с 3500 знаков — поле ужато до 72 (на 375 — 96). */
export const ChatComposerCounter: StoryObj<typeof ChatField> = {
  render: (args) => <ChatField {...args} />,
  args: { width: 640, content: CHAT_LONG, counterShown: true },
};

/** AMBT-635 · CH-4.5.2: больше 4000 знаков — рамка поля `--err`, в фокусе тоже. */
export const ChatComposerOverLimit: StoryObj<typeof ChatField> = {
  render: (args) => <ChatField {...args} />,
  args: { width: 640, content: CHAT_LONG, overLimit: true },
};

/**
 * AMBT-635 · CH-4.10.x `fmBar`: на 375 панель форматирования — строка над рядом «скрепка | поле |
 * отправить» во всю ширину (`toolbarContainer`), все восемь целей по 44 и «?» на виду.
 */
export const ChatComposerBarAbove: StoryObj<typeof ChatField> = {
  // Без полей макета Storybook: с ними панель режется до 343 и «?» вылезает на 1 px.
  parameters: { layout: 'fullscreen' },
  render: (args) => <ChatField {...args} />,
  args: { width: 375, content: CHAT_LONG, barAbove: true },
};

/** K-64 · CH-4.10.9…4.10.22: 375 — панель с «?» видна всегда, без нумерованного списка. */
export const ChatComposerNarrow: StoryObj<typeof ChatField> = {
  render: (args) => <ChatField {...args} />,
  args: { width: 375, content: CHAT_LONG, helpOpen: true },
};

/**
 * AMBT-707 · CH-8.1.6: «@» на 375 — панель по ряду «скрепка | поле | отправить» во всю его
 * ширину, на 6 выше ряда, строки 44 (лист у низа окна со строками 52 — только у вики, WK-14.6).
 */
export const ChatComposerMentionNarrow: StoryObj<typeof ChatField> = {
  render: (args) => <ChatField {...args} />,
  args: { width: 375, content: { type: 'doc', content: [{ type: 'paragraph' }] }, mention: true },
};

interface TrackerFooterProps {
  /** Шторка задачи («Сохранить»/«Отмена») или «Новая задача» («Отмена»/«Создать»). */
  container: 'drawer' | 'modal';
}

/**
 * AMBT-319: поле трекера на 375 в контейнере с подвалом. Без экранной клавиатуры
 * (узкое окно на компьютере, клавиатура убрана) сокращённая панель стоит в потоке
 * над полем и подвал не закрывает: кнопки подвала — верхний элемент в своей точке
 * (`document.elementFromPoint`), пока поле в правке и в фокусе. Над клавиатурой
 * панель стыкуется только при выехавшей клавиатуре — на телефоне.
 */
const TrackerInContainer = ({ container }: TrackerFooterProps) => {
  const [open, setOpen] = useState(true);
  const [clicked, setClicked] = useState('—');
  const press = (name: string) => () => setClicked(name);
  const field = (
    <RichTextEditor
      content={trackerBlocks.doc as RichTextDocument}
      label="Описание"
      profile="tracker"
      textStyleMenu={container === 'drawer'}
      presentation="sheet"
      {...consumer}
    />
  );
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Открыть · нажато: {clicked}
      </Button>
      {container === 'drawer' ? (
        <Drawer
          open={open}
          title="Починить импорт CSV с BOM"
          closeLabel="Закрыть"
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button variant="secondary" onClick={press('Отмена')}>
                Отмена
              </Button>
              <Button variant="primary" onClick={press('Сохранить')}>
                Сохранить
              </Button>
            </>
          }
        >
          {field}
        </Drawer>
      ) : (
        <Modal
          open={open}
          title="Новая задача"
          closeLabel="Закрыть"
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button variant="secondary" onClick={press('Отмена')}>
                Отмена
              </Button>
              <Button variant="primary" onClick={press('Создать')}>
                Создать
              </Button>
            </>
          }
        >
          {field}
        </Modal>
      )}
    </>
  );
};

/** AMBT-319 · TaskText `edit`, 375: описание в правке в шторке — «Сохранить» нажимается. */
export const TrackerNarrowInDrawer: StoryObj<typeof TrackerInContainer> = {
  render: (args) => <TrackerInContainer {...args} />,
  args: { container: 'drawer' },
};

/** AMBT-319 · TaskText `field`, 375: поле «Новой задачи» — панель над полем, «Создать» нажимается. */
export const TrackerNarrowInModal: StoryObj<typeof TrackerInContainer> = {
  render: (args) => <TrackerInContainer {...args} />,
  args: { container: 'modal' },
};
