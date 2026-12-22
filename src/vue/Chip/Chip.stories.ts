import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Avatar from '../Avatar/Avatar.vue';
import Chip from './Chip.vue';
import type { ChipProps } from './model/types';

type ChipArgs = ChipProps & {
  default?: string;
};

const meta = {
  title: 'UI/Chip',
  component: Chip,
  parameters: {
    layout: 'centered',
  },
  args: {
    default: 'Option',
    dismissible: true,
  },
  render: (args) => ({
    components: { Chip },
    setup: () => ({ args }),
    template: `
      <Chip v-bind="args" @dismiss="() => undefined">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Chip>
    `,
  }),
} satisfies Meta<ChipArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutDismiss: Story = {
  args: {
    dismissible: false,
  },
  render: (args) => ({
    components: { Chip },
    setup: () => ({ args }),
    template: `
      <Chip v-bind="args">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Chip>
    `,
  }),
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

/** Ушедший человек (кадр CH-3.8.3): пунктир и серый, ✕ жив. */
export const Gone: Story = {
  args: {
    gone: true,
  },
};

/** Гасится только ✕, чип остаётся как есть. */
export const DismissDisabled: Story = {
  args: {
    dismissDisabled: true,
  },
};

/** Ушедший человек в размере md: пунктир и серый, без заливки; аватар — заглушка бывшего участника. */
export const PeopleGone: Story = {
  args: {
    size: 'md',
    gone: true,
  },
  render: (args) => ({
    components: { Chip, Avatar },
    setup: () => ({ args }),
    template: `
      <Chip v-bind="args" @dismiss="() => undefined">
        <template #avatar><Avatar :size="24" tone="former" /></template>
        Бывший участник · не перейдёт
      </Chip>
    `,
  }),
};

/** Чип людей кадра DmModal «Кому»: высота 28, подпись 13, аватар 24 и ✕ 24 (AMBT-657). */
export const People: Story = {
  args: {
    size: 'md',
  },
  render: (args) => ({
    components: { Chip, Avatar },
    setup: () => ({ args }),
    template: `
      <Chip v-bind="args" @dismiss="() => undefined">
        <template #avatar><Avatar :size="24">ДС</Avatar></template>
        Д. Соколова
      </Chip>
    `,
  }),
};

/** «Уже в беседе» кадра DmModal: md без ✕ — справа поле 10, подложка --s2. */
export const PeopleFixed: Story = {
  args: {
    size: 'md',
    dismissible: false,
  },
  render: (args) => ({
    components: { Chip, Avatar },
    setup: () => ({ args }),
    template: `
      <Chip v-bind="args">
        <template #avatar><Avatar :size="24">КК</Avatar></template>
        Вы
      </Chip>
    `,
  }),
};
