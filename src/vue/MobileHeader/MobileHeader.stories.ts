import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import MobileHeader from './MobileHeader.vue';
import type { MobileHeaderProps, VueMobileHeaderNavItem } from './model/types';

const MenuIcon = {
  template: `
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <title>menu</title>
      <path d="M3 5h14M3 10h14M3 15h14" stroke-linecap="round" />
    </svg>
  `,
};

const CloseIcon = {
  template: `
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <title>close</title>
      <path d="M5 5l10 10M15 5L5 15" stroke-linecap="round" />
    </svg>
  `,
};

const LogoutIcon = {
  template: `
    <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <title>log out</title>
      <path d="M7 3H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M12 12l3-3-3-3M15 9H7" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `,
};

const demoItems: VueMobileHeaderNavItem[] = [
  { id: 'home', label: 'Home', href: '#home', active: true },
  { id: 'dashboard', label: 'Dashboard', href: '#dashboard' },
  { id: 'portfolio', label: 'Portfolio', href: '#portfolio' },
  { id: 'transactions', label: 'Transactions', href: '#transactions' },
  { id: 'settings', label: 'Settings', href: '#settings' },
];

type MobileHeaderArgs = MobileHeaderProps;

const meta = {
  title: 'UI/MobileHeader',
  component: MobileHeader,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    () => ({
      template: '<div style="min-height: 200px; background: var(--bg)"><story /></div>',
    }),
  ],
  args: {
    open: false,
    title: 'Ambit',
    items: demoItems,
    version: 'v2.1.0',
  },
  argTypes: {
    items: { control: false },
  },
  render: (args) => ({
    components: { MobileHeader, MenuIcon, CloseIcon, LogoutIcon },
    setup: () => ({ args }),
    template: `
      <MobileHeader v-bind="args" @logout="() => undefined">
        <template #menu-icon><MenuIcon /></template>
        <template #close-icon><CloseIcon /></template>
        <template #logout-icon><LogoutIcon /></template>
      </MobileHeader>
    `,
  }),
} satisfies Meta<MobileHeaderArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  args: { open: false },
};

export const Open: Story = {
  args: { open: true },
  decorators: [
    () => ({
      template: '<div style="height: 812px; background: var(--bg)"><story /></div>',
    }),
  ],
};

export const Interactive: Story = {
  render: () => ({
    components: { MobileHeader, MenuIcon, CloseIcon, LogoutIcon },
    setup: () => {
      const open = ref(false);
      return { open, items: demoItems };
    },
    template: `
      <MobileHeader
        :open="open"
        title="Ambit"
        :items="items"
        version="v2.1.0"
        @update:open="open = $event"
        @logout="() => undefined"
      >
        <template #menu-icon><MenuIcon /></template>
        <template #close-icon><CloseIcon /></template>
        <template #logout-icon><LogoutIcon /></template>
      </MobileHeader>
    `,
  }),
};
