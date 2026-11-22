import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { PRIORITY_LEVELS, type PriorityLevel } from '../../core';
import type { PriorityIconProps } from './model/types';
import PriorityIcon from './PriorityIcon.vue';

const names: Record<PriorityLevel, string> = {
  highest: 'Наивысший',
  high: 'Высокий',
  medium: 'Средний',
  low: 'Низкий',
  lowest: 'Наименьший',
};

const tokens: Record<PriorityLevel, string> = {
  highest: '--err',
  high: '--err',
  medium: '--warn',
  low: '--sub',
  lowest: '--sub',
};

const meta = {
  title: 'UI/PriorityIcon',
  component: PriorityIcon,
  parameters: { layout: 'padded' },
  args: { level: 'high', size: 16, label: 'Приоритет: Высокий' },
  argTypes: {
    level: { control: 'select', options: [...PRIORITY_LEVELS, null] },
    size: { control: 'inline-radio', options: [12, 15, 16] },
  },
} satisfies Meta<PriorityIconProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** K-54 · TW-10.25: одиночный значок 16 на карточке доски — `role="img"`. */
export const Default: Story = {};

/**
 * K-54: пять уровней в размерах 12 и 16 с токеном цвета; «без приоритета» —
 * значка нет. Сочетания стилей и тёмная тема — переключателем оформления.
 */
export const Levels: Story = {
  render: () => ({
    components: { PriorityIcon },
    setup: () => ({ levels: PRIORITY_LEVELS, names, tokens }),
    template: `
      <div style="display:grid;grid-template-columns:120px 16px 16px auto;gap:12px;align-items:center;color:var(--ink)">
        <template v-for="level in levels" :key="level">
          <span style="font-family:var(--fm);font-size:11px;color:var(--sub);text-transform:uppercase">{{ level }}</span>
          <PriorityIcon :level="level" :size="12" :label="'Приоритет: ' + names[level]" />
          <PriorityIcon :level="level" :label="'Приоритет: ' + names[level]" />
          <span style="display:flex;gap:8px;align-items:baseline">
            <span style="font-weight:500">{{ names[level] }}</span>
            <span style="font-family:var(--fm);font-size:11px;color:var(--sub)">{{ tokens[level] }}</span>
          </span>
        </template>
        <span style="font-family:var(--fm);font-size:11px;color:var(--sub);text-transform:uppercase">none</span>
        <PriorityIcon :level="null" />
        <span />
        <span style="color:var(--sub)">Без приоритета — значка нет</span>
      </div>`,
  }),
};

/** K-54 · TW-14.73: значок 15 рядом с подписью (шторка, списки) — `aria-hidden`. */
export const WithCaption: Story = {
  render: () => ({
    components: { PriorityIcon },
    template: `
      <span style="display:inline-flex;align-items:center;gap:8px;font-size:12.5px">
        <PriorityIcon level="high" :size="15" decorative />
        Высокий
      </span>`,
  }),
};
