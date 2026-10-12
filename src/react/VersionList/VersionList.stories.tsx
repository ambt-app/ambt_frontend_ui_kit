import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { VersionListItem } from './model/types';
import { VersionList } from './VersionList';

/** История из WK-19.1 после восстановления версии 9 (WK-20.4). */
const HISTORY: VersionListItem[] = [
  {
    id: '13',
    title: 'Версия 13 · восстановлена версия 9',
    author: 'Т. Алиев',
    time: 'только что',
    current: true,
  },
  { id: '12', title: 'Версия 12', author: 'К. Кузнецова', time: 'сегодня, 14:07' },
  { id: '11', title: 'Версия 11', author: 'Т. Алиев', time: 'вчера, 18:12' },
  { id: '10', title: 'Версия 10', author: 'Д. Соколова', time: '7 окт' },
  { id: '9', title: 'Версия 9', author: 'К. Кузнецова', time: '26 авг' },
  { id: '8', title: 'Версия 8', author: 'Т. Алиев', time: '24 авг' },
  { id: '7', title: 'Версия 7 · восстановлена версия 5', author: 'Д. Соколова', time: '20 авг' },
  { id: '2', title: 'Версия 2', author: 'Бывший участник', time: '14 авг 2025' },
  { id: '1', title: 'Версия 1', author: 'Бывший участник', time: '13 авг 2025' },
];

/** Панель истории 320 справа от страницы (1440) или экран во всю ширину (375). */
const Demo = ({
  width,
  ...props
}: Partial<Parameters<typeof VersionList>[0]> & { width: number }) => {
  const [selected, setSelected] = useState('9');
  return (
    <div
      style={{
        width,
        padding: '0 8px 12px',
        borderLeft: 'var(--bw) solid var(--line)',
        boxSizing: 'border-box',
      }}
    >
      <VersionList
        items={HISTORY}
        label="История версий"
        currentLabel="текущая"
        loadingLabel="Загрузка истории"
        errorTitle="Не удалось загрузить историю"
        errorText="Проверьте соединение и повторите запрос."
        retryLabel="Повторить"
        onRetry={() => undefined}
        selectedId={selected}
        onSelect={setSelected}
        {...props}
      />
    </div>
  );
};

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Demo> = {
  title: 'UI/VersionList',
  component: Demo,
  parameters: { layout: 'padded' },
  args: { width: 320 },
};

export default meta;

type Story = StoryObj<typeof Demo>;

/** K-27, WK-19.1: панель 320, открыта версия 9; ↑ ↓ Home End — фокус, Enter — открыть. */
export const Panel: Story = {};

/** WK-19.4: экран на 375 — строки 10/12 под палец (поля задаёт ширина окна < 768). */
export const Narrow: Story = { args: { width: 359 } };

/** WK-19.6: загрузка — шесть заглушек и скрытая подпись. */
export const Loading: Story = { args: { status: 'loading' } };

/** WK-19.7: сбой — «Не удалось загрузить историю» и «Повторить». */
export const LoadError: Story = { args: { status: 'error' } };
