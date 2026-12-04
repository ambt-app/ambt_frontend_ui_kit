import { DocumentIcon } from '@ambt-app/icons/react';
import { type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { CellButton } from '../CellButton';
import type { TableSortDirection } from './model/types';
import { Table } from './Table';
import { TableBody } from './TableBody';
import { TableCell } from './TableCell';
import { TableEmpty } from './TableEmpty';
import { TableGroupMoreRow } from './TableGroupMoreRow';
import { TableGroupRow } from './TableGroupRow';
import { TableHead } from './TableHead';
import { TableHeader } from './TableHeader';
import { TableRow } from './TableRow';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Table> = {
  title: 'UI/Table',
  component: Table,
  parameters: {
    layout: 'padded',
  },
};

export default meta;

type Story = StoryObj<typeof Table>;

const Stack = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>{children}</div>
);

/** Три колонки / три ряда — зеркало макета Table Filled. */
const FilledTable = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Header</TableHead>
        <TableHead>Header</TableHead>
        <TableHead>Header</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <TableCell>Value</TableCell>
        <TableCell>Value</TableCell>
        <TableCell>Value</TableCell>
      </TableRow>
      <TableRow>
        <TableCell>Value</TableCell>
        <TableCell>Value</TableCell>
        <TableCell>Value</TableCell>
      </TableRow>
      <TableRow>
        <TableCell>Value</TableCell>
        <TableCell>Value</TableCell>
        <TableCell>Value</TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

/** Шапка + empty с DocumentIcon (зеркало макета Table Empty). */
const EmptyTable = () => (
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
);

export const Default: Story = {
  render: () => <FilledTable />,
};

/** Ховер живёт только у `interactive`-строк; фон первой форсируем для скриншота. */
export const Hover: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Header</TableHead>
          <TableHead>Header</TableHead>
          <TableHead>Header</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {/* Та же подложка, что у :hover в styles.scss: стори показывает состояние
            статично, отдельного имени под ховер в токенах нет. */}
        <TableRow interactive style={{ background: 'var(--s2)' }}>
          <TableCell>Value</TableCell>
          <TableCell>Value</TableCell>
          <TableCell>Value</TableCell>
        </TableRow>
        <TableRow interactive>
          <TableCell>Value</TableCell>
          <TableCell>Value</TableCell>
          <TableCell>Value</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

export const Empty: Story = {
  render: () => <EmptyTable />,
};

/**
 * Явная передача DocumentIcon через prop `icon` (зеркало макета Table Empty).
 * Раньше здесь был InfoIcon как demo override — ошибочный глиф для empty state.
 */
export const EmptyWithIcon: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Header</TableHead>
          <TableHead>Header</TableHead>
          <TableHead>Header</TableHead>
        </TableRow>
      </TableHeader>
      <TableEmpty icon={<DocumentIcon width={48} height={48} aria-hidden />} />
    </Table>
  ),
};

/** Badge + ghost Button, как инвайты в макете. */
export const RichCells: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>alice@example.com</TableCell>
          <TableCell>Admin</TableCell>
          <TableCell>
            <Badge status="success">Active</Badge>
          </TableCell>
          <TableCell>
            <Button variant="ghost" size="small">
              Revoke
            </Button>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>bob@example.com</TableCell>
          <TableCell>Member</TableCell>
          <TableCell>
            <Badge status="warning">Pending</Badge>
          </TableCell>
          <TableCell>
            <Button variant="ghost" size="small">
              Revoke
            </Button>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

/** Планшетная ширина карточки — горизонтальный скролл при узких колонках. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 632 }}>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Department</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Alice Johnson</TableCell>
          <TableCell>alice.johnson@example.com</TableCell>
          <TableCell>Admin</TableCell>
          <TableCell>Engineering</TableCell>
          <TableCell>
            <Badge status="success">Active</Badge>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Bob Smith</TableCell>
          <TableCell>bob.smith@example.com</TableCell>
          <TableCell>Member</TableCell>
          <TableCell>Design</TableCell>
          <TableCell>
            <Badge status="info">Invited</Badge>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

export const AllVariants: Story = {
  render: () => (
    <Stack>
      <FilledTable />
      <EmptyTable />
    </Stack>
  ),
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
 * потребитель: `onSort` приносит следующий порядок, третий щелчок снимает его.
 */
const SortableTable = ({
  initial = null,
  columns = SORT_COLUMNS,
}: {
  initial?: Sort;
  columns?: SortColumn[];
}) => {
  const [sort, setSort] = useState<Sort>(initial);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map(({ id, label, sortable, width }) => (
            <TableHead
              key={id}
              style={width ? { width } : undefined}
              sortable={sortable}
              sortDirection={sort?.field === id ? sort.direction : null}
              ascendingLabel="по возрастанию"
              descendingLabel="по убыванию"
              onSort={(direction) =>
                setSort(direction && id !== 'assignee' ? { field: id, direction } : null)
              }
            >
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {SORT_ROWS.map((row) => (
          <TableRow key={row.key} interactive>
            {columns.map(({ id }) => (
              <TableCell key={id}>{row[id]}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

/**
 * Неактивные столбцы: `aria-sort="none"`, `--sub` без стрелки; наведение —
 * `--ink` и бледная стрелка, Tab — кольцо `--accent`. Щелчок: по возрастанию →
 * по убыванию → без сортировки. «Исполнитель» — текст без кнопки.
 */
export const Sortable: Story = {
  render: () => <SortableTable />,
};

/** «Ключ» по возрастанию: `aria-sort="ascending"`, `--ink` и ↑ (TW-21.19). */
export const SortedAscending: Story = {
  render: () => <SortableTable initial={{ field: 'key', direction: 'asc' }} />,
};

/** «Название» по убыванию: `aria-sort="descending"`, ↓ (TW-21.20). */
export const SortedDescending: Story = {
  render: () => <SortableTable initial={{ field: 'title', direction: 'desc' }} />,
};

/** Тёмный режим (TW-21.34): цвета — те же токены `--sub` / `--ink` / `--accent`. */
export const SortableDark: Story = {
  globals: { mode: 'dark' },
  render: () => <SortableTable initial={{ field: 'key', direction: 'asc' }} />,
};

/**
 * Узкая таблица в духе 768 «Задач» (TW-21.20): сортируются «Ключ» и «Название».
 * Многоточие длинной подписи внутри кнопки видно, когда ширину столбца задаёт
 * потребитель: в автоматической раскладке столбец просто растёт под подпись.
 * Здесь — `table-layout: fixed` обёртки стори и ширина 112 у второго столбца.
 */
export const SortableNarrow: Story = {
  decorators: [
    (Story) => (
      <div className="story-sort-narrow" style={{ width: 240 }}>
        <style>{'.story-sort-narrow .ambt-table__table { table-layout: fixed; }'}</style>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <SortableTable
      initial={{ field: 'title', direction: 'desc' }}
      columns={[
        { id: 'key', label: 'Ключ', sortable: true, width: 72 },
        { id: 'title', label: 'Название задачи целиком', sortable: true, width: 112 },
        { id: 'assignee', label: 'Исполнитель', sortable: false },
      ]}
    />
  ),
};

const GROUPS = [
  {
    key: 'kk',
    label: 'К. Кузнецова',
    tag: 'вы',
    initials: 'КК',
    rows: [['DEV-14', 'Перенести авторизацию на новый шлюз', '12 авг']],
  },
  {
    key: 'ta',
    label: 'Т. Алиев',
    initials: 'ТА',
    rows: [
      ['DEV-22', 'Ограничить частоту входа', '3 сен'],
      ['OPS-12', 'Алерты дублируются', '—'],
    ],
  },
] as const;

const GroupedDemo = () => {
  const [collapsed, setCollapsed] = useState<string[]>([]);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Ключ</TableHead>
          <TableHead>Название</TableHead>
          <TableHead>Исполнитель</TableHead>
          <TableHead>Срок</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {GROUPS.map((group, index) => {
          const expanded = !collapsed.includes(group.key);
          return [
            <TableGroupRow
              key={group.key}
              colSpan={4}
              spaced={index > 0}
              expanded={expanded}
              onExpandedChange={(next) =>
                setCollapsed((list) =>
                  next ? list.filter((k) => k !== group.key) : [...list, group.key],
                )
              }
              label={group.label}
              tag={'tag' in group ? group.tag : undefined}
              count={String(group.rows.length)}
              leading={<Avatar size={22}>{group.initials}</Avatar>}
            />,
            ...(expanded
              ? group.rows.map(([key, title, due]) => (
                  <TableRow key={key}>
                    <TableCell>{key}</TableCell>
                    <TableCell>{title}</TableCell>
                    <TableCell>
                      <CellButton haspopup="listbox" aria-label={`Исполнитель: ${group.label}`}>
                        {group.label}
                      </CellButton>
                    </TableCell>
                    <TableCell>
                      <CellButton haspopup="dialog" aria-label={`Срок: ${due}`}>
                        {due}
                      </CellButton>
                    </TableCell>
                  </TableRow>
                ))
              : []),
            ...(expanded && group.key === 'ta'
              ? [
                  <TableGroupMoreRow key="ta-more" colSpan={4}>
                    Показать ещё в группе (7)
                  </TableGroupMoreRow>,
                ]
              : []),
          ];
        })}
      </TableBody>
    </Table>
  );
};

/** NF-25 · группировка по исполнителю: шапки групп со свёрткой и ячейки-триггеры. */
export const Grouped: Story = {
  render: () => <GroupedDemo />,
};
