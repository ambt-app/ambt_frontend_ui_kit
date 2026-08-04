import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import MobileHeader from './MobileHeader.vue';
import type { MobileHeaderProps, VueMobileHeaderNavItem } from './model/types';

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
    components: { MobileHeader },
    setup: () => ({ args }),
    template: `
      <MobileHeader v-bind="args" @logout="() => undefined" />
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
    components: { MobileHeader },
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
      />
    `,
  }),
};
