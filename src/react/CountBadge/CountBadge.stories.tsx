import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { CountBadge } from './CountBadge';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof CountBadge> = {
  title: 'UI/CountBadge',
  component: CountBadge,
  parameters: { layout: 'centered' },
  args: { count: 9, ringed: false },
  argTypes: { ringed: { control: 'boolean' } },
};

export default meta;

type Story = StoryObj<typeof CountBadge>;

export const Default: Story = {};

/** Дальше 99 значок показывает «99+»; ноль не рисуется вовсе. */
export const Over99: Story = { args: { count: 140 } };

const row: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  height: 36,
  padding: '0 16px',
  width: 196,
  boxSizing: 'border-box',
  background: 'var(--surface)',
  color: 'var(--ink)',
  font: '500 13.5px var(--fb)',
};

/**
 * Три поверхности рейла (ADR-105, решение 9; CH-10.3): пилюля справа в строке «Чат» развёрнутого
 * рейла; поверх иконки справа сверху с обводкой цветом рейла у свёрнутого рейла 56; у вкладки
 * «Чат» мобильного топбара. Место значка — раскладка потребителя.
 */
export const OnRail: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start' }}>
      <div style={row}>
        <span style={{ flex: 1 }}>Чат</span>
        <CountBadge count={9} />
      </div>
      <div
        style={{
          position: 'relative',
          width: 56,
          height: 40,
          display: 'grid',
          placeItems: 'center',
          background: 'var(--surface)',
          color: 'var(--ink)',
        }}
      >
        <span aria-hidden="true">◧</span>
        <CountBadge
          count={99}
          ringed
          style={{ position: 'absolute', left: 'calc(50% + 2px)', top: 3 }}
        />
      </div>
      <div style={{ ...row, width: 'auto', gap: 6, padding: '0 12px' }}>
        <span>Чат</span>
        <CountBadge count={140} />
      </div>
    </div>
  ),
};
