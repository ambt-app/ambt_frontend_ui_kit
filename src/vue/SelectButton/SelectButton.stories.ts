import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import SelectButton from './SelectButton.vue';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof SelectButton> = {
  title: 'UI/SelectButton',
  component: SelectButton,
  parameters: { layout: 'padded' },
  args: { prefix: 'Сортировка:', size: 'small', active: true },
  argTypes: { size: { control: 'inline-radio', options: ['small', 'default'] } },
};

export default meta;

type Story = StoryObj<typeof SelectButton>;

const withValue = (value: string) => (args: object) => ({
  components: { SelectButton },
  setup: () => ({ args, value }),
  template: '<SelectButton v-bind="args">{{ value }}</SelectButton>',
});

/**
 * Малый, значение по умолчанию (строка счёта «Задач» от 768, K-52): рамка
 * `--line`, подпись `--sub`, значение `--ink` 500, каретка 16 справа 8. Tab —
 * кольцо `--accent`. Меню с группами — `UI/Menu → Groups`.
 */
export const Small: Story = {
  args: { active: false },
  render: withValue('Создана, сначала новые'),
};

/** Малый, выбрано не по умолчанию: рамка `--accT`, как у применённого фильтра (TW-21.19). */
export const SmallActive: Story = { render: withValue('Название, А → Я') };

/** Меню открыто: `aria-expanded="true"`, рамка `--accT`. */
export const SmallExpanded: Story = {
  args: { expanded: true },
  render: withValue('Название, А → Я'),
};

/**
 * Обычный — ряд фильтров на 375 во всю ширину (TW-21.21): 13.5/500, поля 9 32 9 12,
 * высота 40, подпись и значение `--ink`. Узкая витрина 343 — длинное значение
 * обрезается многоточием, подпись остаётся.
 */
export const DefaultNarrow: Story = {
  args: { size: 'default' },
  decorators: [() => ({ template: '<div style="width: 343px"><story /></div>' })],
  render: withValue('Изменена, сначала новые — длинное значение'),
};

/** Тёмный режим (TW-21.34): те же токены `--s2` / `--line` / `--accT` / `--sub`. */
export const Dark: Story = {
  globals: { mode: 'dark' },
  render: (args) => ({
    components: { SelectButton },
    setup: () => ({ args }),
    template: `
      <div style="display: flex; gap: 12px; align-items: center">
        <SelectButton v-bind="args" :active="false">Создана, сначала новые</SelectButton>
        <SelectButton v-bind="args">Название, А → Я</SelectButton>
      </div>
    `,
  }),
};
