import { ArchiveIcon, EditIcon } from '@ambt-app/icons/vue';
import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { Popup, PopupItem } from '../Popup';
import Separator from './Separator.vue';

const meta = {
  title: 'UI/Separator',
  component: Separator,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Соседи — настоящие Popup и PopupItem, а не заглушки на инлайновых стилях:
 * ширину и отступы разделитель берёт от родителя, и на выдуманной обёртке
 * сверять их было бы не с чем.
 */
export const InMenu: Story = {
  render: (args) => ({
    components: { Popup, PopupItem, Separator, EditIcon, ArchiveIcon },
    setup: () => ({ args }),
    template: `
      <Popup>
        <PopupItem>
          <template #icon><EditIcon aria-hidden="true" /></template>
          Переименовать
        </PopupItem>
        <Separator v-bind="args" />
        <PopupItem tone="danger">
          <template #icon><ArchiveIcon aria-hidden="true" /></template>
          Архивировать
        </PopupItem>
      </Popup>
    `,
  }),
};
