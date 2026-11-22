import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { TaskChip } from '../TaskChip';
import { WikiPageChip } from './WikiPageChip';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof WikiPageChip> = {
  title: 'UI/WikiPageChip',
  component: WikiPageChip,
  parameters: { layout: 'padded' },
  args: {
    href: '?wiki=91',
    number: '91',
    title: 'Комментарии к задачам',
    space: 'Разработка',
    pageLabel: 'Страница',
    noAccessLabel: 'нет доступа',
    deletedLabel: 'удалена',
    trashedLabel: 'в корзине',
    archivedLabel: 'в архиве',
  },
  argTypes: {
    unavailable: { control: 'inline-radio', options: [undefined, 'noAccess', 'deleted'] },
  },
};

export default meta;

type Story = StoryObj<typeof WikiPageChip>;

/** K-38 · обычная: иконка страницы, название, «· пространство». */
export const Default: Story = {};

const LONG = 'Согласование формата событий между трекером, вики и будущим продуктом уведомлений';

/**
 * K-38, NF-17.1: лист состояний — обычная, в корзине, архивное пространство,
 * нет доступа, удалена, длинное название. Наведение и фокус — мышью и Tab.
 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: '180px minmax(0, 1fr)', gap: 16 }}>
      {(
        [
          ['обычная', {}],
          ['в корзине', { trashed: true }],
          ['архивное пространство', { archived: true }],
          ['нет доступа', { unavailable: 'noAccess' }],
          ['удалена', { unavailable: 'deleted' }],
          ['длинное название', { title: LONG }],
          ['длинное · в корзине', { title: LONG, trashed: true }],
        ] as const
      ).map(([name, state]) => (
        <div key={name} style={{ display: 'contents' }}>
          <span style={{ color: 'var(--sub)', fontSize: 11 }}>{name}</span>
          <div style={{ minWidth: 0 }}>
            <WikiPageChip {...args} {...state} />
          </div>
        </div>
      ))}
    </div>
  ),
};

/**
 * NF-17.1 «Образцы» и K-39: чипы в тексте задачи на 720 и 343 — страница,
 * в корзине, нет доступа, удалена — и чип задачи «нет доступа» рядом.
 */
export const InText: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
      {[720, 343].map((width) => (
        <p key={width} style={{ width, margin: 0, fontSize: 13.5, lineHeight: 1.7 }}>
          Схема — в <WikiPageChip {...args} />, черновик — <WikiPageChip {...args} trashed />,
          закрытая заметка — <WikiPageChip {...args} number="140" unavailable="noAccess" />, старая
          — <WikiPageChip {...args} number="12" unavailable="deleted" />, задача безопасности —{' '}
          <TaskChip
            href="?task=OPS-7"
            taskKey="OPS-7"
            unavailable="noAccess"
            noAccessLabel="нет доступа"
          />
          .
        </p>
      ))}
    </div>
  ),
};

/** Компактный (K-15): страница и страница без доступа в отрывке строки уведомления. */
export const Compact: Story = {
  render: () => (
    <p style={{ maxWidth: 420, fontSize: 12.5, lineHeight: 1.6, color: 'var(--sub)' }}>
      @К. Кузнецова, сверь <WikiPageChip size="compact" title="Переезд стенда авторизации" /> и логи
      —{' '}
      <WikiPageChip
        size="compact"
        number="91"
        unavailable="noAccess"
        pageLabel="Страница"
        noAccessLabel="нет доступа"
      />
      .
    </p>
  ),
};
