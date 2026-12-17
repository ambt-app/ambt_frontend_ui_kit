import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { MessageChip } from './MessageChip';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof MessageChip> = {
  title: 'UI/MessageChip',
  component: MessageChip,
  parameters: { layout: 'padded' },
  args: {
    href: '/chat/c/c-7/m/m-31',
    author: 'Т. Алиев',
    text: 'Беру, к обеду будет фикс. Такое уже было с SameSite.',
    note: '#Релиз 1.6',
    messageLabel: 'Сообщение',
    deletedLabel: 'удалено',
    notFoundLabel: 'недоступно',
  },
  argTypes: {
    unavailable: {
      control: 'inline-radio',
      options: [undefined, 'deleted', 'notFound', 'noGrant'],
    },
  },
};

export default meta;

type Story = StoryObj<typeof MessageChip>;

/** K-63 · обычный: значок чата, «Автор:», начало текста, «· беседа». */
export const Default: Story = {};

/**
 * K-63: лист состояний — обычный, личные сообщения, удалено, недоступно, нет гранта
 * (402 / 403). Наведение и фокус — мышью и Tab.
 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: '180px minmax(0, 1fr)', gap: 16 }}>
      {(
        [
          ['обычный', {}],
          ['личные сообщения', { note: 'Личные сообщения' }],
          ['удалено', { unavailable: 'deleted' }],
          ['недоступно', { unavailable: 'notFound' }],
          ['нет гранта · 402 / 403', { unavailable: 'noGrant' }],
        ] as const
      ).map(([name, state]) => (
        <div key={name} style={{ display: 'contents' }}>
          <span style={{ color: 'var(--sub)', fontSize: 11 }}>{name}</span>
          <div style={{ minWidth: 0 }}>
            <MessageChip {...args} {...state} />
          </div>
        </div>
      ))}
    </div>
  ),
};

/** K-63 · 375: текст до 120 знаков ширины, остальное — многоточие. */
export const Narrow: Story = {
  render: (args) => (
    <div style={{ width: 343 }}>
      <p style={{ lineHeight: 1.7 }}>
        Смотри ещё <MessageChip {...args} /> и <MessageChip {...args} unavailable="deleted" />
      </p>
    </div>
  ),
};
