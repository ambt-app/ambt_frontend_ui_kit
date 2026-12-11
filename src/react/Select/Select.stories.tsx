import {
  LockIcon,
  TypeBugIcon,
  TypeEpicIcon,
  TypeStoryIcon,
  TypeSubtaskIcon,
  TypeTaskIcon,
} from '@ambt-app/icons/react';
import type { CSSProperties, ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Popover } from '../Popover';
import { PriorityIcon, type PriorityLevel } from '../PriorityIcon';
import type { SelectOption } from './model/types';
import { Select } from './Select';

const options = [
  { value: '1', label: 'Option 1' },
  { value: '2', label: 'Option 2' },
  { value: '3', label: 'Option 3' },
  { value: '4', label: 'Option 4' },
];

/** Стилистики из прототипа: свотч, пояснение под подписью и метка выбранного. */
const styleOptions = [
  { value: 'tool', label: 'Верстак', hint: 'плоскость, тонкие линии', swatch: '#2F7D46' },
  { value: 'brut', label: 'Бетон', hint: 'жёсткие рамки, плакат', swatch: '#C8A200' },
  { value: 'frost', label: 'Иней', hint: 'морозное стекло на сетке', swatch: '#3F6F52' },
  { value: 'glass', label: 'Линза', hint: 'мягкое стекло, округлость', swatch: '#527A8A' },
];

/** Длинный список для проверки предела в пять пунктов и внутреннего скролла. */
const longOptions = Array.from({ length: 100 }, (_, index) => {
  const n = index + 1;
  return { value: String(n), label: `Option ${n}` };
});

/** Исполнители поповера карточки задачи: инициалы слева, мета справа (прототип :1152, :1154). */
const assignees = [
  { value: 'none', label: 'Не назначен' },
  { value: 'ip', label: 'Иван Петров', initials: 'ИП' },
  { value: 'ms', label: 'Мария Смирнова', initials: 'МС', meta: 'текущий' },
  { value: 'ak', label: 'Алексей Козлов', initials: 'АК' },
];

/**
 * Метки поповера карточки: моно-подписи со счётчиком в мете (прототип :2650),
 * пункт-действие «Создать метку «…»» тоном accent (:2651) и «Без метки» тоном
 * muted (:2652). Список собирает потребитель; в продукте «Создать» бывает при
 * непустом поиске, а «Без метки» — при пустом, здесь они вместе как витрина.
 */
const labelOptions: SelectOption[] = [
  { value: 'import', label: 'импорт', mono: true, meta: '12' },
  { value: 'frontend', label: 'фронтенд', mono: true, meta: '8' },
  { value: 'backend', label: 'бэкенд', mono: true, meta: '5' },
  { value: 'create', label: 'Создать метку «ui-kit»', tone: 'accent', meta: 'новая' },
  { value: 'none', label: 'Без метки', tone: 'muted' },
];

/** Статусы задачи — селект в шапке шторки (прототип :1089). */
const statuses = [
  { value: 'backlog', label: 'Бэклог' },
  { value: 'doing', label: 'В работе' },
  { value: 'review', label: 'Ревью' },
  { value: 'done', label: 'Готово' },
];

/**
 * Поверхность поповера выбора (прототип :1146). Встроенный список своей
 * поверхности не имеет — в продукте её даёт контейнер; здесь только витрина.
 */
const popoverSurface: CSSProperties = {
  boxSizing: 'border-box',
  width: 280,
  padding: 8,
  border: 'var(--bw) solid var(--line)',
  borderRadius: 'var(--rc)',
  background: 'var(--sfDD)',
  boxShadow: 'var(--sh)',
};

const meta: Meta<typeof Select> = {
  title: 'UI/Select',
  component: Select,
  parameters: {
    layout: 'centered',
  },
  args: {
    label: 'Select Label',
    options,
    variant: 'default',
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['default', 'multi', 'search', 'multi-search'],
    },
    // ADR-058: `auto` — по ширине окна (лист уже 768), `panel` / `sheet` — вид
    // задан явно, чтобы увидеть лист на широком окне витрины.
    presentation: {
      control: 'inline-radio',
      options: ['auto', 'panel', 'sheet'],
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320, minHeight: 280 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Select>;

const Stack = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: 320 }}>{children}</div>
);

export const Default: Story = {};

export const ErrorState: Story = {
  name: 'Error',
  args: { error: 'Please select an option' },
};

export const Multi: Story = {
  args: {
    variant: 'multi',
    defaultValue: ['1', '2', '3', '4'],
  },
};

/** Открытый список со 100 опциями: видно пять пунктов, остальное — внутренний скролл. */
export const LongList: Story = {
  name: 'Long List',
  args: {
    options: longOptions,
    defaultOpen: true,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320, minHeight: 360 }}>
        <Story />
      </div>
    ),
  ],
};

/** Пункт с пояснением и цветным образцом — селект стилистики с экрана профиля. */
export const WithHints: Story = {
  name: 'With Hints',
  args: {
    label: 'Стилистика',
    options: styleOptions,
    defaultValue: 'tool',
    defaultOpen: true,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320, minHeight: 320 }}>
        <Story />
      </div>
    ),
  ],
};

/**
 * Поле у нижней кромки: панель не помещается снизу и раскрывается вверх.
 * Прокрутите превью, чтобы поле оказалось у края окна.
 */
export const FlipsUp: Story = {
  name: 'Flips Up',
  args: {
    options: longOptions,
    defaultOpen: true,
  },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', alignItems: 'flex-end', height: '100vh', padding: 16 }}>
        <div style={{ width: 320 }}>
          <Story />
        </div>
      </div>
    ),
  ],
};

export const Search: Story = {
  args: {
    variant: 'search',
  },
};

/** Локальный фильтр без совпадений — в listbox показывается emptyText. */
export const SearchEmpty: Story = {
  name: 'Search Empty',
  args: {
    variant: 'search',
    defaultOpen: true,
    defaultSearchValue: 'zzzz',
  },
};

export const SearchError: Story = {
  args: {
    variant: 'search',
    error: 'Please select an option',
  },
};

export const MultiSearch: Story = {
  args: {
    variant: 'multi-search',
    defaultValue: ['1', '2', '3', '4'],
  },
};

/**
 * Селект в узкой прокручиваемой коробке — как в модалке отдела. Скрытая строка
 * замера чипов абсолютная и шириной `max-content`: без отсечения она вылезала за
 * поле и давала коробке горизонтальную прокрутку. Полоски внизу быть не должно.
 */
export const MultiSearchInNarrowBox: Story = {
  args: {
    variant: 'multi-search',
    defaultValue: ['1', '2', '3', '4'],
  },
  render: (args) => (
    <div
      style={{
        boxSizing: 'border-box',
        flexShrink: 0,
        width: 340,
        overflow: 'auto',
        padding: 8,
        border: '1px solid currentColor',
      }}
    >
      <Select {...args} options={options} label="Участники" />
    </div>
  ),
};

export const MultiSearchError: Story = {
  args: {
    variant: 'multi-search',
    defaultValue: ['1', '2'],
    error: 'Please select an option',
  },
};

export const Controlled: Story = {
  render: () => {
    const [value, setValue] = useState<string | string[]>('1');
    return <Select label="Select Label" options={options} value={value} onChange={setValue} />;
  },
};

/** Async/controlled search: родитель фильтрует options с задержкой, Select не режет список повторно. */
export const SearchAsync: Story = {
  name: 'Search Async',
  render: () => {
    const [searchValue, setSearchValue] = useState('');
    const [filtered, setFiltered] = useState(options);
    const [value, setValue] = useState<string | string[] | undefined>();
    const timerRef = useRef<number | undefined>(undefined);

    const onSearchChange = (query: string) => {
      setSearchValue(query);
      // Имитация server-side фильтра; debounce — на стороне потребителя.
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        const normalized = query.trim().toLowerCase();
        setFiltered(
          normalized
            ? options.filter((option) => option.label.toLowerCase().includes(normalized))
            : options,
        );
      }, 400);
    };

    return (
      <Select
        label="Async search"
        variant="search"
        options={filtered}
        value={value}
        onChange={setValue}
        searchValue={searchValue}
        onSearchChange={onSearchChange}
        placeholder="Type to filter remotely..."
      />
    );
  },
};

export const AllVariants: Story = {
  render: () => (
    <Stack>
      <Select label="Default" options={options} />
      <Select label="Multi" variant="multi" options={options} defaultValue={['1', '2']} />
      <Select label="Search" variant="search" options={options} />
      <Select
        label="Multi Search"
        variant="multi-search"
        options={options}
        defaultValue={['1', '2']}
      />
      <Select label="Error" options={options} error="Please select an option" />
    </Stack>
  ),
};

/**
 * Встроенный список — поповер выбора в карточке задачи: строка поиска и список
 * на месте, без поля и портала. Текущее значение — подложка --s2 и мета
 * «текущий», активный пункт клавиатуры — рамка --accT.
 */
export const Embedded: Story = {
  render: () => {
    const [value, setValue] = useState<string | string[]>('ms');
    return (
      <div style={popoverSurface}>
        <Select
          embedded
          aria-label="Исполнитель"
          placeholder="Найти участника…"
          options={assignees}
          value={value}
          onChange={setValue}
        />
      </div>
    );
  },
};

/**
 * Фото для сторис — рисунок в data-URI, без сети; `/broken-photo.png` не
 * грузится и показывает откат на инициалы (AMBT-481).
 */
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#8fa89a"/><circle cx="48" cy="38" r="18" fill="#e9dccb"/><path d="M14 96c4-22 18-32 34-32s30 10 34 32z" fill="#3d5a4c"/></svg>',
)}`;
const BROKEN_PHOTO = '/broken-photo.png';

/** AMBT-481: фото исполнителя в плашке 20; битая ссылка — инициалы. */
export const EmbeddedPhotos: Story = {
  name: 'Embedded Photos',
  render: () => (
    <div style={popoverSurface}>
      <Select
        embedded
        aria-label="Исполнитель"
        placeholder="Найти участника…"
        options={[
          { value: 'none', label: 'Не назначен' },
          { value: 'ip', label: 'Иван Петров', initials: 'ИП', avatarSrc: PHOTO },
          { value: 'ms', label: 'Мария Смирнова', initials: 'МС', avatarSrc: BROKEN_PHOTO },
          { value: 'ak', label: 'Алексей Козлов', initials: 'АК' },
        ]}
        defaultValue="ip"
      />
    </div>
  ),
};

/** NF-33.4 (ADR-093, р. 7): пикер исполнителя — метка «Гость» сразу за именем. */
export const EmbeddedGuest: Story = {
  name: 'Embedded Guest',
  render: () => (
    <div style={popoverSurface}>
      <Select
        embedded
        aria-label="Исполнитель"
        placeholder="Поиск участника"
        optionStyle="picker"
        options={[
          { value: 'none', label: 'Не назначен', tone: 'muted' },
          {
            value: 'am',
            label: 'А. Морозов',
            initials: 'АМ',
            avatarSrc: PHOTO,
            badge: 'Гость',
            meta: 'текущий',
          },
          { value: 'kk', label: 'К. Кузнецова', initials: 'КК' },
          { value: 'mo', label: 'М. Орлов', initials: 'МО' },
        ]}
        defaultValue="am"
      />
    </div>
  ),
};

/** Встроенный список без совпадений — emptyText (прототип :1157). */
export const EmbeddedEmpty: Story = {
  name: 'Embedded Empty',
  render: () => (
    <div style={popoverSurface}>
      <Select
        embedded
        aria-label="Метка"
        options={options}
        defaultSearchValue="zzz"
        emptyText="Меток пока нет"
      />
    </div>
  ),
};

/**
 * Встроенный список меток: моно-подписи с метой-счётчиком, «Создать метку
 * «ui-kit»» тоном accent и «Без метки» тоном muted (прототип :2650–:2652).
 * Тон и моно красят только подпись — мета остаётся --sub.
 */
export const EmbeddedLabels: Story = {
  name: 'Embedded Labels',
  render: () => {
    const [value, setValue] = useState<string | string[]>('import');
    return (
      <div style={popoverSurface}>
        <Select
          embedded
          aria-label="Метка"
          placeholder="Найти или создать метку"
          options={labelOptions}
          value={value}
          onChange={setValue}
        />
      </div>
    );
  },
};

/**
 * Лист снизу на узком экране (ADR-058). `presentation="auto"` сам рисует его уже
 * 768; здесь вид задан явно, чтобы лист был виден на любом окне. Заголовок —
 * подпись поля, пункты — пункты листа меню (56, кегль 15, линии во всю ширину),
 * подсказка растит пункт от 56. Закрывают выбор, нажатие на затемнение и Esc;
 * прокрутка страницы лист не закрывает.
 */
export const Sheet: Story = {
  args: {
    label: 'Стилистика',
    options: styleOptions,
    defaultValue: 'tool',
    presentation: 'sheet',
  },
};

/**
 * Поиск в листе: поле остаётся кнопкой с чипами, строка поиска — первой
 * строкой листа и получает фокус на открытии. Шапка листа (ручка, заголовок,
 * строка) стоит на месте, прокручивается только длинный список под ней. Набор
 * в поиске лист не сжимает: открытый, он держит достигнутую высоту.
 */
export const SearchSheet: Story = {
  name: 'Search Sheet',
  args: {
    label: 'Участники',
    variant: 'multi-search',
    options: longOptions,
    defaultValue: ['1', '2'],
    placeholder: 'Найти участника…',
    presentation: 'sheet',
  },
};

/** Компактное поле — селект статуса в шапке шторки (прототип :1087–1092). */
export const Compact: Story = {
  render: () => {
    const [value, setValue] = useState<string | string[]>('doing');
    return (
      <Select
        size="compact"
        aria-label="Статус"
        options={statuses}
        value={value}
        onChange={setValue}
      />
    );
  },
};

const roles = [
  { value: 'reader', label: 'Читает' },
  { value: 'editor', label: 'Правит' },
  { value: 'manager', label: 'Управляет' },
];

/**
 * Тач-цель 44 ниже 768 — селект роли участника вики (WK-28.2, AMBT-117). На 768
 * и шире поле ровно обычное: сузьте окно витрины, чтобы увидеть 44.
 */
export const Touch: Story = {
  render: () => {
    const [value, setValue] = useState<string | string[]>('editor');
    return (
      <div style={{ width: 132 }}>
        <Select size="touch" aria-label="Роль" options={roles} value={value} onChange={setValue} />
      </div>
    );
  },
};

const roleHints = [
  { value: 'reader', label: 'Читает', hint: 'Только чтение и история' },
  {
    value: 'editor',
    label: 'Правит',
    hint: 'Всё со страницами: создание, правка, перенос, корзина',
  },
  { value: 'manager', label: 'Управляет', hint: 'Плюс настройки и участники пространства' },
];

/**
 * Список роли участника вики (WK-28.4, AMBT-147): поле 132 у правого края строки,
 * панель 300 (`dropdownWidth="wide"`) вровень с правым краем поля
 * (`dropdownAlign="end"`), строки пикера с пояснением второй строкой. Ниже 768 —
 * лист K-17 (WK-28.8).
 */
export const RoleWideEnd: Story = {
  render: () => {
    const [value, setValue] = useState<string | string[]>('manager');
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end', maxWidth: 680 }}>
        <div style={{ width: 132 }}>
          <Select
            aria-label="Роль: Т. Алиев"
            options={roleHints}
            optionStyle="picker"
            dropdownWidth="wide"
            dropdownAlign="end"
            value={value}
            onChange={setValue}
          />
        </div>
      </div>
    );
  },
};

/**
 * Иконки типов — витрина: цвета по ADR-061 (решение 2), форма — главный признак.
 * В продукте резолвер типа живёт у потребителя; кит глифов в строку не зашивает.
 */
const TYPE_ICONS: Record<string, { Icon: typeof TypeEpicIcon; color: string }> = {
  epic: { Icon: TypeEpicIcon, color: 'var(--accT)' },
  story: { Icon: TypeStoryIcon, color: 'var(--ok)' },
  task: { Icon: TypeTaskIcon, color: 'var(--sub)' },
  bug: { Icon: TypeBugIcon, color: 'var(--err)' },
  sub: { Icon: TypeSubtaskIcon, color: 'var(--sub)' },
};

const typeOf = (option: SelectOption): string | undefined =>
  (option as SelectOption & { type?: string }).type;

const renderTypeIcon = (option: SelectOption): ReactNode => {
  const type = typeOf(option);
  const entry = type ? TYPE_ICONS[type] : undefined;
  if (!entry) {
    return null;
  }
  // Погашенный пункт — иконка --sub вместе с подписью (кадр K-17).
  return (
    <entry.Icon
      aria-hidden="true"
      style={{ color: option.disabled ? 'var(--sub)' : entry.color }}
    />
  );
};

/**
 * «Тип» у задачи с подзадачами (NFPopover `v=type`, `from=midSubs`) и в эпике —
 * у «Бага» последствие `warn`, чтобы в листе было что прочесть описанием.
 */
const typePicker: (SelectOption & { type: string })[] = [
  {
    value: 'epic',
    type: 'epic',
    label: 'Эпик',
    disabled: true,
    hint: 'У задачи 3 подзадачи — у эпика подзадач не бывает',
  },
  { value: 'story', type: 'story', label: 'История' },
  { value: 'task', type: 'task', label: 'Задача' },
  // Последствие у выбираемого пункта — второй строкой и в панели, и в листе.
  { value: 'bug', type: 'bug', label: 'Баг', hint: 'Эпик DEV-3 будет снят', hintTone: 'warn' },
  {
    value: 'sub',
    type: 'sub',
    label: 'Подзадача',
    disabled: true,
    hint: 'У задачи свои подзадачи — вложенность только в один уровень',
  },
];

/** «Тип» у задачи в эпике: последствия выбора — `warn` (NFPopover `from=mid`). */
const typeConsequences: (SelectOption & { type: string })[] = [
  { value: 'epic', type: 'epic', label: 'Эпик', hint: 'Эпик DEV-3 будет снят', hintTone: 'warn' },
  { value: 'story', type: 'story', label: 'История' },
  { value: 'task', type: 'task', label: 'Задача' },
  { value: 'bug', type: 'bug', label: 'Баг' },
  {
    value: 'sub',
    type: 'sub',
    label: 'Подзадача',
    hint: 'Нужна родительская задача на этой доске. Эпик DEV-3 будет снят',
    hintTone: 'warn',
  },
];

/**
 * «Тип» у бага с серьёзностью (NF-02.8…02.10, ADR-077 р. 3): у не-багов вторая
 * строка `--warn` «Серьёзность «…» будет снята», вместе со снятием эпика — обе
 * причины через точку (NFPopover `from=bugSevEpic`).
 */
const typeBugSeverity: (SelectOption & { type: string })[] = [
  {
    value: 'epic',
    type: 'epic',
    label: 'Эпик',
    hint: 'Эпик DEV-3 будет снят. Серьёзность «Критичный» будет снята',
    hintTone: 'warn',
  },
  {
    value: 'story',
    type: 'story',
    label: 'История',
    hint: 'Серьёзность «Критичный» будет снята',
    hintTone: 'warn',
  },
  {
    value: 'task',
    type: 'task',
    label: 'Задача',
    hint: 'Серьёзность «Критичный» будет снята',
    hintTone: 'warn',
  },
  { value: 'bug', type: 'bug', label: 'Баг' },
  {
    value: 'sub',
    type: 'sub',
    label: 'Подзадача',
    hint: 'Нужна родительская задача на этой доске. Эпик DEV-3 будет снят. Серьёзность «Критичный» будет снята',
    hintTone: 'warn',
  },
];

/** «Эпик»: «Без эпика», отбивка, эпики доски с ключом (NFPopover `v=epic`). */
const epicPicker: (SelectOption & { type?: string })[] = [
  { value: '', label: 'Без эпика' },
  {
    value: 'dev-3',
    type: 'epic',
    keyLabel: 'DEV-3',
    label: 'Онбординг новых команд',
    separatorBefore: true,
  },
  { value: 'dev-7', type: 'epic', keyLabel: 'DEV-7', label: 'Переезд на новый кластер' },
  { value: 'dev-40', type: 'epic', keyLabel: 'DEV-40', label: 'Миграция отчётов' },
  { value: 'dev-44', type: 'epic', keyLabel: 'DEV-44', label: 'Платёжный модуль' },
  { value: 'dev-52', type: 'epic', keyLabel: 'DEV-52', label: 'Единый вход для партнёров' },
];

/** Якорь поповера в витрине — кнопка, которая его и открывает. */
const PickerPopover = ({
  label,
  presentation,
  children,
}: {
  label: string;
  presentation: 'panel' | 'sheet';
  children: ReactNode;
}) => {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  return (
    <>
      <button type="button" onClick={(event) => setAnchor(event.currentTarget)}>
        {label}
      </button>
      <Popover
        open={anchor !== null}
        anchor={anchor}
        width={300}
        label={label}
        presentation={presentation}
        onClose={() => setAnchor(null)}
      >
        {children}
      </Popover>
    </>
  );
};

/**
 * Строки пикера K-17 (`optionStyle="picker"`) — «Тип» у задачи с подзадачами:
 * точка у выбранного слева, иконка типа, погашенные пункты на месте с причиной
 * второй строкой (от 768). Строки поиска нет (`searchable={false}`, кадр NF-02):
 * фокус и стрелки — у самого списка.
 */
export const PickerType: Story = {
  name: 'Picker · Тип',
  render: () => {
    const [value, setValue] = useState<string | string[]>('task');
    return (
      <div style={{ ...popoverSurface, width: 300 }}>
        <Select
          embedded
          searchable={false}
          aria-label="Тип"
          optionStyle="picker"
          options={typePicker}
          value={value}
          onChange={setValue}
          renderOptionIcon={renderTypeIcon}
        />
      </div>
    );
  },
};

/** «Тип» у задачи в эпике: последствия выбора второй строкой `--warn`. */
export const PickerTypeConsequences: Story = {
  name: 'Picker · Тип · последствия',
  render: () => (
    <div style={{ ...popoverSurface, width: 300 }}>
      <Select
        embedded
        searchable={false}
        aria-label="Тип"
        optionStyle="picker"
        options={typeConsequences}
        value="task"
        renderOptionIcon={renderTypeIcon}
      />
    </div>
  ),
};

/**
 * «Эпик»: «Без эпика» без иконки, отбивка группы, ключ задачи моно перед
 * названием и строка состояния под списком.
 */
export const PickerEpic: Story = {
  name: 'Picker · Эпик',
  render: () => {
    const [value, setValue] = useState<string | string[]>('dev-3');
    return (
      <div style={{ ...popoverSurface, width: 380 }}>
        <Select
          embedded
          aria-label="Эпик"
          placeholder="Поиск эпика на этой доске"
          optionStyle="picker"
          options={epicPicker}
          value={value}
          onChange={setValue}
          renderOptionIcon={renderTypeIcon}
          footer="Показаны первые 20 — уточните запрос"
        />
      </div>
    );
  },
};

/**
 * Поле формы со строками пикера («Эпик» в «Новой задаче»): панель у поля. В ней
 * три пункта и отбивка группы — панель обязана вместить их без полосы прокрутки
 * (приёмка C-21, F1: замер терял отбивку, и список выходил на 9 выше окна).
 */
export const PickerField: Story = {
  name: 'Picker · поле',
  render: () => {
    const [value, setValue] = useState<string | string[]>('');
    return (
      <div style={{ width: 320 }}>
        <Select
          label="Эпик"
          optionStyle="picker"
          options={epicPicker.slice(0, 3)}
          value={value}
          onChange={setValue}
          renderOptionIcon={renderTypeIcon}
        />
      </div>
    );
  },
};

/**
 * Лист поповера (ниже 768): строки от 44, невыбираемых пунктов нет (K-17),
 * последствие выбора — второй строкой, как в панели (NF-02.10). Вид задан явно,
 * чтобы лист был виден на любом окне.
 */
export const PickerSheet: Story = {
  name: 'Picker · лист',
  render: () => {
    const [value, setValue] = useState<string | string[]>('task');
    return (
      <PickerPopover label="Тип" presentation="sheet">
        <Select
          embedded
          searchable={false}
          aria-label="Тип"
          optionStyle="picker"
          options={typePicker}
          value={value}
          onChange={setValue}
          renderOptionIcon={renderTypeIcon}
        />
      </PickerPopover>
    );
  },
};

/**
 * Лист «Тип» у бага с серьёзностью на 375 (NF-02.10): у каждого не-бага вторая
 * строка `--warn` — что снимет выбор; длинная строка переносится, точка и иконка
 * стоят по первой строке.
 */
export const PickerSheetConsequences: Story = {
  name: 'Picker · Тип · последствия · лист',
  render: () => {
    const [value, setValue] = useState<string | string[]>('bug');
    return (
      <PickerPopover label="Тип" presentation="sheet">
        <Select
          embedded
          searchable={false}
          aria-label="Тип"
          optionStyle="picker"
          options={typeBugSeverity}
          value={value}
          onChange={setValue}
          renderOptionIcon={renderTypeIcon}
        />
      </PickerPopover>
    );
  },
};

/** Лист поповера «Эпик» со строкой состояния. */
export const PickerEpicSheet: Story = {
  name: 'Picker · Эпик · лист',
  render: () => (
    <PickerPopover label="Эпик" presentation="sheet">
      <Select
        embedded
        aria-label="Эпик"
        placeholder="Поиск эпика на этой доске"
        optionStyle="picker"
        options={epicPicker}
        value="dev-3"
        renderOptionIcon={renderTypeIcon}
        footer="Показаны первые 20 — уточните запрос"
      />
    </PickerPopover>
  ),
};

/** Уровни приоритета «Новой задачи» (ADR-077 р. 1): «Без приоритета» и пять уровней. */
const priorityOptions: SelectOption[] = [
  { value: '', label: 'Без приоритета' },
  { value: 'highest', label: 'Наивысший', separatorBefore: true },
  { value: 'high', label: 'Высокий' },
  { value: 'medium', label: 'Средний' },
  { value: 'low', label: 'Низкий' },
  { value: 'lowest', label: 'Наименьший' },
];

/** Значок уровня — рисунок: уровень назван подписью. «Без приоритета» — без значка. */
const renderPriorityIcon = (option: SelectOption): ReactNode =>
  option.value ? <PriorityIcon level={option.value as PriorityLevel} decorative /> : null;

/**
 * Значок выбранного в закрытом поле (`renderValueIcon`) — «Новая задача», поле
 * «Приоритет» (TW-13.36…13.38): значок уровня 16 перед подписью, зазор 8 — поля.
 * В списке тот же значок даёт `renderOptionIcon` строк пикера.
 */
export const ValueIcon: Story = {
  name: 'Значок в поле · Приоритет',
  render: () => {
    const [value, setValue] = useState<string | string[]>('high');
    return (
      <div style={{ width: 320 }}>
        <Select
          label="Приоритет"
          optionStyle="picker"
          options={priorityOptions}
          value={value}
          onChange={setValue}
          renderOptionIcon={renderPriorityIcon}
          renderValueIcon={renderPriorityIcon}
        />
      </div>
    );
  },
};

/**
 * NF-31.5 (ADR-091, р. 12): выбор доски — замок 13 справа от названия, перед
 * ключом, у закрытых досок (`renderOptionBadge`). Имя значка — «Закрытая доска».
 */
export const BoardWithLock: Story = {
  args: {
    label: 'Доска',
    defaultValue: 'dev',
    options: [
      { value: 'dev', label: 'Разработка', meta: 'DEV' },
      { value: 'ops', label: 'Эксплуатация', meta: 'OPS' },
      { value: 'fin', label: 'Финансы', meta: 'FIN' },
    ],
    renderOptionBadge: (option) =>
      option.value === 'fin' ? (
        <span role="img" aria-label="Закрытая доска">
          <LockIcon aria-hidden />
        </span>
      ) : null,
  },
};
