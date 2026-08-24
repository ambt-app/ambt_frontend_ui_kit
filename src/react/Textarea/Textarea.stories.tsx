import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Textarea } from './Textarea';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Textarea> = {
  title: 'UI/Textarea',
  component: Textarea,
  parameters: { layout: 'padded' },
  args: { label: 'Описание', placeholder: 'Что нужно сделать и почему' },
};

export default meta;

type Story = StoryObj<typeof Textarea>;

export const Default: Story = {};

export const Filled: Story = {
  args: { defaultValue: 'Импорт падает на файлах с BOM. Проверить кодировку до парсинга.' },
};

export const WithError: Story = {
  args: { defaultValue: '', error: 'Опишите задачу хотя бы одним предложением' },
};

/** Во время сохранения поле выключено, но «Отмена» рядом остаётся живой. */
export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'Импорт падает на файлах с BOM.' },
};
