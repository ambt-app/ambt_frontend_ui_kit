import { MoreIcon } from '@ambt-app/icons/react';
import { type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Drawer } from '../Drawer';
import type { TreeItem, TreeProps } from './model/types';
import { Tree } from './Tree';

/** Пространство «Разработка» из WK-03.1. */
const PAGES: TreeItem[] = [
  { id: 'start', label: 'С чего начать' },
  {
    id: 'arch',
    label: 'Архитектура',
    children: [
      {
        id: 'svc',
        label: 'Сервисы',
        children: [
          { id: 'gw', label: 'gateway' },
          { id: 'trk', label: 'svc-tracker' },
          { id: 'usr', label: 'svc-user' },
        ],
      },
      { id: 'bus', label: 'Согласование формата событий шины между сервисами и подписками' },
      { id: 'adr', label: 'Решения', hasChildren: true },
    ],
  },
  { id: 'proc', label: 'Процессы', hasChildren: true },
  { id: 'meet', label: 'Протоколы встреч', hasChildren: true },
];

const LABELS = {
  expand: (t: string) => `Развернуть «${t}»`,
  collapse: (t: string) => `Свернуть «${t}»`,
  add: (t: string) => `Новая страница внутри «${t}»`,
  loading: 'Загрузка страниц',
  errorTitle: 'Не удалось загрузить страницы',
  errorText: 'Проверьте соединение и повторите запрос.',
  retry: 'Повторить',
};

const ADD_ROOT = {
  label: '+ Страница',
  ariaLabel: 'Новая страница в корне пространства',
  onAdd: () => undefined,
};

/** Дерево с раскрытием и выбором, как у продукта: состояние держит потребитель. */
const Demo = (props: Partial<TreeProps>) => {
  const [expanded, setExpanded] = useState<string[]>(['arch', 'svc']);
  const [selected, setSelected] = useState('trk');
  return (
    <Tree
      label="Страницы пространства «Разработка»"
      items={PAGES}
      expandedIds={expanded}
      onToggle={(id, open) =>
        setExpanded((list) => (open ? [...list, id] : list.filter((x) => x !== id)))
      }
      selectedId={selected}
      onOpen={setSelected}
      onAdd={() => undefined}
      addRoot={ADD_ROOT}
      labels={LABELS}
      {...props}
    />
  );
};

/** Шапка панели — оболочка продукта (`WikiTree` :16–29): имя пространства и «⋯». */
const Shell = ({
  width,
  children,
  close,
  inDrawer = false,
}: {
  width: number | string;
  children: ReactNode;
  close?: ReactNode;
  inDrawer?: boolean;
}) => (
  <div
    style={{
      width,
      height: inDrawer ? '100%' : 520,
      display: 'flex',
      flexDirection: 'column',
      borderRight: inDrawer ? 0 : 'var(--bw) solid var(--line)',
      boxSizing: 'border-box',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px 12px' }}>
      <span
        style={{
          flex: 1,
          minWidth: 0,
          fontFamily: 'var(--fd)',
          fontWeight: 'var(--fwd)',
          textTransform: 'var(--tt)' as 'none',
          fontSize: 16,
          lineHeight: 1.3,
        }}
      >
        Разработка
      </span>
      <Button
        variant="secondary"
        tone="default"
        size="small"
        aria-label="Действия с пространством «Разработка»"
      >
        <MoreIcon width={16} height={16} />
      </Button>
      {close}
    </div>
    {children}
  </div>
);

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Demo> = {
  title: 'UI/Tree',
  component: Demo,
  parameters: { layout: 'padded' },
};

export default meta;

type Story = StoryObj<typeof Demo>;

/**
 * K-19, WK-03.1 / WK-04: панель 264 на 1440 — открыта svc-tracker, путь
 * раскрыт; «+» под курсором и в фокусе ряда; ↑ ↓ → ← Home End Enter.
 */
export const Panel: Story = {
  render: (args) => (
    <Shell width={264}>
      <Demo {...args} />
    </Shell>
  ),
};

/** WK-04.6: читатель — без «+» и без «+ Страница». */
export const Reader: Story = {
  render: () => (
    <Shell width={264}>
      <Demo onAdd={undefined} addRoot={undefined} />
    </Shell>
  ),
};

/** WK-04.9: лист 375 — ряды 44, кегль 15, «+» 36 на каждом ряду. */
export const Sheet: Story = {
  render: () => (
    <Shell width={375}>
      <Demo size="lg" addVisibility="always" />
    </Shell>
  ),
};

/** WK-23.1: окно переноса — переносимая страница погашена, с пометкой. */
export const Dimmed: Story = {
  render: () => (
    <Shell width={264}>
      <Demo
        onAdd={undefined}
        addRoot={undefined}
        items={[
          { id: 'arch', label: 'Архитектура', hasChildren: true },
          { id: 'svc', label: 'Сервисы', disabled: true, note: 'Перемещаемая страница' },
          { id: 'proc', label: 'Процессы' },
        ]}
      />
    </Shell>
  ),
};

/** WK-03.8: загрузка — заглушки ступеньками, без «+ Страница». */
export const Loading: Story = {
  render: () => (
    <Shell width={264}>
      <Demo status="loading" />
    </Shell>
  ),
};

/** WK-03.9: сбой — «Не удалось загрузить страницы», «+ Страница» остаётся. */
export const LoadError: Story = {
  render: () => (
    <Shell width={264}>
      <Demo status="error" onRetry={() => undefined} />
    </Shell>
  ),
};

/**
 * K-31, WK-03.4: на 768 «Страницы» — шторка слева от края рейла, 320, «+» на
 * каждом ряду; закрывают «Закрыть ✕», Esc и нажатие на затемнение.
 */
export const LeftDrawer: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="secondary" tone="default" onClick={() => setOpen(true)}>
          Страницы
        </Button>
        <Drawer
          open={open}
          side="left"
          flush
          title="Страницы пространства «Разработка»"
          closeLabel="Закрыть"
          onClose={() => setOpen(false)}
        >
          <Shell
            width="100%"
            inDrawer
            close={
              <Button variant="link" tone="default" size="small" onClick={() => setOpen(false)}>
                Закрыть ✕
              </Button>
            }
          >
            <Demo addVisibility="always" />
          </Shell>
        </Drawer>
      </>
    );
  },
};
