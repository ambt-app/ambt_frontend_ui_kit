import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { TaskChip } from './TaskChip';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof TaskChip> = {
  title: 'UI/TaskChip',
  component: TaskChip,
  parameters: { layout: 'padded' },
  args: {
    href: '#DEV-14',
    taskKey: 'DEV-14',
    title: 'Перенести авторизацию на новый шлюз',
    status: 'В работе',
    statusTone: 'progress',
    type: 'task',
  },
  argTypes: {
    type: { control: 'inline-radio', options: ['epic', 'story', 'task', 'bug', 'subtask'] },
    statusTone: { control: 'inline-radio', options: ['todo', 'progress', 'done'] },
  },
};

export default meta;

type Story = StoryObj<typeof TaskChip>;

/** K-25, WK-09.1: тип, ключ, название, статус точкой и словом. */
export const Default: Story = {};

/**
 * WK-09.1…09.4 и WK-07.1: чипы в абзаце страницы — обычный, история, нет доступа
 * (только ключ), в архиве. Чип стоит в строке и опущен на 3 к базовой линии.
 */
export const InText: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
      {[720, 343].map((width) => (
        <p key={width} style={{ width, margin: 0, fontSize: 15, lineHeight: 1.6 }}>
          Переезд шлюза ведём задачей{' '}
          <TaskChip
            href="#DEV-14"
            taskKey="DEV-14"
            title="Перенести авторизацию на новый шлюз"
            status="В работе"
            statusTone="progress"
            type="task"
          />
          , пустое состояние —{' '}
          <TaskChip
            href="#DEV-18"
            taskKey="DEV-18"
            title="Пустое состояние для «Моих задач»"
            status="Ревью"
            statusTone="progress"
            type="story"
          />
          , инфраструктура — <TaskChip href="#OPS-7" taskKey="OPS-7" />, опрос закрыт{' '}
          <TaskChip
            href="#PIL-3"
            taskKey="PIL-3"
            title="Опрос пилотных команд"
            status="в архиве"
            archived
          />
          .
        </p>
      ))}
    </div>
  ),
};

/** K-39: «OPS-7 · нет доступа» — замок, пунктир, --sub, не ссылка. */
export const Denied: Story = {
  args: {
    href: '?task=SEC-2',
    taskKey: 'OPS-7',
    unavailable: 'noAccess',
    noAccessLabel: 'нет доступа',
  },
};

/** K-39: «DEV-6 · удалена» — пунктир, --sub, не ссылка. */
export const Deleted: Story = {
  args: { href: '?task=DEV-6', taskKey: 'DEV-6', unavailable: 'deleted', deletedLabel: 'удалена' },
};

/** Компактный (K-15): чип в отрывке строки уведомления — 20, текст 12, название до 132. */
export const Compact: Story = {
  render: () => (
    <p style={{ maxWidth: 420, fontSize: 12.5, lineHeight: 1.6, color: 'var(--sub)' }}>
      Готово, ждём только{' '}
      <TaskChip size="compact" taskKey="DEV-31" title="Отключить старый кластер" type="task" /> —
      после него проверю вход ещё раз.
    </p>
  ),
};
