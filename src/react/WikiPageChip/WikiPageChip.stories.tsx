import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { TaskChip } from '../TaskChip';
import { WikiPageChip } from './WikiPageChip';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof WikiPageChip> = {
  title: 'UI/WikiPageChip',
  component: WikiPageChip,
  parameters: { layout: 'padded' },
  args: {
    href: '?wiki=128',
    title: 'Регламент релиза',
    space: 'Разработка',
  },
  argTypes: {
    unavailable: { control: 'inline-radio', options: [undefined, 'denied', 'deleted'] },
  },
};

export default meta;

type Story = StoryObj<typeof WikiPageChip>;

/** AMBT-171: иконка страницы, название и пространство. */
export const Default: Story = {};

/** Нет доступа: замок и подпись, без названия и пространства. */
export const Denied: Story = {
  args: { unavailable: 'denied', unavailableLabel: 'Нет доступа' },
};

/** Удалена: корзина, пунктир и подпись. */
export const Deleted: Story = {
  args: { unavailable: 'deleted', unavailableLabel: 'Удалено' },
};

/**
 * Чипы в описании задачи на 720 и 343: страница, длинное название и
 * пространство, нет доступа, удалена — и чип задачи «Нет доступа» рядом.
 */
export const InText: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
      {[720, 343].map((width) => (
        <p key={width} style={{ width, margin: 0, fontSize: 15, lineHeight: 1.6 }}>
          Порядок выката описан в{' '}
          <WikiPageChip href="?wiki=128" title="Регламент релиза" space="Разработка" />, схема
          стенда —{' '}
          <WikiPageChip
            href="?wiki=131"
            title="Стенд прод-компоуза: порты, сертификаты и проверка"
            space="Инфраструктура и эксплуатация"
          />
          , закрытая заметка —{' '}
          <WikiPageChip href="?wiki=140" unavailable="denied" unavailableLabel="Нет доступа" />,
          старая — <WikiPageChip unavailable="deleted" unavailableLabel="Удалено" />, задача
          безопасности —{' '}
          <TaskChip
            href="?task=SEC-2"
            taskKey="SEC-2"
            unavailable="denied"
            unavailableLabel="Нет доступа"
          />
          .
        </p>
      ))}
    </div>
  ),
};
