import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Modal } from '../Modal';
import { Tooltip } from './Tooltip';

const flag = (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none">
    <path
      d="M6 20.5V3.75M6 4.5H17.25L14.75 8.75L17.25 13H6"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const text = 'Ждём от заказчика тексты писем на трёх языках — без них шаблоны не собрать.';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Tooltip> = {
  title: 'UI/Tooltip',
  component: Tooltip,
  parameters: { layout: 'centered' },
  args: {
    content: text,
    children: (
      <button type="button" style={{ padding: '6px 12px' }}>
        Наведите или дойдите Tab
      </button>
    ),
  },
  argTypes: { children: { control: false }, focusTarget: { control: false } },
};

export default meta;

type Story = StoryObj<typeof Tooltip>;

/** Подсказка у самого фокусируемого элемента. */
export const Default: Story = {};

const Card = ({ comment }: { comment?: string }) => {
  const [card, setCard] = useState<HTMLElement | null>(null);
  return (
    <article
      ref={setCard}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: фокус берёт карточка, как на доске
      tabIndex={0}
      aria-label="DEV-23 · Шаблоны писем · С помехой"
      style={{
        position: 'relative',
        width: 264,
        padding: 12,
        background: 'var(--warnBg)',
        border: 'var(--bw) solid var(--warnLine)',
        borderRadius: 'var(--rc)',
        fontFamily: 'var(--fb)',
        fontSize: 13.5,
        color: 'var(--ink)',
      }}
    >
      <span style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
        <span style={{ fontFamily: 'var(--fm)', fontSize: 11, color: 'var(--accT)' }}>DEV-23</span>
        <Tooltip
          focusTarget={card}
          style={{ position: 'relative', zIndex: 1 }}
          content={
            <>
              <span style={{ display: 'block', color: 'var(--sub)' }}>Д. Соколова, 2 окт</span>
              {comment}
            </>
          }
        >
          <span role="img" aria-label="С помехой" style={{ display: 'grid', color: 'var(--warn)' }}>
            {flag}
          </span>
        </Tooltip>
      </span>
      <a href="#opened" tabIndex={-1} style={{ color: 'inherit', textDecoration: 'none' }}>
        Шаблоны писем на трёх языках
        <span style={{ position: 'absolute', inset: 0 }} />
      </a>
    </article>
  );
};

/**
 * NF-18.40 и NF-18.41: значок в карточке, фокус берёт карточка; с комментарием и без.
 * Ссылка растянута на карточку, как на доске: нажатие на панель её не открывает.
 */
export const OnCard: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 96, paddingBottom: 96 }}>
      <Card comment={text} />
      <Card />
    </div>
  ),
};

const InModalExample = () => {
  const [open, setOpen] = useState(true);
  return (
    <Modal open={open} title="Окно" closeLabel="Закрыть" onClose={() => setOpen(false)}>
      <Tooltip content={text}>
        <button type="button" style={{ padding: '6px 12px' }}>
          Подсказка в окне
        </button>
      </Tooltip>
    </Modal>
  );
};

/** В модальном окне один Escape прячет подсказку и закрывает окно. */
export const InModal: Story = { render: () => <InModalExample /> };
