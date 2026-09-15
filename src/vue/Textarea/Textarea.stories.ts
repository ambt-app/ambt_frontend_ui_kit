import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import type { TextareaProps } from './model/types';
import Textarea from './Textarea.vue';

const meta = {
  title: 'UI/Textarea',
  component: Textarea,
  parameters: { layout: 'padded' },
  args: { label: 'Описание', placeholder: 'Что нужно сделать и почему' },
  render: (args) => ({
    components: { Textarea },
    setup: () => ({ args }),
    template: '<Textarea v-bind="args" />',
  }),
} satisfies Meta<TextareaProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Filled: Story = {
  args: { modelValue: 'Импорт падает на файлах с BOM. Проверить кодировку до парсинга.' },
};

export const WithError: Story = {
  args: { modelValue: '', error: 'Опишите задачу хотя бы одним предложением' },
};

/** Подсказка под полем; при ошибке остаётся и стоит под ней. */
export const WithHint: Story = {
  args: { hint: 'Ссылки и критерии готовности тоже сюда' },
};

export const WithErrorAndHint: Story = {
  args: {
    modelValue: '',
    error: 'Опишите задачу хотя бы одним предложением',
    hint: 'Ссылки и критерии готовности тоже сюда',
  },
};

/** Во время сохранения поле выключено, но «Отмена» рядом остаётся живой. */
export const Disabled: Story = {
  args: { disabled: true, modelValue: 'Импорт падает на файлах с BOM.' },
};
