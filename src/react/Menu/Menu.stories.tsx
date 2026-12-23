import { CheckIcon, MoreIcon } from '@ambt-app/icons/react';
import { type MouseEvent, type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { ButtonGroup } from '../ButtonGroup';
import { PriorityIcon, type PriorityLevel } from '../PriorityIcon';
import { SelectButton } from '../SelectButton';
import { Separator } from '../Separator';
import { Menu } from './Menu';
import { MenuGroup } from './MenuGroup';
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
const BOARDS: { key: string; name: string; empty?: boolean }[] = [
  { key: 'DEV', name: 'Разработка' },
  { key: 'OPS', name: 'Операции' },
  { key: 'DES', name: 'Дизайн' },
];
/** Доска без колонок: задачу на неё не перенести — принять её некуда. */
const EMPTY_BOARD = { key: 'MKT', name: 'Маркетинг', empty: true };
const EMPTY_BOARD_HINT = 'В доске нет колонок — задачу принять некуда';

type Sub = 'col' | 'board' | null;

/**
 * Меню задачи прототипа (:2339–2375): подменю колонок и досок подменяют список
 * (:2352–2362), «‹» возвращает (:2399), у списка досок пояснение (:2362).
 */
const TaskMenu = ({
  anchor,
  initialSub = null,
  canArchive = true,
  withEmptyBoard = false,
  presentation,
  onClose,
}: {
  anchor: MenuAnchor | null;
  initialSub?: Sub;
  canArchive?: boolean;
  /** В подменю досок — доска без колонок, погашенная с подсказкой. */
  withEmptyBoard?: boolean;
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
        ? (withEmptyBoard ? [...BOARDS, EMPTY_BOARD] : BOARDS).map((board) =>
            board.key === 'DEV' ? (
              <MenuItem key={board.key} disabled>
                {board.key} · текущая
              </MenuItem>
            ) : (
              <MenuItem
                key={board.key}
                disabled={board.empty}
                hint={board.empty ? EMPTY_BOARD_HINT : undefined}
              >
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
 * Подсказка второй строкой у пункта — ось кита, у прототипа её нет (решение
 * владельца 15.09). Доска без колонок в подменю «Перенести на доску» погашена, и
 * причина стоит под подписью, а не во всплывающем `title`, которого на телефоне
 * не видно. У меню от «⋯» стрелки встают на погашенный пункт, и скринридер
 * читает подсказку описанием. Подсказка не тускнеет вместе с подписью: мелкий
 * текст держит 4.5:1 (ADR-034).
 */
export const ItemHint: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <Button variant="secondary" onClick={(event) => setAnchor(event.currentTarget)}>
          Перенести на доску
        </Button>
        <TaskMenu
          anchor={anchor}
          initialSub="board"
          withEmptyBoard
          onClose={() => setAnchor(null)}
        />
      </Stage>
    );
  },
};

/** Подсказка пункта в листе снизу: кегль соразмерен пункту 15px, пункт растёт от 56. */
export const ItemHintSheet: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <Button variant="secondary" onClick={(event) => setAnchor(event.currentTarget)}>
          Перенести на доску
        </Button>
        <TaskMenu
          anchor={anchor}
          initialSub="board"
          withEmptyBoard
          presentation="sheet"
          onClose={() => setAnchor(null)}
        />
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

const ASSIGNEES = ['Все', 'Мои', 'К. Кузнецова', 'М. Орлова', 'И. Гусев', 'Не назначен'];

/**
 * Шапка доски прототипа (:436–458): фильтр исполнителя (:438–444) и «Ещё ▾»
 * (:448–455) — оба меню обликом `toolbar`.
 *
 * Выбранный исполнитель отмечен `CheckIcon` в слоте `icon`; у остальных слот
 * пустой, иначе подпись выбранного стояла бы правее прочих. Отступление от :442
 * (ADR-032, решение 3): у прототипа колонка отметки 14px с «●» моноширинным 11px
 * цветом --accT, у слота `icon` — 16px и иконка тоном пункта, подпись сдвинута на
 * 24 против 22. Своей отметки выбора у пункта меню нет: пункт остаётся
 * `menuitem`, и выбранное скринридер не читает.
 */
const BoardHeader = ({ presentation }: { presentation?: MenuPresentation }) => {
  const [menu, setMenu] = useState<{ kind: 'filter' | 'more'; anchor: HTMLElement } | null>(null);
  const [assignee, setAssignee] = useState('Все');
  const toggle = (kind: 'filter' | 'more') => (event: MouseEvent<HTMLButtonElement>) => {
    const target = event.currentTarget;
    setMenu((current) => (current?.kind === kind ? null : { kind, anchor: target }));
  };
  const close = () => setMenu(null);

  return (
    <Stage>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <Button
          variant="secondary"
          aria-haspopup="menu"
          aria-expanded={menu?.kind === 'filter'}
          onClick={toggle('filter')}
        >
          Исполнитель: {assignee} ▾
        </Button>
        <Button
          variant="secondary"
          aria-haspopup="menu"
          aria-expanded={menu?.kind === 'more'}
          onClick={toggle('more')}
        >
          Ещё ▾
        </Button>
      </div>
      <Menu
        open={menu?.kind === 'filter'}
        anchor={menu?.kind === 'filter' ? menu.anchor : null}
        variant="toolbar"
        label="Фильтр по исполнителю"
        title="Исполнитель"
        closeLabel="Закрыть"
        presentation={presentation}
        onClose={close}
      >
        {ASSIGNEES.map((name) => (
          <MenuItem
            key={name}
            icon={name === assignee ? <CheckIcon aria-hidden /> : <span aria-hidden />}
            onClick={() => setAssignee(name)}
          >
            {name}
          </MenuItem>
        ))}
      </Menu>
      <Menu
        open={menu?.kind === 'more'}
        anchor={menu?.kind === 'more' ? menu.anchor : null}
        variant="toolbar"
        label="Действия с доской"
        title="Доска «Разработка»"
        closeLabel="Закрыть"
        presentation={presentation}
        onClose={close}
      >
        <MenuItem>Переименовать доску</MenuItem>
        <MenuItem>Участники продукта</MenuItem>
        <MenuItem>Колонки доски</MenuItem>
        <MenuItem>Копировать ссылку</MenuItem>
        <MenuItem tone="danger">Архивировать доску</MenuItem>
      </Menu>
    </Stage>
  );
};

/**
 * Облик `toolbar` — меню кнопок в шапке экрана: «Ещё ▾» (прототип :450) и фильтр
 * исполнителя (:440). Панель 210 содержимого (224 снаружи) на --surface без
 * появления, правый край по кнопке, зазор 6, заголовка в панели нет. Поведение роли то же: клавиатура у
 * кнопки, закрытие щелчком мимо, Esc, прокрутка.
 */
export const Toolbar: Story = {
  render: () => <BoardHeader />,
};

/**
 * Облик `toolbar-wide` — «⋯» шапки списка чата (кадр CH-10.5.3): то же оформление, что у `toolbar`, но панель 260 снаружи (`box-sizing:border-box`), чтобы «Отметить всё прочитанным ⇧Esc» поместилось в строку.
 */
export const ToolbarWide: Story = {
  render: () => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="secondary"
            size="small"
            iconOnly
            icon={<MoreIcon />}
            aria-label="Действия со списком"
            aria-haspopup="menu"
            aria-expanded={anchor !== null}
            onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
          />
        </div>
        <Menu
          open={anchor !== null}
          anchor={anchor}
          variant="toolbar-wide"
          label="Действия со списком"
          closeLabel="Закрыть"
          onClose={() => setAnchor(null)}
        >
          <MenuItem keyLabel="⇧Esc" onClick={() => setAnchor(null)}>
            Отметить всё прочитанным
          </MenuItem>
        </Menu>
      </Stage>
    );
  },
};

/**
 * `align="start"` и `alignTo` — «⋯» шапки списка чата по кадру CH-10.5.3 (AMBT-686): панель стоит у
 * левого края шапки списка и растёт вправо, а якорь («внутри» и возврат фокуса) остаётся кнопкой.
 * Без них правый край панели шёл бы по кнопке и уходил влево за список (на рейл хоста).
 */
export const ToolbarWideStart: Story = {
  render: () => {
    const [header, setHeader] = useState<HTMLElement | null>(null);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <Stage>
        <div style={{ paddingLeft: 197 }}>
          <div
            ref={setHeader}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: 388,
              boxSizing: 'border-box',
              padding: '0 12px 0 15px',
              height: 44,
              border: '1px solid var(--line)',
            }}
          >
            <span>Чат</span>
            <Button
              variant="secondary"
              size="small"
              iconOnly
              icon={<MoreIcon />}
              aria-label="Действия со списком"
              aria-haspopup="menu"
              aria-expanded={anchor !== null}
              onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
            />
          </div>
        </div>
        <Menu
          open={anchor !== null}
          anchor={anchor}
          alignTo={header}
          variant="toolbar-wide"
          align="start"
          label="Действия со списком"
          closeLabel="Закрыть"
          onClose={() => setAnchor(null)}
        >
          <MenuItem keyLabel="⇧Esc" onClick={() => setAnchor(null)}>
            Отметить всё прочитанным
          </MenuItem>
        </Menu>
      </Stage>
    );
  },
};

/** Облик `toolbar` на узком экране — лист с заголовком доски (прототип :1381). */
export const ToolbarSheet: Story = {
  render: () => <BoardHeader presentation="sheet" />,
};

/* ── Группы выбора (K-53) и кнопка-поле (K-52): «Сортировка» «Задач» ───────── */

type SortField = 'created' | 'updated' | 'due' | 'key' | 'title' | 'type' | 'board' | 'column';
type SortOrder = 'asc' | 'desc';

/** «Сначала новые» → «сначала новые»; «А → Я» остаётся как есть (TW-21.19). */
const lowerFirstWord = (label: string): string =>
  label.includes('→') ? label : label.charAt(0).toLowerCase() + label.slice(1);

/** Поля сортировки — семь решения 4 ADR-075 и «Срок» с ADR-076 (MenuPanel `task-sort`). */
const SORT_FIELDS: { id: SortField; label: string; orders: [string, string] }[] = [
  { id: 'created', label: 'Создана', orders: ['Сначала старые', 'Сначала новые'] },
  { id: 'updated', label: 'Изменена', orders: ['Сначала старые', 'Сначала новые'] },
  { id: 'due', label: 'Срок', orders: ['Сначала ближайшие', 'Сначала поздние'] },
  { id: 'key', label: 'Ключ', orders: ['А → Я', 'Я → А'] },
  { id: 'title', label: 'Название', orders: ['А → Я', 'Я → А'] },
  { id: 'type', label: 'Тип', orders: ['По рангу', 'Обратно рангу'] },
  { id: 'board', label: 'Доска', orders: ['А → Я', 'Я → А'] },
  { id: 'column', label: 'Колонка', orders: ['По категории', 'Обратно категории'] },
];

/**
 * Селект «Сортировка» раздела «Задач» (TW-21.19, 21.25; лист — TW-21.22): кнопка-
 * поле `SelectButton` с подписью «Сортировка:» и меню с двумя группами выбора —
 * «Поле» и «Порядок», в каждой отмечен один пункт (`menuitemradio`). Значение не
 * по умолчанию («Создана, сначала новые») — рамка `--accT`.
 */
const SortMenu = ({ presentation }: { presentation?: MenuPresentation }) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [field, setField] = useState<SortField>('title');
  const [order, setOrder] = useState<SortOrder>('asc');
  // Поле всегда из списка: `field` выбирается только его пунктами.
  const current = SORT_FIELDS.find((f) => f.id === field) as (typeof SORT_FIELDS)[number];
  const orderLabel = current.orders[order === 'asc' ? 0 : 1];
  const isDefault = field === 'created' && order === 'desc';

  return (
    <Stage>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <SelectButton
          prefix="Сортировка:"
          size={presentation === 'sheet' ? 'default' : 'small'}
          active={!isDefault}
          expanded={anchor !== null}
          onClick={(event) => {
            const target = event.currentTarget;
            setAnchor((open) => (open ? null : target));
          }}
        >
          {current.label}, {lowerFirstWord(orderLabel)}
        </SelectButton>
      </div>
      <Menu
        open={anchor !== null}
        anchor={anchor}
        variant="toolbar"
        label="Сортировка"
        title="Сортировка"
        closeLabel="Закрыть"
        presentation={presentation}
        onClose={() => setAnchor(null)}
      >
        <MenuGroup label="Поле">
          {SORT_FIELDS.map((f) => (
            <MenuItem key={f.id} checked={f.id === field} onClick={() => setField(f.id)}>
              {f.label}
            </MenuItem>
          ))}
        </MenuGroup>
        <MenuGroup label="Порядок">
          {(['asc', 'desc'] as const).map((o, i) => (
            <MenuItem key={o} checked={o === order} onClick={() => setOrder(o)}>
              {current.orders[i]}
            </MenuItem>
          ))}
        </MenuGroup>
      </Menu>
    </Stage>
  );
};

/**
 * Группы выбора с подписью (K-53) в панели (TW-21.25): подпись — моно 10.5 капс
 * .08em, не пункт; пункты — `menuitemradio`, ✓ `--accT` у отмеченного; стрелки
 * ходят по обеим группам.
 */
export const Groups: Story = {
  render: () => <SortMenu />,
};

/** То же в листе снизу (TW-21.22): подпись `--fl` .1em, первый пункт группы без линии. */
export const GroupsSheet: Story = {
  render: () => <SortMenu presentation="sheet" />,
};

const PRIORITY_LEVELS: { id: PriorityLevel; label: string }[] = [
  { id: 'highest', label: 'Наивысший' },
  { id: 'high', label: 'Высокий' },
  { id: 'medium', label: 'Средний' },
  { id: 'low', label: 'Низкий' },
  { id: 'lowest', label: 'Наименьший' },
];

/**
 * Фильтр «Приоритет» доски и «Задач» (K-53; ADR-077 р. 6; TW-04.11…04.16): все
 * пункты — флажки (MenuPanel `multi`); «Все» отмечен, пока фильтр пуст, и
 * сбрасывает его; «Без приоритета» и пять уровней
 * (`checkRole="checkbox"`, `menuitemcheckbox`), отмечено может быть несколько.
 * Выбор флажка меню не закрывает; стрелки ходят по всем пунктам.
 */
const PriorityFilterMenu = ({ presentation }: { presentation?: MenuPresentation }) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [picked, setPicked] = useState<string[]>(['highest', 'high']);
  const toggle = (id: string) =>
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  const names = [
    ...(picked.includes('none') ? ['Без приоритета'] : []),
    ...PRIORITY_LEVELS.filter((l) => picked.includes(l.id)).map((l) => l.label),
  ];

  return (
    <Stage>
      <SelectButton
        size={presentation === 'sheet' ? 'default' : 'small'}
        active={picked.length > 0}
        expanded={anchor !== null}
        onClick={(event) => {
          const target = event.currentTarget;
          setAnchor((open) => (open ? null : target));
        }}
      >
        {names.length ? names.join(', ') : 'Все приоритеты'}
      </SelectButton>
      <Menu
        open={anchor !== null}
        anchor={anchor}
        variant="toolbar"
        label="Фильтр по приоритету"
        title="Приоритет"
        closeLabel="Закрыть"
        presentation={presentation}
        onClose={() => setAnchor(null)}
      >
        <MenuItem checkRole="checkbox" checked={picked.length === 0} onClick={() => setPicked([])}>
          Все
        </MenuItem>
        <MenuItem
          checkRole="checkbox"
          checked={picked.includes('none')}
          onClick={() => toggle('none')}
        >
          Без приоритета
        </MenuItem>
        <Separator />
        {PRIORITY_LEVELS.map((level) => (
          <MenuItem
            key={level.id}
            checkRole="checkbox"
            checked={picked.includes(level.id)}
            icon={<PriorityIcon level={level.id} decorative />}
            onClick={() => toggle(level.id)}
          >
            {level.label}
          </MenuItem>
        ))}
      </Menu>
    </Stage>
  );
};

/** Флажки мультивыбора (K-53) в панели: `menuitemcheckbox`, ✓ `--accT` у отмеченных. */
export const CheckboxItems: Story = {
  render: () => <PriorityFilterMenu />,
};

/** То же в листе снизу (TW-04.16). */
export const CheckboxItemsSheet: Story = {
  render: () => <PriorityFilterMenu presentation="sheet" />,
};

/**
 * Лист «Фильтры» (NF-27.8): «Быстрые фильтры» — чипы-тумблеры в `sheetHeader`, над
 * списком и вне `role="menu"`. Подпись группы — `MenuGroup`, чипы — `Compact`: вид
 * 36, цель 44.
 */
const QuickFiltersMenu = () => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [picked, setPicked] = useState<string[]>(['Мои']);

  return (
    <Stage>
      <Button
        variant="secondary"
        size="compact"
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          const target = event.currentTarget;
          setAnchor((open) => (open ? null : target));
        }}
      >
        Фильтры
      </Button>
      <Menu
        open={anchor !== null}
        anchor={anchor}
        variant="toolbar"
        label="Фильтры"
        title="Фильтры"
        closeLabel="Закрыть"
        presentation="sheet"
        sheetHeader={
          <MenuGroup label="Быстрые фильтры">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '2px 20px 10px' }}>
              {['Мои', 'Обновлённые недавно'].map((name) => {
                const on = picked.includes(name);
                return (
                  <ButtonGroup key={name} active={on}>
                    <Button
                      variant="ghost"
                      size="compact"
                      active={on}
                      onClick={() =>
                        setPicked(on ? picked.filter((item) => item !== name) : [...picked, name])
                      }
                    >
                      {name}
                    </Button>
                  </ButtonGroup>
                );
              })}
            </div>
          </MenuGroup>
        }
        onClose={() => setAnchor(null)}
      >
        <MenuItem submenu>Исполнитель</MenuItem>
        <MenuItem submenu>Метка</MenuItem>
        <MenuItem submenu>Приоритет</MenuItem>
      </Menu>
    </Stage>
  );
};

/** Чипы-тумблеры над списком листа — `sheetHeader` (AMBT-402, NF-27.8). */
export const SheetHeader: Story = {
  render: () => <QuickFiltersMenu />,
};
