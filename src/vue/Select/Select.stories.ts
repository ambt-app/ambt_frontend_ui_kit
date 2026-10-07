import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import type { SelectOption, SelectProps } from './model/types';
import Select from './Select.vue';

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
const popoverSurface =
  'box-sizing:border-box;width:280px;padding:8px;border:var(--bw) solid var(--line);border-radius:var(--rc);background:var(--sfDD);box-shadow:var(--sh)';

const meta = {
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
    // Вид списка (ADR-058): `auto` — панель от 768 и лист снизу уже.
    presentation: {
      control: 'inline-radio',
      options: ['auto', 'panel', 'sheet'],
    },
  },
  decorators: [
    () => ({
      template: '<div style="width: 320px; min-height: 280px"><story /></div>',
    }),
  ],
} satisfies Meta<SelectProps>;

export default meta;

type Story = StoryObj<typeof meta>;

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
    () => ({
      template: '<div style="width: 320px; min-height: 360px"><story /></div>',
    }),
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
    () => ({
      template: '<div style="width: 320px; min-height: 320px"><story /></div>',
    }),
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
    () => ({
      template:
        '<div style="display:flex;align-items:flex-end;height:100vh;padding:16px"><div style="width:320px"><story /></div></div>',
    }),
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

export const MultiSearchError: Story = {
  args: {
    variant: 'multi-search',
    defaultValue: ['1', '2'],
    error: 'Please select an option',
  },
};

export const Controlled: Story = {
  render: () => ({
    components: { Select },
    setup: () => {
      const value = ref<string | string[]>('1');
      return { value, options };
    },
    template: `
      <Select
        label="Select Label"
        :options="options"
        v-model="value"
      />
    `,
  }),
};

/** Async/controlled search: родитель фильтрует options с задержкой, Select не режет список повторно. */
export const SearchAsync: Story = {
  name: 'Search Async',
  render: () => ({
    components: { Select },
    setup: () => {
      const searchValue = ref('');
      const filtered = ref(options);
      const value = ref<string | string[] | undefined>();
      let timer: number | undefined;

      const onSearchChange = (query: string) => {
        searchValue.value = query;
        // Имитация server-side фильтра; debounce — на стороне потребителя.
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          const normalized = query.trim().toLowerCase();
          filtered.value = normalized
            ? options.filter((option) => option.label.toLowerCase().includes(normalized))
            : options;
        }, 400);
      };

      return { searchValue, filtered, value, onSearchChange };
    },
    template: `
      <Select
        label="Async search"
        variant="search"
        :options="filtered"
        v-model="value"
        :search-value="searchValue"
        placeholder="Type to filter remotely..."
        @update:search-value="onSearchChange"
      />
    `,
  }),
};

export const AllVariants: Story = {
  render: () => ({
    components: { Select },
    setup: () => ({ options }),
    template: `
      <div style="display: flex; flex-direction: column; gap: 24px; width: 320px">
        <Select label="Default" :options="options" />
        <Select label="Multi" variant="multi" :options="options" :default-value="['1', '2']" />
        <Select label="Search" variant="search" :options="options" />
        <Select
          label="Multi Search"
          variant="multi-search"
          :options="options"
          :default-value="['1', '2']"
        />
        <Select label="Error" :options="options" error="Please select an option" />
      </div>
    `,
  }),
};

/**
 * Встроенный список — поповер выбора в карточке задачи: строка поиска и список
 * на месте, без поля и телепорта. Текущее значение — подложка --s2 и мета
 * «текущий», активный пункт клавиатуры — рамка --accT.
 */
export const Embedded: Story = {
  render: () => ({
    components: { Select },
    setup: () => {
      const value = ref<string | string[]>('ms');
      return { value, assignees, popoverSurface };
    },
    template: `
      <div :style="popoverSurface">
        <Select
          v-model="value"
          embedded
          aria-label="Исполнитель"
          placeholder="Найти участника…"
          :options="assignees"
        />
      </div>
    `,
  }),
};

/** Встроенный список без совпадений — emptyText (прототип :1157). */
export const EmbeddedEmpty: Story = {
  name: 'Embedded Empty',
  render: () => ({
    components: { Select },
    setup: () => ({ options, popoverSurface }),
    template: `
      <div :style="popoverSurface">
        <Select
          embedded
          aria-label="Метка"
          :options="options"
          default-search-value="zzz"
          empty-text="Меток пока нет"
        />
      </div>
    `,
  }),
};

/**
 * Встроенный список меток: моно-подписи с метой-счётчиком, «Создать метку
 * «ui-kit»» тоном accent и «Без метки» тоном muted (прототип :2650–:2652).
 * Тон и моно красят только подпись — мета остаётся --sub.
 */
export const EmbeddedLabels: Story = {
  name: 'Embedded Labels',
  render: () => ({
    components: { Select },
    setup: () => {
      const value = ref<string | string[]>('import');
      return { value, labelOptions, popoverSurface };
    },
    template: `
      <div :style="popoverSurface">
        <Select
          v-model="value"
          embedded
          aria-label="Метка"
          placeholder="Найти или создать метку"
          :options="labelOptions"
        />
      </div>
    `,
  }),
};

/**
 * Лист снизу на узком экране (ADR-058). `presentation="auto"` сам рисует его
 * уже 768; здесь вид задан явно, чтобы лист был виден на любом окне. Заголовок
 * листа — подпись поля, пункты — пункты листа меню: высота 56, кегль 15,
 * подсказка второй строкой. Закрывают выбор, нажатие на затемнение и Esc;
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
 * Поиск в листе: поле остаётся кнопкой с чипами, строка поиска — первой строкой
 * листа и получает фокус на открытии. Шапка листа (ручка, заголовок, строка)
 * стоит на месте, прокручивается только длинный список под ней. Набор в поиске
 * лист не сжимает: открытый, он держит достигнутую высоту.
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
  render: () => ({
    components: { Select },
    setup: () => {
      const value = ref<string | string[]>('doing');
      return { value, statuses };
    },
    template: `
      <Select v-model="value" size="compact" aria-label="Статус" :options="statuses" />
    `,
  }),
};
