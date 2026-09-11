import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import FieldButton from './FieldButton.vue';
import type { FieldButtonProps } from './model/types';

const meta = {
  title: 'UI/FieldButton',
  component: FieldButton,
  parameters: { layout: 'centered' },
  args: { label: 'Доска', value: 'Разработка', tone: 'normal', haspopup: 'dialog' },
  argTypes: {
    tone: { control: 'inline-radio', options: ['normal', 'muted', 'danger', 'warning'] },
    haspopup: { control: 'inline-radio', options: ['dialog', 'listbox'] },
  },
  // Ширина витрины — не значение кита: плашка занимает ячейку сетки потребителя.
  decorators: [
    () => ({
      template: '<div style="width: 180px"><story /></div>',
    }),
  ],
  render: (args) => ({
    components: { FieldButton },
    setup: () => ({ args }),
    template: '<FieldButton v-bind="args" />',
  }),
} satisfies Meta<FieldButtonProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Значения нет — `--sub` (прототип :2686). */
export const Muted: Story = { args: { label: 'Исполнитель', value: 'Не назначен', tone: 'muted' } };

/** Срок прошёл — `--err` (прототип :2687). */
export const Danger: Story = { args: { label: 'Срок', value: 'вчера', tone: 'danger' } };

/** Срок сегодня — `--warn` (прототип :2687). */
export const Warning: Story = { args: { label: 'Срок', value: 'сегодня', tone: 'warning' } };

/** Метка — моноширинным 12/400 (прототип :1123). */
export const Mono: Story = { args: { label: 'Метка', value: 'backend', mono: true } };

/** Поповер открыт: рамка `--accT` (прототип :2671). */
export const Expanded: Story = { args: { expanded: true } };

/** Длинное значение режется многоточием в одну строку. */
export const LongValue: Story = {
  args: { label: 'Исполнитель', value: 'Константин Константинопольский' },
};

/** Архивная задача: статичная плашка, без каретки и без наведения. */
export const ReadOnly: Story = { args: { readOnly: true } };

/** Мутация в полёте. */
export const Disabled: Story = { args: { disabled: true } };

/** Значение слотом — когда строки мало. */
export const ValueSlot: Story = {
  args: { label: 'Исполнитель' },
  render: (args) => ({
    components: { FieldButton },
    setup: () => ({ args }),
    template: `
      <FieldButton v-bind="args">
        <template #value><strong>А. Соколов</strong></template>
      </FieldButton>
    `,
  }),
};

/**
 * Четыре плашки в сетке потребителя (прототип :1108: auto-fit minmax 120 / 1fr,
 * зазор 12). Щелчок открывает и закрывает «поповер» — здесь это только флаг,
 * самого поповера в витрине нет.
 */
export const Grid: Story = {
  decorators: [
    () => ({
      template: '<div style="width: 640px"><story /></div>',
    }),
  ],
  render: () => ({
    components: { FieldButton },
    setup: () => {
      const open = ref<string | null>(null);
      const toggle = (kind: string) => {
        open.value = open.value === kind ? null : kind;
      };
      return { open, toggle };
    },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px">
        <FieldButton label="Доска" value="Разработка" :expanded="open === 'board'" @click="toggle('board')" />
        <FieldButton label="Исполнитель" value="Не назначен" tone="muted" :expanded="open === 'who'" @click="toggle('who')" />
        <FieldButton label="Срок" value="сегодня" tone="warning" :expanded="open === 'due'" @click="toggle('due')" />
        <FieldButton label="Метка" value="backend" mono :expanded="open === 'tag'" @click="toggle('tag')" />
      </div>
    `,
  }),
};
