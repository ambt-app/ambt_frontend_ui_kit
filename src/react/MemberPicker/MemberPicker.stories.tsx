import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { MemberCandidate } from '../../core';
import { MemberPicker } from './MemberPicker';
import { MemberRow } from './MemberRow';
import type { MemberPickerProps } from './model/types';

/**
 * Пикер людей и отделов и строка участника (WK-28, NF-31.2, NF-31.3; ADR-091,
 * решение 12): одни и те же у участников пространства вики и у «Доступа» доски
 * трекера. Набор данных — как на странице 00 макета.
 */

const BOARD_CANDIDATES: MemberCandidate[] = [
  { kind: 'department', id: 'd-ops', name: 'Эксплуатация', note: 'Отдел · 2 чел.', added: true },
  { kind: 'department', id: 'd-prod', name: 'Продукт', note: 'Отдел · 2 чел.', added: true },
  { kind: 'department', id: 'd-dev', name: 'Разработка', note: 'Отдел · 3 чел.' },
  { kind: 'user', id: 'u-ds', name: 'Д. Соколова', note: 'd.sokolova@taiga.team' },
  { kind: 'user', id: 'u-ev', name: 'Е. Васильева', note: 'e.vasilieva@taiga.team', added: true },
  { kind: 'user', id: 'u-pn', name: 'П. Никитин', note: 'p.nikitin@taiga.team' },
  { kind: 'user', id: 'u-ta', name: 'Т. Алиев', note: 't.aliev@taiga.team' },
];

/**
 * Фото для сторис — рисунок в data-URI, без сети; `/broken-photo.png` не
 * грузится и показывает откат на инициалы (AMBT-481).
 */
// Портретный кадр 2:3: плашка обязана показать центр (лицо), а не макушку.
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 96"><rect width="64" height="96" fill="#8fa89a"/><circle cx="32" cy="44" r="14" fill="#e9dccb"/><path d="M6 96c3-20 13-30 26-30s23 10 26 30z" fill="#3d5a4c"/></svg>',
)}`;
const BROKEN_PHOTO = '/broken-photo.png';

const BOARD_ROLES = [
  {
    value: 'viewer',
    label: 'Читает',
    hint: 'Видит доску и задачи, ставит звёзды и следит — без правок и комментариев',
  },
  { value: 'editor', label: 'Правит', hint: 'Создаёт, правит и переносит задачи, комментирует' },
];

const WIKI_ROLES = [
  { value: 'reader', label: 'Читает', hint: 'Только чтение и история' },
  {
    value: 'editor',
    label: 'Правит',
    hint: 'Всё со страницами: создание, правка, перенос, корзина',
  },
  { value: 'manager', label: 'Управляет', hint: 'Плюс настройки и участники пространства' },
];

const BOARD_LABELS: MemberPickerProps['labels'] = {
  add: '+ Добавить',
  field: 'Добавить человека или отдел',
  placeholder: 'Человек или отдел',
  results: 'Найденные люди и отделы',
  departments: 'Отделы',
  people: 'Люди',
  added: 'уже в списке',
  empty: 'Никого не нашли',
  loading: 'Загрузка…',
  failed: 'Не удалось найти людей и отделы',
  retry: 'Повторить',
  role: 'Роль для добавленных',
  roleSheetTitle: 'Роль для добавленных',
};

/** Выдача фильтруется по набранному, как ответ справочника. */
const Live = (props: Omit<MemberPickerProps, 'onPick'> & { width: number }) => {
  const { width, candidates, ...rest } = props;
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState('');
  const needle = query.trim().toLowerCase();
  return (
    <div style={{ width, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <MemberPicker
        {...rest}
        candidates={candidates.filter((c) => c.name.toLowerCase().includes(needle))}
        onQueryChange={setQuery}
        onPick={(candidate, role) => setPicked(`${candidate.name}${role ? ` · ${role}` : ''}`)}
      />
      <span style={{ fontFamily: 'var(--fm)', fontSize: 11, color: 'var(--sub)' }}>
        выбрано: {picked || '—'}
      </span>
    </div>
  );
};

const meta: Meta<typeof Live> = {
  title: 'UI/MemberPicker',
  component: Live,
  parameters: { layout: 'padded' },
  args: {
    width: 560,
    candidates: BOARD_CANDIDATES,
    labels: BOARD_LABELS,
    presentation: 'panel',
  },
};

export default meta;
type Story = StoryObj<typeof Live>;

/** WK-28.5: вики — «+ Участник», выдача одним списком, роль даёт потребитель. */
export const Wiki: Story = {
  args: {
    candidates: BOARD_CANDIDATES.map((c) => ({ ...c, added: false })),
    labels: { ...BOARD_LABELS, add: '+ Участник', field: 'Добавить участника' },
    hint: 'Новый участник получает роль «Читает»',
  },
};

/** NF-31.3: доска — группы «Отделы» и «Люди», уже добавленные отмечены, роль перед добавлением. */
export const Board: Story = { args: { open: true, grouped: true, roles: BOARD_ROLES } };

/** NF-31.3 · 375: поле и роль 44, строки 52 (в листе снизу у потребителя). */
export const BoardNarrow: Story = {
  args: { open: true, grouped: true, roles: BOARD_ROLES, width: 343, presentation: 'sheet' },
};

/** AMBT-481: фото людей в выдаче (24); битая ссылка — инициалы; у отделов значок. */
export const BoardPhotos: Story = {
  args: {
    open: true,
    grouped: true,
    roles: BOARD_ROLES,
    candidates: BOARD_CANDIDATES.map((c) =>
      c.id === 'u-ds'
        ? { ...c, avatarSrc: PHOTO }
        : c.id === 'u-pn'
          ? { ...c, avatarSrc: BROKEN_PHOTO }
          : c,
    ),
  },
};

/** NF-33.4 (ADR-093, р. 7): гости с меткой «Гость» после имени — словом и на 375. */
const GUEST_CANDIDATES: MemberCandidate[] = [
  ...BOARD_CANDIDATES.slice(0, 3),
  {
    kind: 'user',
    id: 'g-am',
    name: 'А. Морозов',
    note: 'a.morozov@severstroy.ru',
    added: true,
    badge: 'Гость',
  },
  ...BOARD_CANDIDATES.slice(3, 5),
  { kind: 'user', id: 'g-iz', name: 'И. Зайцев', note: 'i.zaitsev@severstroy.ru', badge: 'Гость' },
  ...BOARD_CANDIDATES.slice(5),
];

export const BoardGuests: Story = {
  args: { open: true, grouped: true, roles: BOARD_ROLES, candidates: GUEST_CANDIDATES },
};

export const BoardGuestsNarrow: Story = {
  args: {
    open: true,
    grouped: true,
    roles: BOARD_ROLES,
    candidates: GUEST_CANDIDATES,
    width: 343,
    presentation: 'sheet',
  },
};

/** Справочник отвечает — «Загрузка…». */
export const Loading: Story = {
  args: { open: true, grouped: true, loading: true, candidates: [] },
};

/** Никого не нашли. */
export const Empty: Story = { args: { open: true, grouped: true, candidates: [] } };

/** Справочник не ответил: причина и «Повторить» над тем, что есть. */
export const Failed: Story = {
  args: {
    open: true,
    grouped: true,
    error: true,
    onRetry: () => undefined,
    candidates: BOARD_CANDIDATES.slice(3, 5),
  },
};

const Rows = ({
  narrow,
  readOnly,
  photos = false,
  guest = false,
}: {
  narrow: boolean;
  readOnly: boolean;
  photos?: boolean;
  guest?: boolean;
}) => {
  const presentation = narrow ? 'sheet' : 'panel';
  const remove = (name: string) => ({
    onRemove: () => undefined,
    removeLabel: `Убрать «${name}» из доступа к доске`,
    labels: { remove: 'Убрать' },
  });
  return (
    <ul aria-label="Доступ к доске" style={{ width: narrow ? 343 : 560, margin: 0, padding: 0 }}>
      <MemberRow
        presentation={presentation}
        readOnly={readOnly}
        kind="department"
        name="Эксплуатация"
        note="Отдел · 2 чел."
        roleValue="viewer"
        roles={BOARD_ROLES}
        roleLabel="Роль: Эксплуатация"
        onRoleChange={() => undefined}
        {...remove('Эксплуатация')}
      />
      <MemberRow
        presentation={presentation}
        readOnly={readOnly}
        kind="user"
        name="Е. Васильева"
        avatarSrc={photos ? PHOTO : undefined}
        note="e.vasilieva@taiga.team"
        roleValue="editor"
        roles={BOARD_ROLES}
        roleLabel="Роль: Е. Васильева"
        onRoleChange={() => undefined}
        {...remove('Е. Васильева')}
      />
      {guest ? (
        <MemberRow
          presentation={presentation}
          readOnly={readOnly}
          kind="user"
          name="А. Морозов"
          badge="Гость"
          badgeMark="Г"
          note="a.morozov@severstroy.ru"
          roleValue="editor"
          roles={BOARD_ROLES}
          roleLabel="Роль: А. Морозов"
          onRoleChange={() => undefined}
          {...remove('А. Морозов')}
        />
      ) : null}
      <MemberRow
        presentation={presentation}
        readOnly={readOnly}
        kind="department"
        gone
        name="Удалённый отдел"
        note="Отдел удалён — строка ничего не открывает"
        roles={BOARD_ROLES}
        {...remove('Удалённый отдел')}
      />
      <MemberRow
        presentation={presentation}
        readOnly={readOnly}
        kind="user"
        name="Т. Алиев"
        avatarSrc={photos ? BROKEN_PHOTO : undefined}
        note="t.aliev@taiga.team"
        roleValue="manager"
        roles={WIKI_ROLES}
        roleLabel="Роль: Т. Алиев"
        onRoleChange={() => undefined}
        {...remove('Т. Алиев')}
      />
    </ul>
  );
};

/** NF-31.2, WK-28.1: строки — отдел, человек, удалённый отдел (только «Убрать»), роль вики. */
export const MemberRows: StoryObj<typeof Rows> = {
  render: (args) => <Rows {...args} />,
  args: { narrow: false, readOnly: false },
};

/** NF-31.2 · 375, WK-28.2: строки 60, роль 116, крестик 44. */
export const MemberRowsNarrow: StoryObj<typeof Rows> = {
  render: (args) => <Rows {...args} />,
  args: { narrow: true, readOnly: false },
};

/** WK-29.6: архив — роль словом, без «Убрать». */
export const MemberRowsReadOnly: StoryObj<typeof Rows> = {
  render: (args) => <Rows {...args} />,
  args: { narrow: false, readOnly: true },
};

/** NF-33.4 (ADR-093, р. 7): строка гостя — метка «Гость» после имени. */
export const MemberRowsGuest: StoryObj<typeof Rows> = {
  render: (args) => <Rows {...args} />,
  args: { narrow: false, readOnly: false, guest: true },
};

/** NF-33.4 · 375 (р. 12): метка свёрнута до значка «Г» у плашки, имя не переносится. */
export const MemberRowsGuestNarrow: StoryObj<typeof Rows> = {
  render: (args) => <Rows {...args} />,
  args: { narrow: true, readOnly: false, guest: true },
};

/** AMBT-481: строки с фото (28); битая ссылка — инициалы. */
export const MemberRowsPhotos: StoryObj<typeof Rows> = {
  render: (args) => <Rows {...args} />,
  args: { narrow: false, readOnly: false, photos: true },
};
