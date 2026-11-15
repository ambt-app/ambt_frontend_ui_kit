import { DocumentIcon } from '@ambt-app/icons/vue';
import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import Badge from '../Badge';
import Button from '../Button';
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  type TableSortDirection,
} from './index';

const meta = {
  title: 'UI/Table',
  component: Table,
  parameters: {
    layout: 'padded',
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

const defaultRows = [
  ['Value', 'Value', 'Value'],
  ['Value', 'Value', 'Value'],
  ['Value', 'Value', 'Value'],
];

export const Default: Story = {
  render: () => ({
    components: { Table, TableHeader, TableBody, TableRow, TableHead, TableCell },
    setup: () => ({ rows: defaultRows }),
    template: `
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
            <TableHead>Header</TableHead>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="(row, i) in rows" :key="i">
            <TableCell v-for="(cell, j) in row" :key="j">{{ cell }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    `,
  }),
};

/** Ховер живёт только у `interactive`-строк; фон первой форсируем для скриншота. */
export const Hover: Story = {
  render: () => ({
    components: { Table, TableHeader, TableBody, TableRow, TableHead, TableCell },
    setup: () => ({ rows: defaultRows }),
    template: `
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
            <TableHead>Header</TableHead>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="(row, i) in rows"
            :key="i"
            interactive
            :style="i === 0 ? { background: 'var(--s2)' } : undefined"
          >
            <TableCell v-for="(cell, j) in row" :key="j">{{ cell }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    `,
  }),
};

export const Empty: Story = {
  render: () => ({
    components: { Table, TableHeader, TableRow, TableHead, TableEmpty },
    template: `
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
            <TableHead>Header</TableHead>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
        <TableEmpty />
      </Table>
    `,
  }),
};

/**
 * Явная передача DocumentIcon через слот `#icon` (зеркало макета Table Empty).
 * Раньше здесь был InfoIcon как demo override — ошибочный глиф для empty state.
 */
export const EmptyWithIcon: Story = {
  render: () => ({
    components: { Table, TableHeader, TableRow, TableHead, TableEmpty, DocumentIcon },
    template: `
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
            <TableHead>Header</TableHead>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
        <TableEmpty>
          <template #icon>
            <DocumentIcon :width="48" :height="48" aria-hidden="true" />
          </template>
        </TableEmpty>
      </Table>
    `,
  }),
};

export const RichCells: Story = {
  render: () => ({
    components: {
      Table,
      TableHeader,
      TableBody,
      TableRow,
      TableHead,
      TableCell,
      Badge,
      Button,
    },
    setup: () => ({
      rows: [
        { email: 'alice@example.com', role: 'Admin', status: 'success' as const },
        { email: 'bob@example.com', role: 'Member', status: 'warning' as const },
        { email: 'carol@example.com', role: 'Guest', status: 'neutral' as const },
      ],
    }),
    template: `
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="row in rows" :key="row.email">
            <TableCell>{{ row.email }}</TableCell>
            <TableCell>{{ row.role }}</TableCell>
            <TableCell>
              <Badge :status="row.status">{{ row.role }}</Badge>
            </TableCell>
            <TableCell>
              <Button variant="ghost" size="small">Resend</Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    `,
  }),
};

export const Narrow: Story = {
  decorators: [
    () => ({
      template: '<div style="width: 632px"><story /></div>',
    }),
  ],
  render: () => ({
    components: { Table, TableHeader, TableBody, TableRow, TableHead, TableCell },
    setup: () => ({
      rows: [
        ['Alpha', 'Team A', 'alice@example.com', 'Active', 'Edit'],
        ['Beta', 'Team B', 'bob@example.com', 'Pending', 'Edit'],
        ['Gamma', 'Team C', 'carol@example.com', 'Active', 'Edit'],
      ],
    }),
    template: `
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="(row, i) in rows" :key="i">
            <TableCell v-for="(cell, j) in row" :key="j">{{ cell }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    `,
  }),
};

export const AllVariants: Story = {
  render: () => ({
    components: {
      Table,
      TableHeader,
      TableBody,
      TableRow,
      TableHead,
      TableCell,
      TableEmpty,
    },
    setup: () => ({ rows: defaultRows }),
    template: `
      <div style="display: flex; flex-direction: column; gap: 24px">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Header</TableHead>
              <TableHead>Header</TableHead>
              <TableHead>Header</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="(row, i) in rows" :key="i">
              <TableCell v-for="(cell, j) in row" :key="j">{{ cell }}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Header</TableHead>
              <TableHead>Header</TableHead>
              <TableHead>Header</TableHead>
            </TableRow>
          </TableHeader>
          <TableEmpty />
        </Table>
      </div>
    `,
  }),
};

/* ── Сортируемый заголовок (K-51, ADR-075 р. 10, AMBT-238) ───────────────── */

type SortField = 'type' | 'key' | 'title' | 'board' | 'column';
type Sort = { field: SortField; direction: TableSortDirection } | null;
type SortColumn = {
  id: SortField | 'assignee';
  label: string;
  sortable: boolean;
  width?: number;
};

/** Столбцы «Задач» на 1440: «Исполнитель» не сортируется (ADR-075 р. 4). */
const SORT_COLUMNS: SortColumn[] = [
  { id: 'type', label: 'Тип', sortable: true },
  { id: 'key', label: 'Ключ', sortable: true },
  { id: 'title', label: 'Название', sortable: true },
  { id: 'board', label: 'Доска', sortable: true },
  { id: 'column', label: 'Колонка', sortable: true },
  { id: 'assignee', label: 'Исполнитель', sortable: false },
];

const SORT_ROWS: Record<SortColumn['id'], string>[] = [
  {
    type: 'Задача',
    key: 'DEV-9',
    title: 'Починить вход',
    board: 'Разработка',
    column: 'В работе',
    assignee: 'Т. Алиев',
  },
  {
    type: 'Баг',
    key: 'DEV-14',
    title: 'Шлюз отдаёт 502 на длинный запрос',
    board: 'Разработка',
    column: 'Ревью',
    assignee: '—',
  },
  {
    type: 'История',
    key: 'OPS-3',
    title: 'Перенос бэкапов',
    board: 'Эксплуатация',
    column: 'К выполнению',
    assignee: 'М. Орлова',
  },
];

/**
 * Таблица «Задач» с сортируемыми заголовками. Порядок держит стори, как
 * потребитель: `@sort` приносит следующий порядок, третий щелчок снимает его.
 */
const sortableTable = (initial: Sort = null, columns: SortColumn[] = SORT_COLUMNS) => ({
  components: { Table, TableHeader, TableBody, TableRow, TableHead, TableCell },
  setup: () => {
    const sort = ref<Sort>(initial);
    const directionOf = (id: SortColumn['id']) =>
      sort.value?.field === id ? sort.value.direction : null;
    const onSort = (id: SortColumn['id'], direction: TableSortDirection | null) => {
      sort.value = direction && id !== 'assignee' ? { field: id, direction } : null;
    };
    return { columns, rows: SORT_ROWS, directionOf, onSort };
  },
  template: `
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead
            v-for="c in columns"
            :key="c.id"
            :style="c.width ? { width: c.width + 'px' } : undefined"
            :sortable="c.sortable"
            :sort-direction="directionOf(c.id)"
            ascending-label="по возрастанию"
            descending-label="по убыванию"
            @sort="(d) => onSort(c.id, d)"
          >{{ c.label }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="row in rows" :key="row.key" interactive>
          <TableCell v-for="c in columns" :key="c.id">{{ row[c.id] }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  `,
});

/**
 * Неактивные столбцы: `aria-sort="none"`, `--sub` без стрелки; наведение —
 * `--ink` и бледная стрелка, Tab — кольцо `--accent`. Щелчок: по возрастанию →
 * по убыванию → без сортировки. «Исполнитель» — текст без кнопки.
 */
export const Sortable: Story = {
  render: () => sortableTable(),
};

/** «Ключ» по возрастанию: `aria-sort="ascending"`, `--ink` и ↑ (TW-21.19). */
export const SortedAscending: Story = {
  render: () => sortableTable({ field: 'key', direction: 'asc' }),
};

/** «Название» по убыванию: `aria-sort="descending"`, ↓ (TW-21.20). */
export const SortedDescending: Story = {
  render: () => sortableTable({ field: 'title', direction: 'desc' }),
};

/** Тёмный режим (TW-21.34): цвета — те же токены `--sub` / `--ink` / `--accent`. */
export const SortableDark: Story = {
  globals: { mode: 'dark' },
  render: () => sortableTable({ field: 'key', direction: 'asc' }),
};

/**
 * Узкая таблица в духе 768 «Задач» (TW-21.20): сортируются «Ключ» и «Название».
 * Многоточие длинной подписи внутри кнопки видно, когда ширину столбца задаёт
 * потребитель: в автоматической раскладке столбец просто растёт под подпись.
 * Здесь — `table-layout: fixed` обёртки стори и ширина 112 у второго столбца.
 */
export const SortableNarrow: Story = {
  decorators: [
    () => ({
      template: `
        <div class="story-sort-narrow" style="width: 240px">
          <component is="style">.story-sort-narrow .ambt-table__table { table-layout: fixed; }</component>
          <story />
        </div>
      `,
    }),
  ],
  render: () =>
    sortableTable({ field: 'title', direction: 'desc' }, [
      { id: 'key', label: 'Ключ', sortable: true, width: 72 },
      { id: 'title', label: 'Название задачи целиком', sortable: true, width: 112 },
      { id: 'assignee', label: 'Исполнитель', sortable: false },
    ]),
};
