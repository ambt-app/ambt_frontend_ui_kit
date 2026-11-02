import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { EntityDrawerState } from './EntityDrawerState';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof EntityDrawerState> = {
  title: 'UI/EntityDrawerState',
  component: EntityDrawerState,
  parameters: { layout: 'fullscreen' },
  args: {
    state: 'noAccess',
    closeLabel: 'Закрыть',
    onClose: () => {},
  },
  argTypes: {
    state: {
      control: 'inline-radio',
      options: ['loading', 'noAccess', 'deleted', 'error', 'former'],
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 480, height: 480, border: '1px solid var(--line)' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof EntityDrawerState>;

/** ADR-074, решение 5: «Нет доступа» — без названия и контента сущности. */
export const NoAccess: Story = {
  args: {
    title: 'Нет доступа',
    description: 'У вас нет доступа к этой странице. Попросите администратора пространства.',
  },
};

export const Deleted: Story = {
  args: { state: 'deleted', title: 'Удалено', description: 'Этой задачи больше нет.' },
};

export const ErrorWithRetry: Story = {
  args: {
    state: 'error',
    title: 'Не удалось загрузить',
    retryLabel: 'Повторить',
    onRetry: () => {},
  },
};

export const Former: Story = {
  args: { state: 'former', title: 'Бывший участник', description: 'Человек покинул организацию.' },
};

export const Loading: Story = { args: { state: 'loading', title: 'Загрузка' } };
