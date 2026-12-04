import { type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { favoriteToggleClassNames } from '../../core';
import { FavoriteToggle } from './FavoriteToggle';
import type { FavoriteToggleProps } from './model/types';

// Тексты — словари трекера и вики, здесь — образцы (ADR-084, р. 8).
const RU = { addLabel: 'В избранное', removeLabel: 'Убрать из избранного' };

const Interactive = ({
  initial = false,
  ...rest
}: Omit<FavoriteToggleProps, 'pressed'> & { initial?: boolean }) => {
  const [pressed, setPressed] = useState(initial);
  return <FavoriteToggle {...rest} pressed={pressed} onPressedChange={setPressed} />;
};

const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>{children}</div>
);

const meta: Meta<typeof FavoriteToggle> = {
  title: 'UI/FavoriteToggle',
  component: FavoriteToggle,
  parameters: { layout: 'centered' },
  args: { ...RU, pressed: false },
};

export default meta;

type Story = StoryObj<typeof FavoriteToggle>;

export const Default: Story = {};

/** NF-23, NF-24: карточка доски (28 / 18), менеджер фильтров (32 / 18), шапка доски (32 / 20), шторка задачи (30 / 16 в рамке). */
export const Variants: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {(['ghost-compact', 'ghost-list', 'ghost', 'outline'] as const).map((variant) => (
        <Row key={variant}>
          <code style={{ width: 120, fontSize: 12 }}>{variant}</code>
          <Interactive {...RU} variant={variant} />
          <Interactive {...RU} variant={variant} initial />
        </Row>
      ))}
    </div>
  ),
};

/**
 * NF-23.4 · карточка доски: неотмеченная звезда проявляется при наведении на
 * карточку и в своём фокусе, отмеченная видна всегда; на касании и уже 768 — всегда.
 */
export const RevealOnCardHover: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      {[
        ['DEV', 'Разработка', true],
        ['OPS', 'Эксплуатация', false],
      ].map(([key, name, initial]) => (
        <div
          key={key as string}
          className={favoriteToggleClassNames.revealHost}
          style={{
            width: 280,
            padding: '18px 18px 16px',
            background: 'var(--surface)',
            border: 'var(--bw) solid var(--line)',
            borderRadius: 'var(--rc)',
            boxShadow: 'var(--sh)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 28 }}>
            <span style={{ fontFamily: 'var(--fm)', fontSize: 11.5, color: 'var(--sub)' }}>
              {key}
            </span>
            <span style={{ flex: 1 }} />
            <Interactive {...RU} reveal initial={initial as boolean} />
          </div>
          <div style={{ fontSize: 16, fontWeight: 600, marginTop: 10 }}>{name}</div>
        </div>
      ))}
    </div>
  ),
};
