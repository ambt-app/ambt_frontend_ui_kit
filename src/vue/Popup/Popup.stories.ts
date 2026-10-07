import { ArchiveIcon, ArrowIcon, BoardIcon, EditIcon } from '@ambt-app/icons/vue';
import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Separator from '../Separator';
import { Popup, PopupItem } from './index';

const meta = {
  title: 'UI/Popup',
  component: Popup,
  parameters: { layout: 'centered' },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

/** ArrowIcon — шеврон вниз; для «▸» подменю разворачиваем его вправо. */
const submenuArrowStyle = 'transform: rotate(-90deg)';

export const Default: Story = {
  render: () => ({
    components: { Popup, PopupItem, EditIcon },
    template: `
      <Popup>
        <PopupItem>
          <template #icon><EditIcon aria-hidden="true" /></template>
          Rename
        </PopupItem>
        <PopupItem>
          <template #icon><EditIcon aria-hidden="true" /></template>
          Edit description
        </PopupItem>
        <PopupItem>
          <template #icon><EditIcon aria-hidden="true" /></template>
          Change key
        </PopupItem>
      </Popup>
    `,
  }),
};

/** Разделитель отбивает архивацию от обычных действий — ради этого он и нужен. */
export const WithSeparator: Story = {
  render: () => ({
    components: { Popup, PopupItem, Separator, EditIcon, BoardIcon, ArchiveIcon, ArrowIcon },
    setup: () => ({ submenuArrowStyle }),
    template: `
      <Popup>
        <PopupItem>
          <template #icon><EditIcon aria-hidden="true" /></template>
          Rename
        </PopupItem>
        <PopupItem>
          <template #icon><BoardIcon aria-hidden="true" /></template>
          <template #trailing><ArrowIcon aria-hidden="true" :style="submenuArrowStyle" /></template>
          Move to
        </PopupItem>
        <Separator />
        <PopupItem tone="danger">
          <template #icon><ArchiveIcon aria-hidden="true" /></template>
          Archive board
        </PopupItem>
      </Popup>
    `,
  }),
};

/** Удаления в продукте нет: опасный пункт — это архивация. */
export const Tones: Story = {
  render: () => ({
    components: { Popup, PopupItem, EditIcon, ArchiveIcon },
    template: `
      <Popup>
        <PopupItem>
          <template #icon><EditIcon aria-hidden="true" /></template>
          Normal
        </PopupItem>
        <PopupItem tone="muted">
          <template #icon><EditIcon aria-hidden="true" /></template>
          Muted
        </PopupItem>
        <PopupItem tone="danger">
          <template #icon><ArchiveIcon aria-hidden="true" /></template>
          Archive board
        </PopupItem>
        <PopupItem disabled>
          <template #icon><ArchiveIcon aria-hidden="true" /></template>
          Archive board
        </PopupItem>
      </Popup>
    `,
  }),
};

/** Точка категории у колонок, счётчик задач и ключ доски — три правых слота. */
export const WithMeta: Story = {
  render: () => ({
    components: { Popup, PopupItem, BoardIcon },
    template: `
      <Popup>
        <PopupItem dot :counter="8">In progress</PopupItem>
        <PopupItem dot :counter="0">Done</PopupItem>
        <PopupItem key-label="DEV">
          <template #icon><BoardIcon aria-hidden="true" /></template>
          Development
        </PopupItem>
        <PopupItem key-label="OPS">
          <template #icon><BoardIcon aria-hidden="true" /></template>
          Operations
        </PopupItem>
      </Popup>
    `,
  }),
};

/**
 * Список выбора (K-07, страница 08): у каждого пункта колонка 8, у выбранного —
 * точка 7 `--accent` и подпись 600. Колонку получают все пункты списка
 * (`:selected="false"`), иначе подписи стоят неровно.
 */
export const Selection: Story = {
  render: () => ({
    components: { Popup, PopupItem },
    template: `
      <Popup>
        <PopupItem :selected="true">Все</PopupItem>
        <PopupItem :selected="false">Мои</PopupItem>
        <PopupItem :selected="false" tone="muted">Без исполнителя</PopupItem>
      </Popup>
    `,
  }),
};
