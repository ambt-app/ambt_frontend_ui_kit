import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Spinner } from './Spinner';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Spinner> = {
  title: 'UI/Spinner',
  component: Spinner,
  parameters: { layout: 'centered' },
  args: { size: 14, tone: 'default' },
  argTypes: {
    size: { control: 'inline-radio', options: [12, 14] },
    tone: { control: 'inline-radio', options: ['default', 'on-color'] },
  },
};

export default meta;

type Story = StoryObj<typeof Spinner>;

export const Default: Story = {};

export const Small: Story = { args: { size: 12 } };

/** На бренд-подложке серое кольцо тонет — для неё есть отдельный тон. */
export const OnColor: Story = {
  args: { tone: 'on-color' },
  render: (args) => (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 48,
        height: 32,
        borderRadius: 'var(--radius)',
        background: 'var(--accent)',
      }}
    >
      <Spinner {...args} />
    </span>
  ),
};
