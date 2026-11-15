import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { SelectButton } from './SelectButton';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof SelectButton> = {
  title: 'UI/SelectButton',
  component: SelectButton,
  parameters: { layout: 'padded' },
  args: { prefix: 'Сортировка:', children: 'Название, А → Я', size: 'small', active: true },
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'default'] },
    children: { control: 'text' },
  },
};

export default meta;

type Story = StoryObj<typeof SelectButton>;

/**
 * Малый, значение по умолчанию (строка счёта «Задач» от 768, K-52): рамка
 * `--line`, подпись `--sub`, значение `--ink` 500, каретка 16 справа 8. Tab —
 * кольцо `--accent`. Меню с группами — `UI/Menu → Groups`.
 */
export const Small: Story = {
  args: { children: 'Создана, сначала новые', active: false },
};

/** Малый, выбрано не по умолчанию: рамка `--accT`, как у применённого фильтра (TW-21.19). */
export const SmallActive: Story = {};

/** Меню открыто: `aria-expanded="true"`, рамка `--accT`. */
export const SmallExpanded: Story = { args: { expanded: true } };

/**
 * Обычный — ряд фильтров на 375 во всю ширину (TW-21.21): 13.5/500, поля 9 32 9 12,
 * высота 40, подпись и значение `--ink`. Узкая витрина 343 — длинное значение
 * обрезается многоточием, подпись остаётся.
 */
export const DefaultNarrow: Story = {
  args: { size: 'default', children: 'Изменена, сначала новые — длинное значение' },
  decorators: [
    (Story) => (
      <div style={{ width: 343 }}>
        <Story />
      </div>
    ),
  ],
};

/** Тёмный режим (TW-21.34): те же токены `--s2` / `--line` / `--accT` / `--sub`. */
export const Dark: Story = {
  globals: { mode: 'dark' },
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <SelectButton {...args} active={false}>
        Создана, сначала новые
      </SelectButton>
      <SelectButton {...args} />
    </div>
  ),
};
