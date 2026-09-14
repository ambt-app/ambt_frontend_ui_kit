import { type MouseEvent, type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Separator } from '../Separator';
import { Menu } from './Menu';
import { MenuItem } from './MenuItem';
import type { MenuAnchor, MenuPresentation } from './model/types';
import { useContextMenuPoint } from './useContextMenuPoint';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Menu> = {
  title: 'UI/Menu',
  component: Menu,
  parameters: {
    // Меню само себе раскладка: панель `fixed` от якоря или от курсора.
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof Menu>;

const COLUMNS = ['Бэклог', 'В работе', 'Ревью', 'Готово'];
const BOARDS = [
  { key: 'DEV', name: 'Разработка' },
  { key: 'OPS', name: 'Операции' },
  { key: 'DES', name: 'Дизайн' },
];

type Sub = 'col' | 'board' | null;

/**
 * Меню задачи прототипа (:2339–2375): подменю колонок и досок подменяют список
 * (:2352–2362), «‹» возвращает (:2399), у списка досок пояснение (:2362).
 */
const TaskMenu = ({
  anchor,
  initialSub = null,
  canArchive = true,
  presentation,
  onClose,
}: {
  anchor: MenuAnchor | null;
  initialSub?: Sub;
  canArchive?: boolean;
  presentation?: MenuPresentation;
  onClose: () => void;
}) => {
  const [sub, setSub] = useState<Sub>(initialSub);
  const close = () => {
    setSub(initialSub);
    onClose();
  };
  const titles: Record<Exclude<Sub, null>, string> = {
    col: 'Перенести в колонку',
    board: 'Перенести на доску',
  };

  return (
    <Menu
      open={anchor !== null}
      anchor={anchor}
      label="Действия с задачей"
      title={sub ? titles[sub] : 'DEV-14 · Починить импорт CSV'}
      onBack={sub ? () => setSub(null) : undefined}
      backLabel="Назад"
      closeLabel="Закрыть"
      note={sub === 'board' ? 'Ключ не меняется: DEV-14 останется DEV-14' : undefined}
      presentation={presentation}
      onClose={close}
    >
      {sub === 'col'
        ? COLUMNS.map((column) =>
            column === 'В работе' ? (
              <MenuItem key={column} disabled>
                {column} · текущая
              </MenuItem>
            ) : (
              <MenuItem key={column}>{column}</MenuItem>
            ),
          )
        : null}
      {sub === 'board'
        ? BOARDS.map((board) =>
            board.key === 'DEV' ? (
              <MenuItem key={board.key} disabled>
                {board.key} · текущая
              </MenuItem>
            ) : (
              <MenuItem key={board.key}>
                {board.key} · {board.name}
              </MenuItem>
            ),
          )
        : null}
      {sub === null ? (
        <>
          <MenuItem>Открыть задачу</MenuItem>
          <MenuItem>Взять себе</MenuItem>
          <MenuItem submenu onClick={() => setSub('col')}>
            Перенести в колонку
          </MenuItem>
          <MenuItem submenu onClick={() => setSub('board')}>
            Перенести на доску
          </MenuItem>
          <MenuItem>Копировать ссылку</MenuItem>
          <Separator />
          {canArchive ? (
            <MenuItem tone="danger">В архив</MenuItem>
          ) : (
            <MenuItem disabled>В архив — доступно владельцу и администратору</MenuItem>
          )}
        </>
      ) : null}
    </Menu>
  );
};

/** Карточка задачи: «⋯» в углу, правый клик по телу — то же меню в точке. */
const Card = ({
  onDots,
  onContextMenu,
}: {
  onDots?: (event: MouseEvent<HTMLButtonElement>) => void;
  onContextMenu?: (event: MouseEvent<HTMLDivElement>) => void;
}) => (
  // biome-ignore lint/a11y/noStaticElementInteractions: карточка витрины, правый клик — дубль «⋯» (прототип :2211)
  <div
    onContextMenu={onContextMenu}
    style={{
      width: 296,
      boxSizing: 'border-box',
      padding: '12px 13px',
      border: 'var(--bw) solid var(--line)',
      borderRadius: 'var(--rc)',
      background: 'var(--surface)',
      color: 'var(--ink)',
      userSelect: 'none',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontFamily: 'var(--fm)', color: 'var(--accT)' }}>DEV-14</span>
      {onDots ? (
        <Button variant="ghost" size="small" aria-haspopup="menu" onClick={onDots}>
          ⋯
        </Button>
      ) : null}
    </div>
    <div style={{ marginTop: 7, fontSize: 13 }}>Починить импорт CSV</div>
  </div>
);

const Stage = ({ children }: { children: ReactNode }) => (
  <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: 24 }}>{children}</div>
);

/** Меню у кнопки «⋯»: правый край по кнопке, фокус на первом пункте, ↑↓ и Esc. */
export const AtButton: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <Card
          onDots={(event) => {
            const target = event.currentTarget;
            setAnchor((current) => (current ? null : target));
          }}
        />
        <TaskMenu anchor={anchor} onClose={() => setAnchor(null)} />
      </Stage>
    );
  },
};

/**
 * Правый клик по карточке — меню в точке курсора. Клавиатуры у него нет, касание
 * его не открывает. Правый клик по другой карточке переносит меню.
 */
export const AtPoint: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
    const contextPoint = useContextMenuPoint();
    const open = (event: MouseEvent<HTMLDivElement>) => {
      const point = contextPoint(event);
      if (point) {
        setAnchor(point);
      }
    };
    return (
      <Stage>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Card onContextMenu={open} />
          <Card onContextMenu={open} />
        </div>
        <TaskMenu anchor={anchor} onClose={() => setAnchor(null)} />
      </Stage>
    );
  },
};

/** Подменю на месте: «‹» в шапке возвращает к списку, высота перемеряется. */
export const Submenu: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <Button variant="secondary" onClick={(event) => setAnchor(event.currentTarget)}>
          Перенести в колонку
        </Button>
        <TaskMenu anchor={anchor} initialSub="col" onClose={() => setAnchor(null)} />
      </Stage>
    );
  },
};

/** Пояснение под списком досок (прототип :2362): разделитель и блок 11px. */
export const WithNote: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <Button variant="secondary" onClick={(event) => setAnchor(event.currentTarget)}>
          Перенести на доску
        </Button>
        <TaskMenu anchor={anchor} initialSub="board" onClose={() => setAnchor(null)} />
      </Stage>
    );
  },
};

/**
 * Недоступный пункт (прототип :2374): на месте, серый, не выбирается. У меню от
 * «⋯» стрелки встают и на него — скринридер читает «недоступно» (WAI-ARIA APG).
 */
export const DisabledItem: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <Card onDots={(event) => setAnchor(event.currentTarget)} />
        <TaskMenu anchor={anchor} canArchive={false} onClose={() => setAnchor(null)} />
      </Stage>
    );
  },
};

/**
 * Лист снизу на узком экране (прототип :1392–1409). `presentation="auto"` сам
 * рисует его уже 768; здесь вид задан явно, чтобы лист был виден на любом окне.
 */
export const Sheet: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <Card onDots={(event) => setAnchor(event.currentTarget)} />
        <TaskMenu anchor={anchor} presentation="sheet" onClose={() => setAnchor(null)} />
      </Stage>
    );
  },
};
