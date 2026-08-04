import type { ReactNode } from 'react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { MobileHeader } from './MobileHeader';
import type { ReactMobileHeaderNavItem } from './model/types';

/** Заглушка вместо иконок host'а: пакет иконки меню не поставляет. */
const MenuIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <title>menu</title>
    <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <title>close</title>
    <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
  </svg>
);

const LogoutIcon = () => (
  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <title>log out</title>
    <path
      d="M7 3H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M12 12l3-3-3-3M15 9H7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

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
    menuIcon: <MenuIcon />,
    closeIcon: <CloseIcon />,
    items: demoItems,
    version: 'v2.1.0',
    logoutIcon: <LogoutIcon />,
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
  menuIcon?: ReactNode;
  closeIcon?: ReactNode;
  logoutIcon?: ReactNode;
}) => {
  const [open, setOpen] = useState(props.open ?? false);
  return (
    <MobileHeader
      {...props}
      open={open}
      onOpenChange={setOpen}
      title="Ambit"
      menuIcon={props.menuIcon ?? <MenuIcon />}
      closeIcon={props.closeIcon ?? <CloseIcon />}
      logoutIcon={props.logoutIcon ?? <LogoutIcon />}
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
