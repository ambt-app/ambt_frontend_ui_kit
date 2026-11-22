import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { PRIORITY_LEVELS, type PriorityLevel } from '../../core';
import { PriorityIcon } from './PriorityIcon';

const names: Record<PriorityLevel, string> = {
  highest: 'Наивысший',
  high: 'Высокий',
  medium: 'Средний',
  low: 'Низкий',
  lowest: 'Наименьший',
};

const tokens: Record<PriorityLevel, string> = {
  highest: '--err',
  high: '--err',
  medium: '--warn',
  low: '--sub',
  lowest: '--sub',
};

const mono = { fontFamily: 'var(--fm)', fontSize: 11, color: 'var(--sub)' } as const;

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof PriorityIcon> = {
  title: 'UI/PriorityIcon',
  component: PriorityIcon,
  parameters: { layout: 'padded' },
  args: { level: 'high', size: 16, label: 'Приоритет: Высокий' },
  argTypes: {
    level: { control: 'select', options: [...PRIORITY_LEVELS, null] },
    size: { control: 'inline-radio', options: [12, 15, 16] },
  },
};

export default meta;

type Story = StoryObj<typeof PriorityIcon>;

/** K-54 · TW-10.25: одиночный значок 16 на карточке доски — `role="img"`. */
export const Default: Story = {};

/**
 * K-54: пять уровней в размерах 12 и 16 с токеном цвета; «без приоритета» —
 * значка нет. Сочетания стилей и тёмная тема — переключателем оформления.
 */
export const Levels: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '120px 16px 16px auto',
        gap: 12,
        alignItems: 'center',
        color: 'var(--ink)',
      }}
    >
      {PRIORITY_LEVELS.map((level) => (
        <div key={level} style={{ display: 'contents' }}>
          <span style={{ ...mono, textTransform: 'uppercase' }}>{level}</span>
          <PriorityIcon level={level} size={12} label={`Приоритет: ${names[level]}`} />
          <PriorityIcon level={level} label={`Приоритет: ${names[level]}`} />
          <span style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
            <span style={{ fontWeight: 500 }}>{names[level]}</span>
            <span style={mono}>{tokens[level]}</span>
          </span>
        </div>
      ))}
      <span style={{ ...mono, textTransform: 'uppercase' }}>none</span>
      <PriorityIcon level={null} />
      <span />
      <span style={{ color: 'var(--sub)' }}>Без приоритета — значка нет</span>
    </div>
  ),
};

/** K-54 · TW-14.73: значок 15 рядом с подписью (шторка, списки) — `aria-hidden`. */
export const WithCaption: Story = {
  render: () => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
      <PriorityIcon level="high" size={15} decorative />
      Высокий
    </span>
  ),
};
