import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import CountBadge from './CountBadge.vue';
import type { CountBadgeProps } from './model/types';

const meta = {
  title: 'UI/CountBadge',
  component: CountBadge,
  parameters: { layout: 'centered' },
  args: { count: 9, ringed: false },
  argTypes: { ringed: { control: 'boolean' } },
  render: (args) => ({
    components: { CountBadge },
    setup: () => ({ args }),
    template: '<CountBadge v-bind="args" />',
  }),
} satisfies Meta<CountBadgeProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Дальше 99 значок показывает «99+»; ноль не рисуется вовсе. */
export const Over99: Story = { args: { count: 140 } };

/**
 * Три поверхности рейла (ADR-105, решение 8; CH-10.3): пилюля справа в строке «Чат» развёрнутого
 * рейла; поверх иконки справа сверху с обводкой цветом рейла у свёрнутого рейла 56; у вкладки
 * «Чат» мобильного топбара. Место значка — раскладка потребителя.
 */
export const OnRail: Story = {
  render: () => ({
    components: { CountBadge },
    template: `
      <div style="display: flex; gap: 32px; align-items: flex-start">
        <div style="display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 16px; width: 196px; box-sizing: border-box; background: var(--surface); color: var(--ink); font: 500 13.5px var(--fb)">
          <span style="flex: 1">Чат</span>
          <CountBadge :count="9" />
        </div>
        <div style="position: relative; width: 56px; height: 40px; display: grid; place-items: center; background: var(--surface); color: var(--ink)">
          <span aria-hidden="true">◧</span>
          <CountBadge :count="99" ringed style="position: absolute; left: calc(50% + 2px); top: 3px" />
        </div>
        <div style="display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; background: var(--surface); color: var(--ink); font: 500 13.5px var(--fb)">
          <span>Чат</span>
          <CountBadge :count="140" />
        </div>
      </div>
    `,
  }),
};
