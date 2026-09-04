import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Drawer from './Drawer.vue';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Drawer> = {
  title: 'UI/Drawer',
  component: Drawer,
  parameters: {
    // Шторка сама себе раскладка: слой `fixed` от правого края и до `--ovL`.
    layout: 'fullscreen',
  },
  args: {
    open: true,
    title: 'Ambt Dev',
    closeLabel: 'Закрыть',
  },
};

export default meta;

type Story = StoryObj<typeof Drawer>;

/** Шторка организации: заголовок и метастрока. */
export const Organization: Story = {
  args: { subtitle: 'Организация · 12 человек · 3 отдела' },
  render: (args) => ({
    components: { Drawer },
    setup: () => ({ args }),
    template: `
      <Drawer v-bind="args">
        <p v-for="index in 30" :key="index" style="margin: 0 0 12px">
          Строка состава {{ index }}
        </p>
      </Drawer>
    `,
  }),
};

/** Слоты шапки и подвала: над заголовком — ключ, внизу — кнопки. */
export const WithSlots: Story = {
  args: { title: 'Починить импорт CSV с BOM' },
  render: (args) => ({
    components: { Drawer },
    setup: () => ({ args }),
    template: `
      <Drawer v-bind="args">
        <template #overline>
          <span style="font-family: var(--fm); font-size: 12.5px; color: var(--accT)">DEV-14</span>
        </template>
        <p style="margin: 0">Описание задачи.</p>
        <template #actions>
          <div style="display: flex; gap: 10px; padding: 16px 0; border-top: var(--bw) solid var(--line)">
            <span style="flex: 1"></span>
            <button type="button">Отмена</button>
            <button type="button">Сохранить</button>
          </div>
        </template>
      </Drawer>
    `,
  }),
};
