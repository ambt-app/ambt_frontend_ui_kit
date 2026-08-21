import { PlusIcon } from '@ambt-app/icons/react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { ClickableCard } from './ClickableCard';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof ClickableCard> = {
  title: 'UI/ClickableCard',
  component: ClickableCard,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Создать доску',
    icon: <PlusIcon width={36} height={36} />,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 410 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof ClickableCard>;

export const Default: Story = {};

/** Без иконки: плитка остаётся действием, слот просто не рисуется. */
export const LabelOnly: Story = {
  args: { icon: undefined },
};

/** Длинная подпись переносится по ширине из макета, а не растягивает плитку. */
export const LongLabel: Story = {
  args: { children: 'Создать доску для нового направления работы' },
};

export const Disabled: Story = {
  args: { disabled: true },
};
