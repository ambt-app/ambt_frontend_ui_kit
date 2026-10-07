import { ArchiveIcon, ArrowIcon, BoardIcon, EditIcon } from '@ambt-app/icons/react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Separator } from '../Separator';
import { Popup } from './Popup';
import { PopupItem } from './PopupItem';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Popup> = {
  title: 'UI/Popup',
  component: Popup,
  parameters: { layout: 'centered' },
};

export default meta;

type Story = StoryObj<typeof Popup>;

/** ArrowIcon — шеврон вниз; для «▸» подменю разворачиваем его вправо. */
const SubmenuArrow = <ArrowIcon aria-hidden style={{ transform: 'rotate(-90deg)' }} />;

export const Default: Story = {
  render: () => (
    <Popup>
      <PopupItem icon={<EditIcon aria-hidden />}>Rename</PopupItem>
      <PopupItem icon={<EditIcon aria-hidden />}>Edit description</PopupItem>
      <PopupItem icon={<EditIcon aria-hidden />}>Change key</PopupItem>
    </Popup>
  ),
};

/** Разделитель отбивает архивацию от обычных действий — ради этого он и нужен. */
export const WithSeparator: Story = {
  render: () => (
    <Popup>
      <PopupItem icon={<EditIcon aria-hidden />}>Rename</PopupItem>
      <PopupItem icon={<BoardIcon aria-hidden />} trailing={SubmenuArrow}>
        Move to
      </PopupItem>
      <Separator />
      <PopupItem tone="danger" icon={<ArchiveIcon aria-hidden />}>
        Archive board
      </PopupItem>
    </Popup>
  ),
};

/** Удаления в продукте нет: опасный пункт — это архивация. */
export const Tones: Story = {
  render: () => (
    <Popup>
      <PopupItem icon={<EditIcon aria-hidden />}>Normal</PopupItem>
      <PopupItem tone="muted" icon={<EditIcon aria-hidden />}>
        Muted
      </PopupItem>
      <PopupItem tone="danger" icon={<ArchiveIcon aria-hidden />}>
        Archive board
      </PopupItem>
      <PopupItem disabled icon={<ArchiveIcon aria-hidden />}>
        Archive board
      </PopupItem>
    </Popup>
  ),
};

/** Точка категории у колонок, счётчик задач и ключ доски — три правых слота. */
export const WithMeta: Story = {
  render: () => (
    <Popup>
      <PopupItem dot counter={8}>
        In progress
      </PopupItem>
      <PopupItem dot counter={0}>
        Done
      </PopupItem>
      <PopupItem icon={<BoardIcon aria-hidden />} keyLabel="DEV">
        Development
      </PopupItem>
      <PopupItem icon={<BoardIcon aria-hidden />} keyLabel="OPS">
        Operations
      </PopupItem>
    </Popup>
  ),
};

/**
 * Список выбора (K-07, страница 08): у каждого пункта колонка 8, у выбранного —
 * точка 7 `--accent` и подпись 600. Колонку получают все пункты списка
 * (`selected={false}`), иначе подписи стоят неровно. Роль — `menuitem`: отметку
 * выбора скринридеру даст `MenuItem.checked` этапа А.
 */
export const Selection: Story = {
  render: () => (
    <Popup>
      <PopupItem selected>Все</PopupItem>
      <PopupItem selected={false}>Мои</PopupItem>
      <PopupItem selected={false} tone="muted">
        Без исполнителя
      </PopupItem>
    </Popup>
  ),
};
