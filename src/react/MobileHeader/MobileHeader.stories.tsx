import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { MobileHeader } from './MobileHeader';
import type { ReactMobileHeaderNavItem } from './model/types';

const demoItems: ReactMobileHeaderNavItem[] = [
  { id: 'home', label: 'Home', href: '#home', active: true },
  { id: 'dashboard', label: 'Dashboard', href: '#dashboard' },
  { id: 'portfolio', label: 'Portfolio', href: '#portfolio' },
  { id: 'transactions', label: 'Transactions', href: '#transactions' },
  { id: 'settings', label: 'Settings', href: '#settings' },
];

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof MobileHeader> = {
  title: 'UI/MobileHeader',
  component: MobileHeader,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div style={{ minHeight: 200, background: 'var(--bg)' }}>
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  args: {
    open: false,
    onOpenChange: () => undefined,
    title: 'Ambit',
    items: demoItems,
    version: 'v2.1.0',
    onLogout: () => undefined,
  },
  argTypes: {
    logo: { control: false },
    menuIcon: { control: false },
    closeIcon: { control: false },
    logoutIcon: { control: false },
    items: { control: false },
    onOpenChange: { control: false },
    onLogout: { control: false },
  },
};

export default meta;

type Story = StoryObj<typeof MobileHeader>;

const Stateful = (props: {
  open?: boolean;
  items?: ReactMobileHeaderNavItem[];
  version?: string;
}) => {
  const [open, setOpen] = useState(props.open ?? false);
  return (
    <MobileHeader
      {...props}
      open={open}
      onOpenChange={setOpen}
      title="Ambit"
      items={props.items ?? demoItems}
      version={props.version ?? 'v2.1.0'}
      onLogout={() => undefined}
    />
  );
};

export const Closed: Story = {
  args: { open: false },
};

export const Open: Story = {
  args: { open: true },
  decorators: [
    (Story) => (
      <div style={{ height: 812, background: 'var(--bg)' }}>
        <Story />
      </div>
    ),
  ],
};

export const Interactive: Story = {
  render: () => <Stateful />,
  parameters: {
    docs: { description: { story: 'Controlled open через локальный state.' } },
  },
};
