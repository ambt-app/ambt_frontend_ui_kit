import { DocumentIcon } from '@ambt-app/icons/vue';
import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Badge from '../Badge';
import Button from '../Button';
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from './index';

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
