import { type ReactNode, useRef, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Drawer } from '../Drawer';
import { Popover } from './Popover';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Popover> = {
  title: 'UI/Popover',
  component: Popover,
  parameters: {
    // Поповер сам себе раскладка: слой `fixed` во весь экран, панель — от якоря.
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof Popover>;

const BOARDS = ['Разработка', 'Дизайн', 'Маркетинг', 'Поддержка'];

/** Строки выбора — заглушка содержимого: сам список в поповер кладёт потребитель. */
const Rows = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
    {BOARDS.map((board) => (
      <div key={board} style={{ padding: '8px 10px', fontSize: 13 }}>
        {board}
      </div>
    ))}
  </div>
);

/**
 * Якорь — кнопка, поповер встаёт у неё по щелчку. Узел берётся из события,
 * как в прототипе (:2626), закрывает потребитель по просьбе поповера.
 */
const Demo = ({
  width = 280,
  label,
  atBottom = false,
  children,
}: {
  width?: number;
  label: string;
  atBottom?: boolean;
  children: ReactNode;
}) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <div
      style={{
        minHeight: '100vh',
        boxSizing: 'border-box',
        padding: 24,
        display: 'flex',
        alignItems: atBottom ? 'flex-end' : 'flex-start',
      }}
    >
      <Button variant="secondary" onClick={(event) => setAnchor(event.currentTarget)}>
        {label}
      </Button>
      <Popover
        open={anchor !== null}
        anchor={anchor}
        width={width}
        label={label}
        onClose={() => setAnchor(null)}
      >
        {children}
      </Popover>
    </div>
  );
};

/** Поповер выбора: панель 280 под якорем, щелчок мимо и Esc закрывают. */
export const Choice: Story = {
  render: () => (
    <Demo label="Доска">
      <Rows />
    </Demo>
  ),
};

/**
 * Фокус при открытии — в строку поиска (`initialFocus`), как у списка в
 * карточке задачи (прототип :2066). Без него фокус уходит на саму панель.
 */
const WithSearchDemo = () => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  return (
    <div style={{ padding: 24 }}>
      <Button variant="secondary" onClick={(event) => setAnchor(event.currentTarget)}>
        Исполнитель
      </Button>
      <Popover
        open={anchor !== null}
        anchor={anchor}
        width={280}
        label="Исполнитель"
        initialFocus={searchRef}
        onClose={() => setAnchor(null)}
      >
        <input ref={searchRef} placeholder="Найти участника" style={{ width: '100%' }} />
        <Rows />
      </Popover>
    </div>
  );
};

export const WithSearch: Story = { render: () => <WithSearchDemo /> };

/** Якорь у нижнего края: снизу не помещается — панель раскрывается вверх. */
export const FlipsUp: Story = {
  render: () => (
    <Demo label="Срок" width={300} atBottom>
      <div style={{ height: 300, display: 'grid', placeItems: 'center', fontSize: 13 }}>
        Календарь
      </div>
    </Demo>
  ),
};

/**
 * Внутри шторки, как в карточке задачи: первый Esc закрывает поповер, второй —
 * шторку; щелчок по затемнению при открытом поповере только закрывает поповер.
 */
const InDrawerDemo = () => {
  const [open, setOpen] = useState(true);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Открыть шторку</Button>
      <Drawer
        open={open}
        title="Починить импорт CSV с BOM"
        closeLabel="Закрыть"
        onClose={() => setOpen(false)}
      >
        <Button variant="secondary" onClick={(event) => setAnchor(event.currentTarget)}>
          Доска
        </Button>
        <Popover
          open={anchor !== null}
          anchor={anchor}
          width={280}
          label="Доска"
          onClose={() => setAnchor(null)}
        >
          <Rows />
        </Popover>
      </Drawer>
    </div>
  );
};

export const InDrawer: Story = { render: () => <InDrawerDemo /> };
