import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Banner from './Banner.vue';
import type { BannerProps } from './model/types';

const meta = {
  title: 'UI/Banner',
  component: Banner,
  parameters: { layout: 'padded' },
  args: {
    tone: 'info',
    title: 'Архив хранится неделю',
    description: 'Потом задачи и доски удаляются без возможности вернуть.',
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['info', 'warning', 'danger'] },
  },
  render: (args) => ({
    components: { Banner },
    setup: () => ({ args }),
    template: '<Banner v-bind="args" />',
  }),
} satisfies Meta<BannerProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Info: Story = {};

export const Warning: Story = {
  args: {
    tone: 'warning',
    title: 'Доска в архиве',
    description: 'Удалится 26 августа. Задачи можно только смотреть.',
  },
};

/** `danger` читается скринридером сразу: это уже случившийся отказ. */
export const Danger: Story = {
  args: {
    tone: 'danger',
    title: 'Вы остались единственным администратором',
    description: 'Второй администратор снял с себя роль раньше вас.',
  },
};
