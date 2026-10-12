import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { ProgressBar } from './ProgressBar';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof ProgressBar> = {
  title: 'UI/ProgressBar',
  component: ProgressBar,
  parameters: { layout: 'padded' },
  args: { value: 64, 'aria-label': 'Загрузка требования.docx' },
  argTypes: {
    tone: { control: 'inline-radio', options: ['accent', 'warn', 'err'] },
    size: { control: 'inline-radio', options: [6, 8] },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof ProgressBar>;

/** Загрузка вложения (WK-10.3): 6, --accent. */
export const Upload: Story = {};

/** Место для файлов (WK-30): 8, с 90 % --warn, на 100 % — --err. */
export const Space: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <ProgressBar size={8} value={42} aria-label="Место для файлов" />
      <ProgressBar size={8} value={93} tone="warn" aria-label="Место для файлов" />
      <ProgressBar size={8} value={100} tone="err" aria-label="Место для файлов" />
    </div>
  ),
};
