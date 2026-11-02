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
    noAccessLabel: 'Нет доступа',
    deletedLabel: 'Удалено',
    trashedLabel: 'в корзине',
    loadingLabel: 'Загрузка',
  },
  argTypes: {
    unavailable: { control: 'inline-radio', options: [undefined, 'noAccess', 'deleted'] },
  },
};

export default meta;

type Story = StoryObj<typeof WikiPageChip>;

/** ADR-074, решение 6: иконка страницы, название и пространство. */
export const Default: Story = {};

/** Сводка ещё грузится: иконка и заглушка. */
export const Loading: Story = { args: { loading: true } };

/** Нет доступа: замок и подпись, без названия и пространства. */
export const NoAccess: Story = { args: { unavailable: 'noAccess' } };

/** Страницы нет: корзина, пунктир и «Удалено». */
export const Deleted: Story = { args: { unavailable: 'deleted' } };

/** В корзине: название и пространство, пунктир и пометка. */
export const Trashed: Story = { args: { trashed: true } };

/**
 * Чипы в описании задачи на 720 и 343: страница, длинное название и
 * пространство, в корзине, нет доступа, удалена — и чип задачи «Нет доступа».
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
          , черновик —{' '}
          <WikiPageChip
            href="?wiki=135"
            title="Черновик плана"
            space="Разработка"
            trashed
            trashedLabel="в корзине"
          />
          , закрытая заметка —{' '}
          <WikiPageChip href="?wiki=140" unavailable="noAccess" noAccessLabel="Нет доступа" />,
          старая — <WikiPageChip unavailable="deleted" deletedLabel="Удалено" />, задача
          безопасности —{' '}
          <TaskChip
            href="?task=SEC-2"
            taskKey="SEC-2"
            unavailable="noAccess"
            noAccessLabel="Нет доступа"
          />
          .
        </p>
      ))}
    </div>
  ),
};
