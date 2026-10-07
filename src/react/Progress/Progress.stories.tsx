import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Progress } from './Progress';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Progress> = {
  title: 'UI/Progress',
  component: Progress,
  parameters: { layout: 'centered' },
  args: { done: 3, inProgress: 2, todo: 3, 'aria-label': '3 из 8 готово' },
  argTypes: {
    done: { control: { type: 'number', min: 0 } },
    inProgress: { control: { type: 'number', min: 0 } },
    todo: { control: { type: 'number', min: 0 } },
  },
  // Ширину полосе задаёт место; плитка K-12 — 300 содержимого (340 с полями 20).
  render: (args) => (
    <div style={{ width: 300 }}>
      <Progress {...args} />
    </div>
  ),
};

export default meta;

type Story = StoryObj<typeof Progress>;

/** K-12 «частично»: 3 готово, 2 в работе, 3 к выполнению — «3 из 8 готово». */
export const Partial: Story = {};

/** K-12 «всё готово»: один отрезок `--ok`, без зазоров — «5 из 5 готово». */
export const AllDone: Story = {
  args: { done: 5, inProgress: 0, todo: 0, 'aria-label': '5 из 5 готово' },
};

/** Ничего не начато: одна дорожка `--line`. */
export const NothingStarted: Story = {
  args: { done: 0, inProgress: 0, todo: 4, 'aria-label': '0 из 4 готово' },
};

/**
 * K-12 «Задач нет»: полосы нет, компонент ничего не рисует. Подпись «Задач нет»
 * в кадре — текст потребителя.
 */
export const NoTasks: Story = {
  args: { done: 0, inProgress: 0, todo: 0, 'aria-label': 'Задач нет' },
};
