import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { KeyChip } from './KeyChip';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof KeyChip> = {
  title: 'UI/KeyChip',
  component: KeyChip,
  parameters: { layout: 'centered' },
  args: { children: 'DEV', variant: 'bordered', size: 11.5 },
  argTypes: {
    variant: { control: 'inline-radio', options: ['bordered', 'plain'] },
    size: { control: 'inline-radio', options: [12.5, 11.5, 11] },
  },
};

export default meta;

type Story = StoryObj<typeof KeyChip>;

export const Bordered: Story = {};

export const Plain: Story = { args: { variant: 'plain' } };

/** Ключ задачи целиком — то же начертание, что и у префикса доски. */
export const TaskKey: Story = { args: { children: 'DEV-14', variant: 'plain', size: 11 } };

/** Ключ в шапке шторки задачи — крупнее строчного (прототип :1085). */
export const DrawerKey: Story = { args: { children: 'DEV-14', variant: 'plain', size: 12.5 } };
