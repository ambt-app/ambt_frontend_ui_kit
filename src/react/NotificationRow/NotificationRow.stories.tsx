import { TrackerServiceIcon } from '@ambt-app/icons/react';
import { type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Tabs } from '../Tabs';
import { TaskChip } from '../TaskChip';
import { WikiPageChip } from '../WikiPageChip';
import type { NotificationRowProps } from './model/types';
import { NotificationRow } from './NotificationRow';

const TRACKER = { icon: <TrackerServiceIcon />, label: 'Трекер' };

// Строки кадра NotifPanel (NF-11.1): тексты — словарь хоста, здесь — образцы.
const MENTION: NotificationRowProps = {
  who: 'Д. Соколова',
  event: 'упоминание в комментарии',
  avatar: { initials: 'ДС' },
  product: TRACKER,
  task: {
    taskKey: 'DEV-14',
    title: 'Перенести стенд авторизации на новый кластер',
    type: 'task',
    typeLabel: 'Задача',
  },
  quote:
    '@К. Кузнецова, посмотри, пожалуйста, конфиг прокси — после переезда редирект уходит на старый домен и сессия теряется.',
  time: '12 мин назад',
  unread: true,
  unreadLabel: 'Не прочитано',
};

const ASSIGNED: NotificationRowProps = {
  who: 'М. Орлов',
  event: 'вы назначены исполнителем',
  avatar: { initials: 'МО' },
  product: TRACKER,
  task: {
    taskKey: 'OPS-12',
    title: 'Алерты дублируются после обновления агента мониторинга',
    type: 'bug',
    typeLabel: 'Баг',
  },
  time: 'сегодня, 14:32',
  unread: true,
  unreadLabel: 'Не прочитано',
};

const GROUP: NotificationRowProps = {
  who: 'Т. Алиев, Д. Соколова и ещё 1',
  event: '3 новых комментария',
  avatar: { initials: 'ТА' },
  product: TRACKER,
  task: {
    taskKey: 'DEV-9',
    title: 'Вход по ссылке из письма без повторного ввода пароля',
    type: 'story',
    typeLabel: 'История',
  },
  quote: 'Т. Алиев: Выкатил на стенд, проверил в трёх браузерах — работает.',
  time: 'сегодня, 11:05',
  unread: true,
  unreadLabel: 'Не прочитано',
};

const SYSTEM: NotificationRowProps = {
  who: 'Система',
  event: 'срок завтра, 6 окт',
  product: TRACKER,
  task: {
    taskKey: 'OPS-7',
    title: 'Обновить сертификаты стенда',
    type: 'task',
    typeLabel: 'Задача',
  },
  time: 'сегодня, 09:00',
};

const MOVED: NotificationRowProps = {
  who: 'Е. Васильева',
  event: 'перенесена в колонку «В работе»',
  avatar: { initials: 'ЕВ' },
  product: TRACKER,
  task: {
    taskKey: 'DEV-21',
    title: 'Проверить ротацию ключей подписи',
    type: 'subtask',
    typeLabel: 'Подзадача',
  },
  time: 'вчера, 18:40',
};

// NF-11.18: отрывки с компактными чипами (K-15) — без ссылок, строка одна кнопка.
const CHIP_ROWS: NotificationRowProps[] = [
  {
    who: 'Т. Алиев',
    event: 'упоминание в описании',
    avatar: { initials: 'ТА' },
    product: TRACKER,
    task: MENTION.task,
    quote: (
      <>
        @К. Кузнецова, сверь <WikiPageChip size="compact" title="Переезд стенда авторизации" />{' '}
        перед переездом — там шаги отката.
      </>
    ),
    time: '5 мин назад',
    unread: true,
    unreadLabel: 'Не прочитано',
  },
  {
    who: 'Д. Соколова',
    event: 'упоминание в комментарии',
    avatar: { initials: 'ДС' },
    product: TRACKER,
    task: ASSIGNED.task,
    quote: (
      <>
        @К. Кузнецова, логи агента —{' '}
        <WikiPageChip
          size="compact"
          number="91"
          unavailable="noAccess"
          pageLabel="Страница"
          noAccessLabel="нет доступа"
        />
        ; сравни с прошлой неделей.
      </>
    ),
    time: '20 мин назад',
    unread: true,
    unreadLabel: 'Не прочитано',
  },
  {
    who: 'Е. Васильева',
    event: 'новый комментарий',
    avatar: { initials: 'ЕВ' },
    product: TRACKER,
    task: GROUP.task,
    quote: (
      <>
        Готово, ждём только{' '}
        <TaskChip size="compact" taskKey="DEV-31" title="Отключить старый кластер" type="task" /> —
        после него проверю вход ещё раз.
      </>
    ),
    time: '40 мин назад',
    unread: true,
    unreadLabel: 'Не прочитано',
  },
];

const Panel = ({ width = 420, children }: { width?: number | string; children: ReactNode }) => (
  <div
    style={{
      width,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--sfDD)',
      border: 'var(--bw) solid var(--line)',
      borderRadius: 'var(--rc)',
      overflow: 'hidden',
    }}
  >
    {children}
  </div>
);

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof NotificationRow> = {
  title: 'UI/NotificationRow',
  component: NotificationRow,
  parameters: { layout: 'centered' },
  args: MENTION,
  decorators: [
    (Story) => (
      <Panel>
        <Story />
      </Panel>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof NotificationRow>;

/** Не прочитано, с цитатой (NF-11.1). Наведение — --s2 (NF-11.6), Tab — кольцо внутрь (NF-11.7). */
export const Unread: Story = {};

/** Прочитано: первая строка 400, точки нет. */
export const Read: Story = { args: { ...MOVED } };

/** Без цитаты: назначение. */
export const WithoutQuote: Story = { args: ASSIGNED };

/** Группа: «Т. Алиев, Д. Соколова и ещё 1 · 3 новых комментария», цитата — последний. */
export const Group: Story = { args: GROUP };

/** «Система · срок завтра» — плашка со значком продукта. */
export const System: Story = { args: SYSTEM };

/** Незнакомый продукт (ADR-065, р. 10): «Новое уведомление», колокольчик, без задачи. */
export const UnknownProduct: Story = {
  args: {
    event: 'Новое уведомление',
    time: '5 мин назад',
    unread: true,
    unreadLabel: 'Не прочитано',
  },
};

/** Бывший участник — заглушка K-46; задача стёрта очисткой — ключ без названия. */
export const FormerAndPurged: Story = {
  args: {
    who: 'Бывший участник',
    event: 'новый комментарий',
    avatar: { former: true },
    product: TRACKER,
    task: { taskKey: 'DEV-6', type: 'task', typeLabel: 'Задача' },
    time: '26 сен',
  },
};

/** NF-11.18: чипы в отрывке — страница, страница без доступа, задача. */
export const Chips: Story = {
  render: () => (
    <>
      {CHIP_ROWS.map((row) => (
        <NotificationRow key={String(row.time)} {...row} />
      ))}
    </>
  ),
};

/**
 * Панель из кита (NF-11.1, NF-11.5): сегменты — `Tabs variant="segmented-plain"`,
 * «Отметить всё прочитанным» — `Button variant="link"`, «Показать ещё» — ссылка
 * в пунктирной рамке (`dashed`). Каркас панели (поповер 420, лист на 375) — у хоста.
 */
const PanelDemo = ({ width }: { width?: number | string }) => {
  const [segment, setSegment] = useState('all');
  const [loading, setLoading] = useState(false);
  const rows = [MENTION, ASSIGNED, GROUP, { ...SYSTEM }];
  return (
    <Panel width={width}>
      <div
        style={{
          padding: '16px 18px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          borderBottom: 'var(--bw) solid var(--line)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Tabs
            variant="segmented-plain"
            label="Показать"
            items={[
              { id: 'unread', label: 'Непрочитанные' },
              { id: 'all', label: 'Все' },
            ]}
            activeId={segment}
            onChange={setSegment}
          />
          <span style={{ flex: 1 }} />
          {segment === 'unread' ? (
            <Button variant="link" tone="accent">
              Отметить всё прочитанным
            </Button>
          ) : null}
        </div>
      </div>
      {(segment === 'unread' ? rows.filter((row) => row.unread) : rows).map((row) => (
        <NotificationRow key={String(row.time)} {...row} />
      ))}
      {segment === 'all' ? (
        <div style={{ display: 'flex', flexDirection: 'column', margin: '12px 18px 16px' }}>
          <Button
            variant="link"
            tone="default"
            dashed
            loading={loading}
            onClick={() => setLoading((value) => !value)}
          >
            Показать ещё
          </Button>
        </div>
      ) : null}
    </Panel>
  );
};

export const PanelComposition: Story = {
  decorators: [(Story) => <Story />],
  render: () => <PanelDemo />,
};

/**
 * NF-31.9 (ADR-091, р. 7): строка о задаче закрытой доски без доступа — замок в
 * пунктирном квадрате, «Задача недоступна» --sub, без автора, ключа и отрывка;
 * время и «не прочитано» остаются.
 */
export const Masked: Story = {
  args: { ...MENTION, masked: true, event: 'Задача недоступна', time: 'сегодня, 13:10' },
};

/** Тёмный режим: строки и чипы на тех же токенах. */
export const Dark: Story = {
  globals: { mode: 'dark' },
  decorators: [(Story) => <Story />],
  render: () => <PanelDemo />,
};

/** 375 (NF-11.3, NF-11.19): поля строки 12 16, чипы до 96 и цели 44 — на окне уже 768. */
export const Narrow: Story = {
  decorators: [(Story) => <Story />],
  render: () => (
    <Panel width={375}>
      {[...CHIP_ROWS, MENTION, SYSTEM].map((row) => (
        <NotificationRow key={String(row.time)} {...row} />
      ))}
    </Panel>
  ),
};
