import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import type { UnreadDividerProps } from './model/types';
import UnreadDivider from './UnreadDivider.vue';

const meta = {
  title: 'UI/UnreadDivider',
  component: UnreadDivider,
  parameters: { layout: 'padded' },
  args: { label: 'Новые сообщения' },
  render: (args) => ({
    components: { UnreadDivider },
    setup: () => ({ args }),
    template: '<UnreadDivider v-bind="args" />',
  }),
} satisfies Meta<UnreadDividerProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const English: Story = { args: { label: 'New messages' } };

/** В ленте: линия приходит слева и обрывается словом перед первым сообщением после отметки (CH-10.4.1). */
export const InFeed: Story = {
  render: (args) => ({
    components: { UnreadDivider },
    setup: () => ({ args }),
    template: `
      <div style="width: 640px; color: var(--ink); font: 14px var(--fb)">
        <p style="margin: 8px 0">Т. Алиев · 18:52 — Выкладка завершена, смотрим метрики.</p>
        <UnreadDivider v-bind="args" />
        <p style="margin: 8px 0">Д. Соколова · 09:12 — Доброе утро! Релиз 1.6 готов к проверке.</p>
      </div>
    `,
  }),
};
