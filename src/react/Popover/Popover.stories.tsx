import { type ReactNode, useRef, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Drawer } from '../Drawer';
import { Select } from '../Select';
import type { SheetPresentation } from './model/types';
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
  presentation,
  children,
}: {
  width?: number;
  label: string;
  atBottom?: boolean;
  presentation?: SheetPresentation;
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
        presentation={presentation}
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

/** Исполнители карточки задачи: инициалы слева, мета справа (прототип :1152, :1154). */
const ASSIGNEES = [
  { value: 'none', label: 'Не назначен' },
  { value: 'ip', label: 'Иван Петров', initials: 'ИП' },
  { value: 'ms', label: 'Мария Смирнова', initials: 'МС', meta: 'текущий' },
  { value: 'ak', label: 'Алексей Козлов', initials: 'АК' },
];

/**
 * Лист снизу на узком экране (ADR-058). `presentation="auto"` сам рисует его уже
 * 768; здесь вид задан явно, чтобы лист был виден на любом окне. Заголовок —
 * подпись поповера (якорь остался под затемнением), модальность та же, что у
 * панели: круг Tab, Esc и нажатие на затемнение закрывают.
 */
export const Sheet: Story = {
  render: () => (
    <Demo label="Доска" presentation="sheet">
      <Rows />
    </Demo>
  ),
};

/**
 * Список выбора в листе — штатная пара кита: поповер-лист и встроенный `Select`.
 * Пункты списка набираются пунктами листа меню (56, кегль 15, линии во всю
 * ширину), строка поиска стоит на месте, прокручивается список под ней.
 * Набор в поиске лист не сжимает: открытый, он держит достигнутую высоту.
 */
const SheetWithListDemo = () => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [value, setValue] = useState<string | string[]>('ms');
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
        presentation="sheet"
        onClose={() => setAnchor(null)}
      >
        <Select
          embedded
          aria-label="Исполнитель"
          placeholder="Найти участника…"
          options={ASSIGNEES}
          value={value}
          onChange={setValue}
          onOpenChange={(open) => {
            if (!open) {
              setAnchor(null);
            }
          }}
        />
      </Popover>
    </div>
  );
};

export const SheetWithList: Story = { render: () => <SheetWithListDemo /> };
