import { useRef, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { MentionOption, MentionSuggestStatus } from '../../core';
import { Textarea } from '../Textarea';
import { MentionSuggest } from './MentionSuggest';
import type { MentionSuggestHandle } from './model/types';

const PEOPLE: MentionOption[] = [
  { value: 'u1', label: 'Д. Соколова', hint: 'd.sokolova@taiga.team', initials: 'ДС' },
  { value: 'u2', label: 'А. Соколов', hint: 'a.sokolov@taiga.team', initials: 'АС' },
  { value: 'u3', label: 'К. Кузнецова', hint: 'k.kuznetsova@taiga.team', initials: 'КК' },
  { value: 'u4', label: 'Т. Алиев', hint: 't.aliev@taiga.team', initials: 'ТА' },
  { value: 'u5', label: 'Е. Васильева', hint: 'e.vasileva@taiga.team', initials: 'ЕВ' },
  { value: 'u6', label: 'М. Орлов', hint: 'm.orlov@taiga.team', initials: 'МО' },
];

const GROUPS = { person: 'Люди', department: 'Отделы', channel: 'Все' };

/** CH-8.1.1: четыре человека, два отдела (известный чату — «увидят N из M», неизвестный — пояснение) и @канал. */
const CHAT_OPTIONS: MentionOption[] = [
  ...PEOPLE.slice(0, 4),
  { value: 'd-be', label: '@Бэкенд', kind: 'department', hint: 'увидят 5 из 6' },
  {
    value: 'd-an',
    label: '@Аналитика',
    kind: 'department',
    hint: 'Уведомляются те, кто уже открывал чат',
  },
  { value: 'all', label: '@канал', kind: 'channel', hint: 'уведомит 11 человек' },
];

interface DemoProps {
  status?: MentionSuggestStatus;
  people?: MentionOption[];
  presentation?: 'auto' | 'panel' | 'sheet';
  /** Группы «Люди / Отделы / Все» — пока запрос пуст (CH-8.1.1); набранный запрос — плоский список. */
  grouped?: boolean;
  /** Строка клавиш — только у панели (CH-8.1.1). */
  keysHint?: string;
  /** Панель ровно такой ширины, а не по содержимому: `true` — 340 чата (CH-8.1.1…8.1.5), число — своя (вики, 290). */
  fixedWidth?: boolean | number;
  /** Пояснение под «Никого не нашли» (CH-8.1.3). */
  emptyDescription?: string;
}

/**
 * Поле комментария внизу шторки (NF-07.5): «@» открывает подсказку, набранное
 * после него фильтрует по имени и почте. Разбор «@» и формат упоминания —
 * дело трекера, здесь он нарочно простой: имя вставляется текстом.
 */
const Composer = ({
  status = 'ready',
  people = PEOPLE,
  presentation = 'auto',
  grouped = false,
  keysHint,
  fixedWidth,
  emptyDescription,
}: DemoProps) => {
  const [field, setField] = useState<HTMLTextAreaElement | null>(null);
  const [value, setValue] = useState('Посмотрю конфиг после обеда, ');
  const [at, setAt] = useState<number | null>(null);

  const query = at === null ? '' : value.slice(at + 1).toLowerCase();
  const options = matching(people, query);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        padding: '12px 30px',
        borderTop: 'var(--bw) solid var(--line)',
      }}
    >
      <Textarea
        ref={setField}
        aria-label="Комментарий"
        rows={2}
        value={value}
        placeholder="Написать комментарий…"
        onChange={(event) => {
          const next = event.target.value;
          const caret = event.target.selectionStart ?? next.length;
          const start = next.lastIndexOf('@', caret - 1);
          const fragment = start < 0 ? '' : next.slice(start + 1, caret);
          setValue(next);
          setAt(start >= 0 && !/\s/.test(fragment) ? start : null);
        }}
      />
      <MentionSuggest
        open={at !== null}
        anchor={field}
        caretIndex={at ?? 0}
        options={options}
        status={status}
        presentation={presentation}
        label="Упомянуть участника"
        groups={grouped && query === '' ? GROUPS : undefined}
        keysHint={keysHint}
        fixedWidth={fixedWidth}
        emptyDescription={emptyDescription}
        emptyText={
          emptyDescription
            ? 'Никого не нашли'
            : 'Никого не нашли. Человек появится здесь, когда впервые откроет трекер'
        }
        errorText="Список участников не загрузился — упомянуть можно позже"
        loadingText="Загрузка…"
        onSelect={(option) => {
          if (at !== null) {
            setValue(`${value.slice(0, at)}@${option.label} `);
          }
          setAt(null);
        }}
        onClose={() => setAt(null)}
      />
    </div>
  );
};

/** Участники, у которых имя или почта содержат набранное после «@». */
const matching = (people: MentionOption[], query: string): MentionOption[] =>
  people.filter(
    (person) =>
      person.label.toLowerCase().includes(query) || person.hint?.toLowerCase().includes(query),
  );

/**
 * Редактор оформленного текста (ADR-067, решение 7): якорь без поля ввода.
 * Место «@» здесь отдаёт диапазон выделения, а нажатия редактор передаёт
 * ручке подсказки — так её подключит редактор кита 1.20 через подсказку TipTap.
 */
const EditorDemo = ({ status = 'ready', people = PEOPLE, presentation = 'auto' }: DemoProps) => {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const handle = useRef<MentionSuggestHandle>(null);
  const [mention, setMention] = useState<{ range: Range; query: string } | null>(null);

  // «@» перед кареткой в текущем текстовом узле — диапазон от «@» до каретки.
  const track = (): void => {
    const selection = window.getSelection();
    const node = selection?.focusNode;
    if (!selection?.isCollapsed || !node || node.nodeType !== Node.TEXT_NODE) {
      setMention(null);
      return;
    }
    const before = (node.textContent ?? '').slice(0, selection.focusOffset);
    const match = /(?:^|\s)@(\S*)$/.exec(before);
    if (!match) {
      setMention(null);
      return;
    }
    const query = match[1] ?? '';
    const range = document.createRange();
    range.setStart(node, selection.focusOffset - query.length - 1);
    range.setEnd(node, selection.focusOffset);
    setMention({ range, query: query.toLowerCase() });
  };

  return (
    <div style={{ padding: '40px 30px', maxWidth: 720 }}>
      {/* biome-ignore lint/a11y/useSemanticElements: contenteditable редактора — оформленный текст, а textarea держит только строку */}
      <div
        ref={setElement}
        role="textbox"
        aria-multiline="true"
        aria-label="Текст страницы"
        contentEditable
        suppressContentEditableWarning
        tabIndex={0}
        style={{
          minHeight: 240,
          padding: 12,
          border: 'var(--bw) solid var(--line)',
          borderRadius: 'var(--rc)',
          lineHeight: 1.6,
        }}
        onInput={track}
        onClick={track}
        onKeyUp={(event) => {
          if (event.key.startsWith('Arrow') && mention === null) {
            track();
          }
        }}
        onKeyDown={(event) => {
          handle.current?.onKeyDown(event.nativeEvent);
        }}
      >
        Протокол встречи. Наберите «@» в тексте — подсказка встанет под ним, а на узком экране — над
        строкой каретки во всю ширину редактора.
      </div>
      <MentionSuggest
        ref={handle}
        open={mention !== null}
        anchor={
          element && mention
            ? { element, getRect: () => mention.range.getBoundingClientRect() }
            : null
        }
        options={mention ? matching(people, mention.query) : []}
        status={status}
        presentation={presentation}
        label="Упомянуть участника"
        emptyText="Никого не нашли"
        errorText="Список участников не загрузился — упомянуть можно позже"
        loadingText="Загрузка…"
        onSelect={(option) => {
          if (mention) {
            const text = document.createTextNode(`@${option.label} `);
            mention.range.deleteContents();
            mention.range.insertNode(text);
            const after = document.createRange();
            after.setStartAfter(text);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(after);
          }
          setMention(null);
        }}
        onClose={() => setMention(null)}
      />
    </div>
  );
};

/** Страницы вики для подсказки «[[» (K-44): пространство и номер. */
const PAGES: MentionOption[] = [
  { value: '42', label: 'Комментарии к задачам', hint: 'Разработка', meta: '42' },
  { value: '58', label: 'Комментарии к релизам', hint: 'Общее', meta: '58' },
  { value: '17', label: 'Как мы пишем комментарии в коде', hint: 'Разработка', meta: '17' },
];

/**
 * Описание задачи в правке (NF-17.5…17.11, TW-14.57): высокое поле, подсказка
 * «[[» — под строкой курсора (`anchorMode="caret"`), над ней — если снизу тесно.
 * Разбор «[[» и формат токена — дело трекера, здесь он нарочно простой.
 */
const DescriptionDemo = ({ presentation = 'auto' }: DemoProps) => {
  const [field, setField] = useState<HTMLTextAreaElement | null>(null);
  const [value, setValue] = useState(
    'Контекст\nСервер поднят на стенде, но запросы к нему идут мимо шлюза.\n\nСхема — в ',
  );
  const [at, setAt] = useState<number | null>(null);
  const query = at === null ? '' : value.slice(at + 2);
  const options = PAGES.filter((page) => page.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div style={{ padding: '26px 30px', maxWidth: 700 }}>
      <Textarea
        ref={setField}
        aria-label="Описание"
        rows={16}
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          const caret = event.target.selectionStart ?? next.length;
          const start = next.lastIndexOf('[[', caret - 1);
          const fragment = start < 0 ? '' : next.slice(start + 2, caret);
          setValue(next);
          setAt(start >= 0 && !fragment.includes(']]') ? start : null);
        }}
      />
      <MentionSuggest
        kind="pages"
        anchorMode="caret"
        query={query}
        open={at !== null}
        anchor={field}
        caretIndex={at ?? 0}
        options={options}
        presentation={presentation}
        label="Сослаться на страницу"
        emptyText="Ничего не нашли"
        onSelect={(option) => {
          if (at !== null) {
            setValue(`${value.slice(0, at)}[[${option.label}]] `);
          }
          setAt(null);
        }}
        onClose={() => setAt(null)}
      />
    </div>
  );
};

/**
 * Фото для сторис — рисунок в data-URI, без сети; `/broken-photo.png` не
 * грузится и показывает откат на инициалы (AMBT-481).
 */
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#8fa89a"/><circle cx="48" cy="38" r="18" fill="#e9dccb"/><path d="M14 96c4-22 18-32 34-32s30 10 34 32z" fill="#3d5a4c"/></svg>',
)}`;
const BROKEN_PHOTO = '/broken-photo.png';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Composer> = {
  title: 'UI/MentionSuggest',
  component: Composer,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ position: 'relative', height: '100vh' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Composer>;

/** K-14: наберите «@» — подсказка у каретки, стрелки, Enter и Tab выбирают, Esc закрывает. */
export const Default: Story = {};

/** AMBT-481: фото в плашке; битая ссылка — инициалы. */
export const Photos: Story = {
  args: {
    people: [
      {
        value: 'u1',
        label: 'Д. Соколова',
        hint: 'd.sokolova@taiga.team',
        initials: 'ДС',
        avatarSrc: PHOTO,
      },
      {
        value: 'u2',
        label: 'А. Соколов',
        hint: 'a.sokolov@taiga.team',
        initials: 'АС',
        avatarSrc: BROKEN_PHOTO,
      },
      { value: 'u3', label: 'К. Кузнецова', hint: 'k.kuznetsova@taiga.team', initials: 'КК' },
    ],
  },
};

/** NF-33.4 (ADR-093, р. 7): гость с меткой «Гость» после имени; на 375 — тоже словом. */
const GUEST_PEOPLE: MentionOption[] = [
  {
    value: 'g1',
    label: 'А. Морозов',
    hint: 'a.morozov@severstroy.ru',
    initials: 'АМ',
    badge: 'Гость',
  },
  { value: 'u4', label: 'М. Орлов', hint: 'm.orlov@taiga.team', initials: 'МО' },
];

export const Guest: Story = { args: { people: GUEST_PEOPLE } };

export const GuestNarrow: Story = { args: { people: GUEST_PEOPLE, presentation: 'sheet' } };

/** NF-07.5: на 375 подсказка над полем во всю ширину, строки 44. */
export const Narrow: Story = { args: { presentation: 'sheet' } };

/** NF-07.16: никого не нашли. */
export const Empty: Story = { args: { people: [] } };

/** NF-07.17: справочник не загрузился. */
export const LoadError: Story = { args: { status: 'error' } };

/** Справочник ещё грузится (макетом не задано, решение L3-21). */
export const Loading: Story = { args: { status: 'loading' } };

/**
 * Виртуальный якорь (ADR-067, решение 7): редактор вместо поля ввода. Место «@»
 * отдаёт редактор, клавиши — через ручку `onKeyDown`, над полем и под ним — от
 * строки каретки.
 */
export const VirtualAnchor: Story = { render: (args) => <EditorDemo {...args} /> };

/** То же на 375: лист во всю ширину редактора над строкой каретки. */
export const VirtualAnchorNarrow: Story = {
  args: { presentation: 'sheet' },
  render: (args) => <EditorDemo {...args} />,
};

/**
 * Описание задачи (NF-17.5…17.11): наберите «[[» — подсказка страниц встаёт под
 * строкой курсора, а не над высоким полем (`anchorMode="caret"`).
 */
export const UnderCaret: Story = { render: (args) => <DescriptionDemo {...args} /> };

const KEYS = '↑↓ выбрать · ↵ вставить · Esc закрыть';

/**
 * AMBT-695 (K7b), CH-8.1.1: «@» в канале при пустом запросе — группы «Люди / Отделы / Все», строка
 * отдела («увидят 5 из 6» или «Уведомляются те, кто уже открывал чат»), «@канал» с числом адресатов
 * и строка клавиш. Наберите «@со» — список плоский (CH-8.1.2): группы потребитель выключает сам, а панель
 * остаётся 340 (`fixedWidth`).
 */
export const Groups: Story = {
  args: { people: CHAT_OPTIONS, grouped: true, keysHint: KEYS, fixedWidth: true },
};

/** CH-8.1.6, 8.1.7: то же на 375 — лист во всю ширину, строки 44, строки клавиш нет. */
export const GroupsNarrow: Story = {
  args: {
    people: CHAT_OPTIONS,
    grouped: true,
    keysHint: KEYS,
    fixedWidth: true,
    presentation: 'sheet',
  },
};

/** AMBT-702, WikiEditBits: «@» вики — ровно 290 во всех состояниях; трекер — по содержимому до 340. */
export const WikiWidth: Story = {
  args: { fixedWidth: 290 },
};

/** CH-8.1.3: «Никого не нашли» с пояснением — заголовок 13/500 и строка --sub. */
export const EmptyWithDescription: Story = {
  args: {
    people: [],
    emptyDescription: 'Подсказываются только те, кто видит канал.',
    keysHint: KEYS,
    fixedWidth: true,
  },
};
