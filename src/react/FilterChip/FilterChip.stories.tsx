import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { FilterChip } from './FilterChip';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof FilterChip> = {
  title: 'UI/FilterChip',
  component: FilterChip,
  parameters: { layout: 'padded' },
  args: { children: 'Есть файл' },
};

export default meta;

type Story = StoryObj<typeof FilterChip>;

/** Выключенный чип-переключатель: рамка `--line`, прозрачный (CH-12.3). */
export const Default: Story = {};

/** Включённый: заливка и рамка `--ink`, текст `--bgS`. */
export const On: Story = { args: { children: 'Упоминает меня', pressed: true } };

/** Чип с меню: справа ▾, `aria-haspopup` (кадры «Беседа», «Автор», «Дата»). */
export const WithMenu: Story = { args: { children: 'Беседа', popup: 'dialog' } };

/** Включённый с меню: «Автор: Т. Алиев ▾». */
export const OnWithMenu: Story = {
  args: { children: 'Автор: Т. Алиев', popup: 'dialog', pressed: true },
};

/** Включённый со ✕: «Разработка ✕» — пространство открытого чата, снимается крестиком. */
export const OnWithDismiss: Story = {
  args: {
    children: 'Разработка',
    pressed: true,
    onDismiss: () => undefined,
    dismissLabel: 'Снять фильтр «Разработка»',
  },
};

export const Disabled: Story = { args: { children: 'AI', disabled: true } };

/** Ряд фильтров панели поиска (CH-12.2.1, 1440): пространство включено, остальные — как в кадре. */
export const FilterRow: Story = {
  render: () => {
    const Row = () => {
      const [mine, setMine] = useState(false);
      const [space, setSpace] = useState(true);
      return (
        <div
          role="toolbar"
          aria-label="Фильтры"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 6, width: 408 }}
        >
          {space ? (
            <FilterChip pressed onDismiss={() => setSpace(false)} dismissLabel="Снять «Разработка»">
              Разработка
            </FilterChip>
          ) : (
            <FilterChip popup="dialog" onClick={() => setSpace(true)}>
              Пространство
            </FilterChip>
          )}
          <FilterChip popup="dialog">Беседа</FilterChip>
          <FilterChip popup="dialog">Автор</FilterChip>
          <FilterChip popup="dialog">Дата</FilterChip>
          <FilterChip>Есть файл</FilterChip>
          <FilterChip pressed={mine} onClick={() => setMine(!mine)}>
            Упоминает меня
          </FilterChip>
          <FilterChip>AI</FilterChip>
        </div>
      );
    };
    return <Row />;
  },
};
