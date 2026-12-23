import { CheckIcon, MoreIcon } from '@ambt-app/icons/vue';
import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { computed, defineComponent, type PropType, ref } from 'vue';
import Button from '../Button';
import ButtonGroup from '../ButtonGroup';
import PriorityIcon from '../PriorityIcon/PriorityIcon.vue';
import SelectButton from '../SelectButton';
import Separator from '../Separator';
import Menu from './Menu.vue';
import MenuGroup from './MenuGroup.vue';
import MenuItem from './MenuItem.vue';
import type { MenuAnchor, MenuPresentation } from './model/types';
import { useContextMenuPoint } from './useContextMenuPoint';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Menu> = {
  title: 'UI/Menu',
  component: Menu,
  parameters: {
    // Меню само себе раскладка: панель `fixed` от якоря или от курсора.
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof Menu>;

type Sub = 'col' | 'board' | null;

/**
 * Меню задачи прототипа (:2339–2375): подменю колонок и досок подменяют список
 * (:2352–2362), «‹» возвращает (:2399), у списка досок пояснение (:2362).
 */
const TaskMenu = defineComponent({
  components: { Menu, MenuItem, Separator },
  props: {
    anchor: { type: Object as PropType<MenuAnchor | null>, default: null },
    initialSub: { type: String as PropType<Sub>, default: null },
    canArchive: { type: Boolean, default: true },
    /** В подменю досок — доска без колонок, погашенная с подсказкой. */
    withEmptyBoard: { type: Boolean, default: false },
    presentation: { type: String as PropType<MenuPresentation>, default: 'auto' },
  },
  emits: ['close'],
  setup(props, { emit }) {
    const sub = ref<Sub>(props.initialSub);
    const close = () => {
      sub.value = props.initialSub;
      emit('close');
    };
    const back = () => {
      sub.value = null;
    };
    return {
      sub,
      close,
      back,
      columns: ['Бэклог', 'В работе', 'Ревью', 'Готово'],
      boards: computed(() => [
        { key: 'DEV', name: 'Разработка', empty: false },
        { key: 'OPS', name: 'Операции', empty: false },
        { key: 'DES', name: 'Дизайн', empty: false },
        // Доска без колонок: задачу на неё не перенести — принять её некуда.
        ...(props.withEmptyBoard ? [{ key: 'MKT', name: 'Маркетинг', empty: true }] : []),
      ]),
      emptyBoardHint: 'В доске нет колонок — задачу принять некуда',
    };
  },
  template: `
    <Menu
      :open="anchor !== null"
      :anchor="anchor"
      label="Действия с задачей"
      :title="sub === 'col' ? 'Перенести в колонку' : sub === 'board' ? 'Перенести на доску' : 'DEV-14 · Починить импорт CSV'"
      :on-back="sub ? back : undefined"
      back-label="Назад"
      close-label="Закрыть"
      :note="sub === 'board' ? 'Ключ не меняется: DEV-14 останется DEV-14' : undefined"
      :presentation="presentation"
      @close="close"
    >
      <template v-if="sub === 'col'">
        <MenuItem v-for="column in columns" :key="column" :disabled="column === 'В работе'">
          {{ column === 'В работе' ? column + ' · текущая' : column }}
        </MenuItem>
      </template>
      <template v-else-if="sub === 'board'">
        <MenuItem
          v-for="board in boards"
          :key="board.key"
          :disabled="board.key === 'DEV' || board.empty"
          :hint="board.empty ? emptyBoardHint : undefined"
        >
          {{ board.key === 'DEV' ? board.key + ' · текущая' : board.key + ' · ' + board.name }}
        </MenuItem>
      </template>
      <template v-else>
        <MenuItem>Открыть задачу</MenuItem>
        <MenuItem>Взять себе</MenuItem>
        <MenuItem submenu @click="sub = 'col'">Перенести в колонку</MenuItem>
        <MenuItem submenu @click="sub = 'board'">Перенести на доску</MenuItem>
        <MenuItem>Копировать ссылку</MenuItem>
        <Separator />
        <MenuItem v-if="canArchive" tone="danger">В архив</MenuItem>
        <MenuItem v-else disabled>В архив — доступно владельцу и администратору</MenuItem>
      </template>
    </Menu>
  `,
});

/** Карточка задачи: «⋯» в углу, правый клик по телу — то же меню в точке. */
const CARD = `
  <div
    style="width: 296px; box-sizing: border-box; padding: 12px 13px; border: var(--bw) solid var(--line); border-radius: var(--rc); background: var(--surface); color: var(--ink); user-select: none"
    @contextmenu="onContext"
  >
    <div style="display: flex; justify-content: space-between; align-items: center">
      <span style="font-family: var(--fm); color: var(--accT)">DEV-14</span>
      <Button v-if="withDots" variant="ghost" size="small" aria-haspopup="menu" @click="onDots">⋯</Button>
    </div>
    <div style="margin-top: 7px; font-size: 13px">Починить импорт CSV</div>
  </div>
`;

const useAnchor = (withDots = true) => {
  const anchor = ref<MenuAnchor | null>(null);
  const onDots = (event: MouseEvent) => {
    const target = event.currentTarget as HTMLElement;
    anchor.value = anchor.value ? null : target;
  };
  const close = () => {
    anchor.value = null;
  };
  return { anchor, onDots, close, withDots, onContext: () => {} };
};

/** Меню у кнопки «⋯»: правый край по кнопке, фокус на первом пункте, ↑↓ и Esc. */
export const AtButton: Story = {
  render: () => ({
    components: { Button, TaskMenu },
    setup: () => useAnchor(),
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
        ${CARD}
        <TaskMenu :anchor="anchor" @close="close" />
      </div>
    `,
  }),
};

/**
 * Правый клик по карточке — меню в точке курсора. Клавиатуры у него нет, касание
 * его не открывает. Правый клик по другой карточке переносит меню.
 */
export const AtPoint: Story = {
  render: () => ({
    components: { Button, TaskMenu },
    setup: () => {
      const state = useAnchor(false);
      const contextPoint = useContextMenuPoint();
      const onContext = (event: MouseEvent) => {
        const point = contextPoint(event);
        if (point) {
          state.anchor.value = point;
        }
      };
      return { ...state, onContext };
    },
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
        <div style="display: flex; gap: 16px; flex-wrap: wrap">
          ${CARD}
          ${CARD}
        </div>
        <TaskMenu :anchor="anchor" @close="close" />
      </div>
    `,
  }),
};

/** Подменю на месте: «‹» в шапке возвращает к списку, высота перемеряется. */
export const Submenu: Story = {
  render: () => ({
    components: { Button, TaskMenu },
    setup: () => useAnchor(),
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
        <Button variant="secondary" @click="onDots">Перенести в колонку</Button>
        <TaskMenu :anchor="anchor" initial-sub="col" @close="close" />
      </div>
    `,
  }),
};

/** Пояснение под списком досок (прототип :2362): разделитель и блок 11px. */
export const WithNote: Story = {
  render: () => ({
    components: { Button, TaskMenu },
    setup: () => useAnchor(),
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
        <Button variant="secondary" @click="onDots">Перенести на доску</Button>
        <TaskMenu :anchor="anchor" initial-sub="board" @close="close" />
      </div>
    `,
  }),
};

/**
 * Недоступный пункт (прототип :2374): на месте, серый, не выбирается. У меню от
 * «⋯» стрелки встают и на него — скринридер читает «недоступно» (WAI-ARIA APG).
 */
export const DisabledItem: Story = {
  render: () => ({
    components: { Button, TaskMenu },
    setup: () => useAnchor(),
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
        ${CARD}
        <TaskMenu :anchor="anchor" :can-archive="false" @close="close" />
      </div>
    `,
  }),
};

/**
 * Подсказка второй строкой у пункта — ось кита, у прототипа её нет (решение
 * владельца 15.09). Доска без колонок в подменю «Перенести на доску» погашена, и
 * причина стоит под подписью, а не во всплывающем `title`, которого на телефоне
 * не видно. У меню от «⋯» стрелки встают на погашенный пункт, и скринридер
 * читает подсказку описанием. Подсказка не тускнеет вместе с подписью: мелкий
 * текст держит 4.5:1 (ADR-034). Проп `hint` или слот `#hint`.
 */
export const ItemHint: Story = {
  render: () => ({
    components: { Button, TaskMenu },
    setup: () => useAnchor(),
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
        <Button variant="secondary" @click="onDots">Перенести на доску</Button>
        <TaskMenu :anchor="anchor" initial-sub="board" with-empty-board @close="close" />
      </div>
    `,
  }),
};

/** Подсказка пункта в листе снизу: кегль соразмерен пункту 15px, пункт растёт от 56. */
export const ItemHintSheet: Story = {
  render: () => ({
    components: { Button, TaskMenu },
    setup: () => useAnchor(),
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
        <Button variant="secondary" @click="onDots">Перенести на доску</Button>
        <TaskMenu
          :anchor="anchor"
          initial-sub="board"
          with-empty-board
          presentation="sheet"
          @close="close"
        />
      </div>
    `,
  }),
};

/**
 * Лист снизу на узком экране (прототип :1392–1409). `presentation="auto"` сам
 * рисует его уже 768; здесь вид задан явно, чтобы лист был виден на любом окне.
 */
export const Sheet: Story = {
  render: () => ({
    components: { Button, TaskMenu },
    setup: () => useAnchor(),
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
        ${CARD}
        <TaskMenu :anchor="anchor" presentation="sheet" @close="close" />
      </div>
    `,
  }),
};

/**
 * Шапка доски прототипа (:436–458): фильтр исполнителя (:438–444) и «Ещё ▾»
 * (:448–455) — оба меню обликом `toolbar`.
 *
 * Выбранный исполнитель отмечен `CheckIcon` в слоте `#icon`; у остальных слот
 * передан пустым, иначе подпись выбранного стояла бы правее прочих. Отступление
 * от :442 (ADR-032, решение 3): у прототипа колонка отметки 14px с «●»
 * моноширинным 11px цветом --accT, у слота `#icon` — 16px и иконка тоном пункта,
 * подпись сдвинута на 24 против 22. Своей отметки выбора у пункта меню нет:
 * пункт остаётся `menuitem`, и выбранное скринридер не читает.
 */
const BoardHeader = defineComponent({
  components: { Button, CheckIcon, Menu, MenuItem },
  props: {
    presentation: { type: String as PropType<MenuPresentation>, default: 'auto' },
  },
  setup() {
    const menu = ref<{ kind: 'filter' | 'more'; anchor: HTMLElement } | null>(null);
    const assignee = ref('Все');
    const toggle = (kind: 'filter' | 'more', event: MouseEvent) => {
      const target = event.currentTarget as HTMLElement;
      menu.value = menu.value?.kind === kind ? null : { kind, anchor: target };
    };
    const close = () => {
      menu.value = null;
    };
    return {
      menu,
      assignee,
      toggle,
      close,
      assignees: ['Все', 'Мои', 'К. Кузнецова', 'М. Орлова', 'И. Гусев', 'Не назначен'],
    };
  },
  template: `
    <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <Button
          variant="secondary"
          aria-haspopup="menu"
          :aria-expanded="menu?.kind === 'filter'"
          @click="toggle('filter', $event)"
        >
          Исполнитель: {{ assignee }} ▾
        </Button>
        <Button
          variant="secondary"
          aria-haspopup="menu"
          :aria-expanded="menu?.kind === 'more'"
          @click="toggle('more', $event)"
        >
          Ещё ▾
        </Button>
      </div>
      <Menu
        :open="menu?.kind === 'filter'"
        :anchor="menu?.kind === 'filter' ? menu.anchor : null"
        variant="toolbar"
        label="Фильтр по исполнителю"
        title="Исполнитель"
        close-label="Закрыть"
        :presentation="presentation"
        @close="close"
      >
        <MenuItem v-for="name in assignees" :key="name" @click="assignee = name">
          <template #icon>
            <CheckIcon v-if="name === assignee" aria-hidden="true" />
          </template>
          {{ name }}
        </MenuItem>
      </Menu>
      <Menu
        :open="menu?.kind === 'more'"
        :anchor="menu?.kind === 'more' ? menu.anchor : null"
        variant="toolbar"
        label="Действия с доской"
        title="Доска «Разработка»"
        close-label="Закрыть"
        :presentation="presentation"
        @close="close"
      >
        <MenuItem>Переименовать доску</MenuItem>
        <MenuItem>Участники продукта</MenuItem>
        <MenuItem>Колонки доски</MenuItem>
        <MenuItem>Копировать ссылку</MenuItem>
        <MenuItem tone="danger">Архивировать доску</MenuItem>
      </Menu>
    </div>
  `,
});

/**
 * Облик `toolbar` — меню кнопок в шапке экрана: «Ещё ▾» (прототип :450) и фильтр
 * исполнителя (:440). Панель 210 содержимого (224 снаружи) на --surface без
 * появления, правый край по кнопке, зазор 6, заголовка в панели нет. Поведение роли то же: клавиатура у
 * кнопки, закрытие щелчком мимо, Esc, прокрутка.
 */
export const Toolbar: Story = {
  render: () => ({
    components: { BoardHeader },
    template: '<BoardHeader />',
  }),
};

const ReadAllHeader = defineComponent({
  components: { Button, Menu, MenuItem, MoreIcon },
  setup() {
    const anchor = ref<HTMLElement | null>(null);
    const toggle = (event: MouseEvent) => {
      const target = event.currentTarget as HTMLElement;
      anchor.value = anchor.value ? null : target;
    };
    return { anchor, toggle };
  },
  template: `
    <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
      <div style="display: flex; justify-content: flex-end">
        <Button
          variant="secondary"
          size="small"
          icon-only
          aria-label="Действия со списком"
          aria-haspopup="menu"
          :aria-expanded="anchor !== null"
          @click="toggle"
        ><template #icon><MoreIcon /></template></Button>
      </div>
      <Menu
        :open="anchor !== null"
        :anchor="anchor"
        variant="toolbar-wide"
        label="Действия со списком"
        close-label="Закрыть"
        @close="anchor = null"
      >
        <MenuItem key-label="⇧Esc" @click="anchor = null">Отметить всё прочитанным</MenuItem>
      </Menu>
    </div>
  `,
});

/**
 * Облик `toolbar-wide` — «⋯» шапки списка чата (кадр CH-10.5.3): то же оформление, что у `toolbar`, но панель 260 снаружи (`box-sizing:border-box`), чтобы «Отметить всё прочитанным ⇧Esc» поместилось в строку.
 */
export const ToolbarWide: Story = {
  render: () => ({
    components: { ReadAllHeader },
    template: '<ReadAllHeader />',
  }),
};

const ReadAllHeaderStart = defineComponent({
  components: { Button, Menu, MenuItem, MoreIcon },
  setup() {
    const header = ref<HTMLElement | null>(null);
    const anchor = ref<HTMLElement | null>(null);
    const toggle = (event: MouseEvent) => {
      const target = event.currentTarget as HTMLElement;
      anchor.value = anchor.value ? null : target;
    };
    return { header, anchor, toggle };
  },
  template: `
    <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
      <div style="padding-left: 197px">
        <div
          ref="header"
          style="display: flex; align-items: center; justify-content: space-between; width: 388px; box-sizing: border-box; padding: 0 12px 0 15px; height: 44px; border: 1px solid var(--line)"
        >
          <span>Чат</span>
          <Button
            variant="secondary"
            size="small"
            icon-only
            aria-label="Действия со списком"
            aria-haspopup="menu"
            :aria-expanded="anchor !== null"
            @click="toggle"
          ><template #icon><MoreIcon /></template></Button>
        </div>
      </div>
      <Menu
        :open="anchor !== null"
        :anchor="anchor"
        :align-to="header"
        variant="toolbar-wide"
        align="start"
        label="Действия со списком"
        close-label="Закрыть"
        @close="anchor = null"
      >
        <MenuItem key-label="⇧Esc" @click="anchor = null">Отметить всё прочитанным</MenuItem>
      </Menu>
    </div>
  `,
});

/**
 * `align="start"` и `align-to` — «⋯» шапки списка чата по кадру CH-10.5.3 (AMBT-686): панель у левого
 * края шапки растёт вправо, якорь («внутри» и возврат фокуса) остаётся кнопкой.
 */
export const ToolbarWideStart: Story = {
  render: () => ({
    components: { ReadAllHeaderStart },
    template: '<ReadAllHeaderStart />',
  }),
};

/** Облик `toolbar` на узком экране — лист с заголовком доски (прототип :1381). */
export const ToolbarSheet: Story = {
  render: () => ({
    components: { BoardHeader },
    template: '<BoardHeader presentation="sheet" />',
  }),
};

/* ── Группы выбора (K-53) и кнопка-поле (K-52): «Сортировка» «Задач» ───────── */

type SortField = 'created' | 'updated' | 'due' | 'key' | 'title' | 'type' | 'board' | 'column';
type SortOrder = 'asc' | 'desc';

/** Поля сортировки — семь решения 4 ADR-075 и «Срок» с ADR-076 (MenuPanel `task-sort`). */
const SORT_FIELDS: { id: SortField; label: string; orders: [string, string] }[] = [
  { id: 'created', label: 'Создана', orders: ['Сначала старые', 'Сначала новые'] },
  { id: 'updated', label: 'Изменена', orders: ['Сначала старые', 'Сначала новые'] },
  { id: 'due', label: 'Срок', orders: ['Сначала ближайшие', 'Сначала поздние'] },
  { id: 'key', label: 'Ключ', orders: ['А → Я', 'Я → А'] },
  { id: 'title', label: 'Название', orders: ['А → Я', 'Я → А'] },
  { id: 'type', label: 'Тип', orders: ['По рангу', 'Обратно рангу'] },
  { id: 'board', label: 'Доска', orders: ['А → Я', 'Я → А'] },
  { id: 'column', label: 'Колонка', orders: ['По категории', 'Обратно категории'] },
];

/**
 * Селект «Сортировка» раздела «Задач» (TW-21.19, 21.25; лист — TW-21.22): кнопка-
 * поле `SelectButton` с подписью «Сортировка:» и меню с двумя группами выбора —
 * «Поле» и «Порядок», в каждой отмечен один пункт (`menuitemradio`).
 */
const SortMenu = defineComponent({
  components: { Menu, MenuGroup, MenuItem, SelectButton },
  props: {
    presentation: { type: String as PropType<MenuPresentation>, default: 'auto' },
  },
  setup() {
    const anchor = ref<HTMLElement | null>(null);
    const field = ref<SortField>('title');
    const order = ref<SortOrder>('asc');
    // Поле всегда из списка: `field` выбирается только его пунктами.
    const current = computed(
      () => SORT_FIELDS.find((f) => f.id === field.value) as (typeof SORT_FIELDS)[number],
    );
    const value = computed(() => {
      const label = current.value.orders[order.value === 'asc' ? 0 : 1];
      // «Сначала новые» → «сначала новые»; «А → Я» остаётся как есть (TW-21.19).
      const tail = label.includes('→') ? label : label.charAt(0).toLowerCase() + label.slice(1);
      return `${current.value.label}, ${tail}`;
    });
    const isDefault = computed(() => field.value === 'created' && order.value === 'desc');
    const toggle = (event: MouseEvent) => {
      const target = event.currentTarget as HTMLElement;
      anchor.value = anchor.value ? null : target;
    };
    return { anchor, field, order, current, value, isDefault, toggle, fields: SORT_FIELDS };
  },
  template: `
    <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
      <div style="display: flex; justify-content: flex-end">
        <SelectButton
          prefix="Сортировка:"
          :size="presentation === 'sheet' ? 'default' : 'small'"
          :active="!isDefault"
          :expanded="anchor !== null"
          @click="toggle"
        >{{ value }}</SelectButton>
      </div>
      <Menu
        :open="anchor !== null"
        :anchor="anchor"
        variant="toolbar"
        label="Сортировка"
        title="Сортировка"
        close-label="Закрыть"
        :presentation="presentation"
        @close="anchor = null"
      >
        <MenuGroup label="Поле">
          <MenuItem
            v-for="f in fields"
            :key="f.id"
            :checked="f.id === field"
            @click="field = f.id"
          >{{ f.label }}</MenuItem>
        </MenuGroup>
        <MenuGroup label="Порядок">
          <MenuItem :checked="order === 'asc'" @click="order = 'asc'">{{ current.orders[0] }}</MenuItem>
          <MenuItem :checked="order === 'desc'" @click="order = 'desc'">{{ current.orders[1] }}</MenuItem>
        </MenuGroup>
      </Menu>
    </div>
  `,
});

/**
 * Группы выбора с подписью (K-53) в панели (TW-21.25): подпись — моно 10.5 капс
 * .08em, не пункт; пункты — `menuitemradio`, ✓ `--accT` у отмеченного; стрелки
 * ходят по обеим группам.
 */
export const Groups: Story = {
  render: () => ({
    components: { SortMenu },
    template: '<SortMenu />',
  }),
};

/** То же в листе снизу (TW-21.22): подпись `--fl` .1em, первый пункт группы без линии. */
export const GroupsSheet: Story = {
  render: () => ({
    components: { SortMenu },
    template: '<SortMenu presentation="sheet" />',
  }),
};

const PRIORITY_LEVELS = [
  { id: 'highest', label: 'Наивысший' },
  { id: 'high', label: 'Высокий' },
  { id: 'medium', label: 'Средний' },
  { id: 'low', label: 'Низкий' },
  { id: 'lowest', label: 'Наименьший' },
] as const;

/**
 * Фильтр «Приоритет» доски и «Задач» (K-53; ADR-077 р. 6; TW-04.11…04.16): все
 * пункты — флажки (MenuPanel `multi`); «Все» отмечен, пока фильтр пуст, и
 * сбрасывает его; «Без приоритета» и пять уровней
 * (`check-role="checkbox"`, `menuitemcheckbox`), отмечено может быть несколько.
 * Выбор флажка меню не закрывает; стрелки ходят по всем пунктам.
 */
const PriorityFilterMenu = defineComponent({
  components: { Menu, MenuItem, PriorityIcon, SelectButton, Separator },
  props: {
    presentation: { type: String as PropType<MenuPresentation>, default: 'auto' },
  },
  setup() {
    const anchor = ref<HTMLElement | null>(null);
    const picked = ref<string[]>(['highest', 'high']);
    const toggleItem = (id: string) => {
      picked.value = picked.value.includes(id)
        ? picked.value.filter((x) => x !== id)
        : [...picked.value, id];
    };
    const value = computed(() => {
      const names = [
        ...(picked.value.includes('none') ? ['Без приоритета'] : []),
        ...PRIORITY_LEVELS.filter((l) => picked.value.includes(l.id)).map((l) => l.label),
      ];
      return names.length ? names.join(', ') : 'Все приоритеты';
    });
    const toggle = (event: MouseEvent) => {
      const target = event.currentTarget as HTMLElement;
      anchor.value = anchor.value ? null : target;
    };
    return { anchor, picked, toggleItem, value, toggle, levels: PRIORITY_LEVELS };
  },
  template: `
    <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
      <SelectButton
        :size="presentation === 'sheet' ? 'default' : 'small'"
        :active="picked.length > 0"
        :expanded="anchor !== null"
        @click="toggle"
      >{{ value }}</SelectButton>
      <Menu
        :open="anchor !== null"
        :anchor="anchor"
        variant="toolbar"
        label="Фильтр по приоритету"
        title="Приоритет"
        close-label="Закрыть"
        :presentation="presentation"
        @close="anchor = null"
      >
        <MenuItem check-role="checkbox" :checked="picked.length === 0" @click="picked = []">Все</MenuItem>
        <MenuItem check-role="checkbox" :checked="picked.includes('none')" @click="toggleItem('none')">
          Без приоритета
        </MenuItem>
        <Separator />
        <MenuItem
          v-for="level in levels"
          :key="level.id"
          check-role="checkbox"
          :checked="picked.includes(level.id)"
          @click="toggleItem(level.id)"
        >
          <template #icon><PriorityIcon :level="level.id" decorative /></template>
          {{ level.label }}
        </MenuItem>
      </Menu>
    </div>
  `,
});

/** Флажки мультивыбора (K-53) в панели: `menuitemcheckbox`, ✓ `--accT` у отмеченных. */
export const CheckboxItems: Story = {
  render: () => ({
    components: { PriorityFilterMenu },
    template: '<PriorityFilterMenu />',
  }),
};

/** То же в листе снизу (TW-04.16). */
export const CheckboxItemsSheet: Story = {
  render: () => ({
    components: { PriorityFilterMenu },
    template: '<PriorityFilterMenu presentation="sheet" />',
  }),
};

/**
 * Лист «Фильтры» (NF-27.8): «Быстрые фильтры» — чипы-тумблеры в `#sheetHeader`, над
 * списком и вне `role="menu"`. Подпись группы — `MenuGroup`, чипы — `Compact`: вид
 * 36, цель 44.
 */
const QuickFiltersMenu = defineComponent({
  components: { Button, ButtonGroup, Menu, MenuGroup, MenuItem },
  setup() {
    const anchor = ref<HTMLElement | null>(null);
    const picked = ref<string[]>(['Мои']);
    const toggleChip = (name: string) => {
      picked.value = picked.value.includes(name)
        ? picked.value.filter((item) => item !== name)
        : [...picked.value, name];
    };
    const toggle = (event: MouseEvent) => {
      const target = event.currentTarget as HTMLElement;
      anchor.value = anchor.value ? null : target;
    };
    return { anchor, picked, toggleChip, toggle, names: ['Мои', 'Обновлённые недавно'] };
  },
  template: `
    <div style="min-height: 100vh; box-sizing: border-box; padding: 24px">
      <Button
        variant="secondary"
        size="compact"
        aria-haspopup="menu"
        :aria-expanded="anchor !== null"
        @click="toggle"
      >Фильтры</Button>
      <Menu
        :open="anchor !== null"
        :anchor="anchor"
        variant="toolbar"
        label="Фильтры"
        title="Фильтры"
        close-label="Закрыть"
        presentation="sheet"
        @close="anchor = null"
      >
        <template #sheetHeader>
          <MenuGroup label="Быстрые фильтры">
            <div style="display: flex; flex-wrap: wrap; gap: 8px; padding: 2px 20px 10px">
              <ButtonGroup v-for="name in names" :key="name" :active="picked.includes(name)">
                <Button
                  variant="ghost"
                  size="compact"
                  :active="picked.includes(name)"
                  @click="toggleChip(name)"
                >{{ name }}</Button>
              </ButtonGroup>
            </div>
          </MenuGroup>
        </template>
        <MenuItem submenu>Исполнитель</MenuItem>
        <MenuItem submenu>Метка</MenuItem>
        <MenuItem submenu>Приоритет</MenuItem>
      </Menu>
    </div>
  `,
});

/** Чипы-тумблеры над списком листа — слот `#sheetHeader` (AMBT-402, NF-27.8). */
export const SheetHeader: Story = {
  render: () => ({
    components: { QuickFiltersMenu },
    template: '<QuickFiltersMenu />',
  }),
};
