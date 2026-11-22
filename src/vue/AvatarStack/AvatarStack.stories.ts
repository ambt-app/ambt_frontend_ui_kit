import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import AvatarStack from './AvatarStack.vue';
import type { AvatarStackPerson, AvatarStackProps } from './model/types';

const WATCHERS: AvatarStackPerson[] = [
  { id: '1', name: 'К. Кузнецова', initials: 'КК' },
  { id: '2', name: 'Д. Соколова', initials: 'ДС' },
  { id: '3', name: 'М. Орлов', initials: 'МО' },
  { id: '4', name: 'Т. Алиев', initials: 'ТА' },
  { id: '5', name: 'Бывший участник', former: true },
];

type AvatarStackArgs = AvatarStackProps & { clickable?: boolean };

const meta = {
  title: 'UI/AvatarStack',
  component: AvatarStack,
  parameters: { layout: 'centered' },
  args: {
    people: WATCHERS,
    label: 'Наблюдатели',
    emptyText: 'Никто не следит',
    formatOverflow: (count: number) => `и ещё ${count}`,
    clickable: true,
  },
  argTypes: {
    size: { control: 'inline-radio', options: [20, 24, 26, 28, 30] },
    ring: { control: 'inline-radio', options: ['panel', 'page', 'surface'] },
  },
  // Стопка — кнопка, когда слушают `@click`: в истории слушатель вешается флагом.
  render: (args) => ({
    components: { AvatarStack },
    setup: () => {
      const { clickable, ...props } = args;
      const onClick = clickable ? () => {} : undefined;
      return { props, onClick };
    },
    template: '<AvatarStack v-bind="props" v-on="onClick ? { click: onClick } : {}" />',
  }),
} satisfies Meta<AvatarStackArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/** NF-08.1: три плашки и «+2»; Tab — кольцо фокуса (NF-08.2). */
export const WithOverflow: Story = {};

export const WithoutOverflow: Story = { args: { people: WATCHERS.slice(0, 2) } };

/** NF-08.3: «Никто не следит». */
export const Nobody: Story = { args: { people: [] } };

/** Без щелчка — картинка с доступным именем. */
export const Static: Story = { args: { clickable: false } };

export const Dark: Story = { globals: { mode: 'dark' } };

/** 375 (NF-08.6): на ≤ 767 стопка-кнопка — цель 44 (окно уже 768). */
export const Narrow: Story = {
  decorators: [
    () => ({
      template:
        '<div style="width:375px;box-sizing:border-box;padding:16px;background:var(--sfM)"><story /></div>',
    }),
  ],
};
