import * as icons from '@ambt-app/icons/react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';

/**
 * Прогон иконок по осям (решение 11 плана волны): монохромные наследуют
 * currentColor и бесплатно совместимы со словарём, а вот брендовые Mark/Glow
 * держат var(--accent) и фиксированные цвета — их читаемость на каждом из 24
 * сочетаний проверяется здесь, особенно жёлтый акцент Бетона на светлых фонах
 * и github/google на светлых схемах.
 */
const meta = {
  title: 'Showcase/Icons',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const entries = Object.entries(icons).filter(([name]) => name.endsWith('Icon'));

export const AllIcons: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
        gap: 12,
        color: 'var(--ink)',
        fontFamily: 'var(--fm)',
      }}
    >
      {entries.map(([name, Icon]) => (
        <figure
          key={name}
          style={{
            margin: 0,
            display: 'grid',
            gap: 6,
            justifyItems: 'center',
            background: 'var(--surface)',
            border: 'var(--bw) solid var(--line)',
            borderRadius: 'var(--rc)',
            padding: 12,
          }}
        >
          <Icon />
          <figcaption style={{ fontSize: 9, color: 'var(--sub)' }}>{name}</figcaption>
        </figure>
      ))}
    </div>
  ),
};
