import { DocumentIcon } from '@ambt-app/icons/react';
import type { ReactNode } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Table } from './Table';
import { TableBody } from './TableBody';
import { TableCell } from './TableCell';
import { TableEmpty } from './TableEmpty';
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

/** Три колонки / три ряда — зеркало Figma Table Filled. */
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

/** Шапка + empty с DocumentIcon (зеркало Figma Table Empty). */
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

/** Hover в CSS `:hover`; фон ряда форсируем для скриншота (модификатора в ядре нет). */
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
        {/* Тот же микс, что у :hover строки в styles.scss: стори показывает
            hover-состояние статично, у токенов отдельного имени для него нет. */}
        <TableRow style={{ background: 'color-mix(in srgb, var(--ink) 6%, transparent)' }}>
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
  ),
};

export const Empty: Story = {
  render: () => <EmptyTable />,
};

/**
 * Явная передача DocumentIcon через prop `icon` (зеркало Figma Table Empty).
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
