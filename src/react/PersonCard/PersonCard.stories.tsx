import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Drawer } from '../Drawer';
import type { PersonCardProps } from './model/types';
import { PersonCard, PersonCardMore, PersonCardSection, PersonCardTask } from './PersonCard';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof PersonCard> = {
  title: 'UI/PersonCard',
  component: PersonCard,
  parameters: { layout: 'fullscreen' },
  args: {
    name: 'Тимур Алиев',
    initials: 'ТА',
    position: 'Бэкенд-разработчик',
    email: 't.aliev@taiga.team',
    memberRole: 'Участник',
    department: 'Разработка',
    joined: '2 июн 2024',
    emailLabel: 'Почта',
    roleLabel: 'Роль',
    departmentLabel: 'Отдел',
    joinedLabel: 'В организации с',
    formerLabel: 'Бывший участник',
    closeLabel: 'Закрыть',
    loadingLabel: 'Загрузка',
  },
  argTypes: {
    status: {
      control: 'inline-radio',
      options: ['ready', 'loading', 'former', 'noAccess', 'error'],
    },
  },
};

export default meta;

type Story = StoryObj<typeof PersonCard>;

const TASKS = [
  ['DEV-14', 'Перенести авторизацию на новый шлюз', 'В работе', 'progress', 'task'],
  ['DEV-16', 'Индикатор перехода на кнопках входа', 'Ревью', 'progress', 'bug'],
  ['DEV-22', 'Обновить конфиг прокси на стенде', 'Готово', 'done', 'task'],
  ['DEV-23', 'Прогнать нагрузочный тест входа', 'В работе', 'progress', 'task'],
  ['DEV-11', 'Тосты во всю ширину до 480', 'В работе', 'progress', 'task'],
] as const;

const tasks = (
  <PersonCardSection title="Задачи">
    {TASKS.map(([key, title, status, tone, type]) => (
      <PersonCardTask
        key={key}
        href={`?task=${key}`}
        taskKey={key}
        title={title}
        status={status}
        statusTone={tone}
        type={type}
      />
    ))}
    <PersonCardMore href="#more">Ещё 3 в трекере</PersonCardMore>
  </PersonCardSection>
);

/**
 * Карточка в шторке хоста: `Drawer flush width="narrow"` (440), шапку с
 * «Закрыть ✕» рисует карточка. На 375 шторка — экран целиком (NF-16).
 */
const InDrawer = (props: PersonCardProps) => {
  const [open, setOpen] = useState(true);
  // Бывший участник и сбой — без данных человека и в имени шторки.
  const title =
    props.status && props.status !== 'ready'
      ? (props.stateTitle ?? 'Карточка человека')
      : (props.name ?? 'Карточка человека');
  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Открыть карточку</Button>
      <Drawer
        open={open}
        flush
        width="narrow"
        title={title}
        closeLabel="Закрыть"
        onClose={() => setOpen(false)}
      >
        <PersonCard {...props} onClose={() => setOpen(false)} />
      </Drawer>
    </div>
  );
};

/** NF-16.1…16.3, K-40: аватар 76, сведения плашкой, «Задачи» и «Ещё 3 в трекере». */
export const Default: Story = {
  render: (args) => <InDrawer {...args}>{tasks}</InDrawer>,
};

/** Пустой блок: «Открытых задач нет». */
export const EmptyBlock: Story = {
  render: (args) => (
    <InDrawer {...args}>
      <PersonCardSection title="Задачи" emptyText="Открытых задач нет" />
    </InDrawer>
  ),
};

/** Без блока — нет доступа к трекеру: только сведения. */
export const NoBlock: Story = { render: (args) => <InDrawer {...args} /> };

export const Loading: Story = {
  args: { status: 'loading' },
  render: (args) => <InDrawer {...args} />,
};

/** NF-16.10: бывший участник — заглушка 76 и подпись, без данных. */
export const Former: Story = {
  args: { status: 'former', stateTitle: 'Бывший участник' },
  render: (args) => <InDrawer {...args} />,
};

/** «Нет доступа» — вызывающий не в организации. */
export const NoAccess: Story = {
  args: {
    status: 'noAccess',
    stateTitle: 'Нет доступа',
    stateDescription: 'Карточки людей видят участники организации',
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

/**
 * K-50 (WK-07.23, WK-07.24): строки задач под страницей вики — плотные (40 и на
 * 375), задача в архиве с погашенным значком и без значка.
 */
export const TaskRows: Story = {
  render: () => (
    <div style={{ width: 700, maxWidth: '100%', padding: 16 }}>
      <PersonCardTask
        href="#DEV-14"
        taskKey="DEV-14"
        title="Перевести шлюз на новый маршрут"
        type="task"
        status="В работе"
        statusTone="progress"
        dense
      />
      <PersonCardTask
        href="#DEV-3"
        taskKey="DEV-3"
        title="Старый шлюз"
        type="bug"
        status="в архиве"
        archived
        dense
      />
      <PersonCardTask
        href="#DEV-2"
        taskKey="DEV-2"
        title="Схема маршрутов"
        status="в архиве"
        archived
        dense
      />
    </div>
  ),
};
