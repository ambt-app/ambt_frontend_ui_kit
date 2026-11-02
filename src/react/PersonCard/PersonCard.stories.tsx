import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Drawer } from '../Drawer';
import { TaskChip } from '../TaskChip';
import type { PersonCardProps } from './model/types';
import { PersonCard, PersonCardSection } from './PersonCard';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof PersonCard> = {
  title: 'UI/PersonCard',
  component: PersonCard,
  parameters: { layout: 'fullscreen' },
  args: {
    name: 'Дарья Соколова',
    initials: 'ДС',
    position: 'Ведущий инженер',
    email: 'd.sokolova@example.com',
    department: 'Разработка',
    memberRole: 'Администратор',
    joined: '12 марта 2026',
    emailLabel: 'Почта',
    departmentLabel: 'Отдел',
    roleLabel: 'Роль',
    joinedLabel: 'В организации с',
    closeLabel: 'Закрыть',
    loadingLabel: 'Загрузка',
  },
  argTypes: {
    status: { control: 'inline-radio', options: ['ready', 'loading', 'former', 'error'] },
  },
};

export default meta;

type Story = StoryObj<typeof PersonCard>;

const tasks = (
  <PersonCardSection title="Задачи">
    <ul style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: 0, padding: 0 }}>
      {(
        [
          ['DEV-14', 'Перенести авторизацию на новый шлюз', 'В работе', 'progress'],
          ['DEV-18', 'Пустое состояние для «Моих задач»', 'Ревью', 'progress'],
          ['OPS-7', 'Ротация ключей стенда', 'К выполнению', 'todo'],
        ] as const
      ).map(([key, title, status, tone]) => (
        <li key={key} style={{ listStyle: 'none' }}>
          <TaskChip
            href={`?task=${key}`}
            taskKey={key}
            title={title}
            status={status}
            statusTone={tone}
            type="task"
          />
        </li>
      ))}
    </ul>
  </PersonCardSection>
);

/**
 * Карточка в шторке хоста: `Drawer flush width="narrow"`, шапку с «Закрыть ✕»
 * рисует карточка. На 375 шторка — экран целиком.
 */
const InDrawer = (props: PersonCardProps) => {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Открыть карточку</Button>
      <Drawer
        open={open}
        flush
        width="narrow"
        // Бывший участник и сбой — без данных человека и в имени шторки (ревью #123).
        title={
          props.status === 'former' || props.status === 'error'
            ? (props.stateTitle ?? 'Карточка человека')
            : (props.name ?? 'Карточка человека')
        }
        closeLabel="Закрыть"
        onClose={() => setOpen(false)}
      >
        <PersonCard {...props} onClose={() => setOpen(false)} />
      </Drawer>
    </div>
  );
};

/** ADR-074, решение 9: аватар, имя, должность, почта, отдел, роль, дата и блок «Задачи». */
export const Default: Story = {
  render: (args) => <InDrawer {...args}>{tasks}</InDrawer>,
};

export const Loading: Story = {
  args: { status: 'loading' },
  render: (args) => <InDrawer {...args} />,
};

/** Бывший участник — без данных и сырого id. */
export const Former: Story = {
  args: {
    status: 'former',
    stateTitle: 'Бывший участник',
    stateDescription: 'Человек больше не состоит в организации.',
  },
  render: (args) => <InDrawer {...args} />,
};

export const LoadError: Story = {
  args: {
    status: 'error',
    stateTitle: 'Не удалось загрузить',
    retryLabel: 'Повторить',
    onRetry: () => {},
  },
  render: (args) => <InDrawer {...args} />,
};
