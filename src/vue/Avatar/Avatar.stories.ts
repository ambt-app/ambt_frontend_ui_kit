import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Avatar from './Avatar.vue';
import type { AvatarProps } from './model/types';

type AvatarArgs = AvatarProps & { default?: string };

const meta = {
  title: 'UI/Avatar',
  component: Avatar,
  parameters: { layout: 'centered' },
  args: { default: 'КК', size: 24, tone: 'primary' },
  argTypes: {
    size: { control: 'inline-radio', options: [20, 22, 24, 26, 28, 30, 32, 40, 48, 64, 76] },
    tone: { control: 'inline-radio', options: ['primary', 'secondary', 'on-color'] },
  },
  render: (args) => ({
    components: { Avatar },
    setup: () => ({ args }),
    template: '<Avatar v-bind="args">{{ args.default }}</Avatar>',
  }),
} satisfies Meta<AvatarArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Large: Story = { args: { size: 30 } };

/** Плашка 20 в строке списка и на карточке канбана — инициалы 9 (прототип :492, :1152). */
export const RowInitials: Story = { args: { size: 20, default: 'МС' } };

/** Крупное семейство: радиус карточки, display-гарнитура и её вес. */
export const Profile: Story = { args: { size: 76 } };

/** Человека нет в справочнике организации — показываем прочерк, а не сырой id. */
export const Unknown: Story = { args: { default: '—' } };
