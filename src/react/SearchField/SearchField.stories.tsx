import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { FilterChip } from '../FilterChip';
import { SearchField } from './SearchField';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof SearchField> = {
  title: 'UI/SearchField',
  component: SearchField,
  parameters: { layout: 'padded' },
  args: { 'aria-label': 'Поиск по чату', placeholder: 'Поиск по чату' },
  decorators: [
    (Story) => (
      <div style={{ width: 408 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof SearchField>;

const Controlled = (args: React.ComponentProps<typeof SearchField>) => {
  const [value, setValue] = useState(String(args.value ?? ''));
  return (
    <SearchField
      {...args}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onClear={() => setValue('')}
    />
  );
};

/** Пустая: лупа и подсказка, кнопки очистки нет. */
export const Default: Story = { render: (args) => <Controlled {...args} /> };

/** С текстом: справа ✕ — очищает и возвращает фокус в поле. */
export const WithValue: Story = {
  args: { value: 'релиз', clearLabel: 'Очистить' },
  render: (args) => <Controlled {...args} />,
};

/** Поле строки быстрого поиска (CH-13): 32, лупа 15, текст 13.5. */
export const Small: Story = {
  args: { size: 'sm', 'aria-label': 'Поиск в беседе', placeholder: 'Поиск в беседе' },
  render: (args) => <Controlled {...args} />,
};

export const Disabled: Story = { args: { disabled: true } };

/** Шапка панели поиска (CH-12.2.1): поле, подпись «Закрыть ✕» и ряд фильтров. */
export const PanelHeader: Story = {
  args: { value: 'релиз', clearLabel: 'Очистить' },
  decorators: [
    (Story) => (
      <div
        style={{
          width: 440,
          border: 'var(--bw) solid var(--line)',
          background: 'var(--surface)',
          color: 'var(--ink)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 16px',
            borderBottom: 'var(--bw) solid var(--line)',
          }}
        >
          <div style={{ flex: 1 }}>
            <Story />
          </div>
          <button
            type="button"
            style={{
              border: 0,
              background: 'transparent',
              color: 'var(--sub)',
              font: '11px var(--fm)',
              letterSpacing: '.06em',
              textTransform: 'uppercase',
            }}
          >
            Закрыть ✕
          </button>
        </div>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            padding: '10px 16px',
            borderBottom: 'var(--bw) solid var(--line)',
          }}
        >
          <FilterChip pressed onDismiss={() => undefined}>
            Разработка
          </FilterChip>
          <FilterChip popup="dialog">Беседа</FilterChip>
          <FilterChip popup="dialog">Автор</FilterChip>
          <FilterChip popup="dialog">Дата</FilterChip>
          <FilterChip>Есть файл</FilterChip>
          <FilterChip>Упоминает меня</FilterChip>
          <FilterChip>AI</FilterChip>
        </div>
      </div>
    ),
  ],
  render: (args) => <Controlled {...args} />,
};
