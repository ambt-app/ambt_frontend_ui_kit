import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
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
      options: ['loading', 'noAccess', 'deleted', 'trashed', 'error', 'empty'],
    },
    shape: { control: 'inline-radio', options: ['task', 'page', 'person'] },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 760, height: 560, border: '1px solid var(--line)' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof EntityDrawerState>;

/** NF-15.7: «Нет доступа к трекеру» — замок, без названия и контента. */
export const NoAccess: Story = {
  args: {
    title: 'Нет доступа к трекеру',
    description: 'Попросите администратора организации выдать доступ к продукту.',
  },
};

/** WK-32: страница в корзине — одно действие «Открыть в вики». */
export const Trashed: Story = {
  args: {
    state: 'trashed',
    title: 'Страница в корзине',
    description: 'Восстановить её можно в корзине пространства «Разработка»',
    action: <Button variant="secondary">Открыть в вики</Button>,
  },
};

export const Deleted: Story = {
  args: {
    state: 'deleted',
    title: 'Удалено',
    description: 'Страницу удалили из корзины, или ссылка неверна',
  },
};

/** NF-15.9: «Не удалось загрузить» — без иконки, «Повторить». */
export const LoadError: Story = {
  args: {
    state: 'error',
    title: 'Не удалось загрузить',
    retryLabel: 'Повторить',
    onRetry: () => {},
  },
};

/** NF-15.6: загрузка — скелет шапки и трёх строк. */
export const Loading: Story = { args: { state: 'loading', title: 'Загрузка' } };

/** Скелет карточки человека — плашка 76 в шапке. */
export const LoadingPerson: Story = {
  args: { state: 'loading', shape: 'person', title: 'Загрузка' },
  decorators: [
    (Story) => (
      <div style={{ width: 440 }}>
        <Story />
      </div>
    ),
  ],
};
