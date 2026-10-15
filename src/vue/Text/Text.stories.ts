import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import type { TextProps, TextVariant } from './model/types';
import Text from './Text.vue';

const variants: TextVariant[] = [
  'display-h1',
  'display-h2',
  'body-regular',
  'body-medium',
  'body-accent',
  'body-title-medium',
  'body-title-accent',
  'body-item-medium',
  'body-caption',
  'mono-label',
  'mono-small',
  'mono-caps',
];

type TextArgs = TextProps & {
  default?: string;
};

const meta = {
  title: 'UI/Text',
  component: Text,
  parameters: {
    layout: 'centered',
  },
  args: {
    default: 'Обновить статус задачи и передать её на ревью до пятницы.',
    variant: 'body-regular',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: variants,
    },
    as: {
      control: 'select',
      options: ['span', 'p', 'h1', 'h2', 'h3', 'h4', 'label', 'div', 'a'],
    },
  },
  render: (args) => ({
    components: { Text },
    setup: () => ({ args }),
    template: `
      <Text v-bind="args">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Text>
    `,
  }),
} satisfies Meta<TextArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const DisplayH1: Story = {
  args: { variant: 'display-h1', as: 'h1', default: 'Доски проекта' },
};

/** Колонка всех вариантов — зеркало «00 · Типографика» Ambt–v1. */
export const AllVariants: Story = {
  render: () => ({
    components: { Text },
    setup: () => {
      const sampleByVariant: Partial<Record<TextVariant, string>> = {
        'display-h1': 'Доски проекта',
        'display-h2': 'Новая задача',
        'body-medium': 'Интеграция платёжного шлюза',
        'body-accent': 'Показатели спринта',
        'body-title-medium': 'Маркетинг',
        'body-title-accent': 'Интеграции с внешними системами',
        'body-item-medium': 'Александр Соколов',
        'body-caption': 'Сейчас правит К. Кузнецова',
        'mono-label': 'Исполнитель',
        'mono-small': 'AMB-214 · до 29.08',
        'mono-caps': 'Не сохранено',
      };
      const sampleFor = (variant: TextVariant) =>
        sampleByVariant[variant] ?? 'Обновить статус задачи и передать её на ревью до пятницы.';
      return { variants, sampleFor };
    },
    template: `
      <div style="display: flex; flex-direction: column; gap: 24px; min-width: 480px">
        <div
          v-for="variant in variants"
          :key="variant"
          style="display: flex; gap: 32px; align-items: baseline"
        >
          <span style="width: 160px; flex-shrink: 0; color: var(--sub); font-family: var(--fm); font-size: 12px">
            {{ variant }}
          </span>
          <Text :variant="variant">{{ sampleFor(variant) }}</Text>
        </div>
      </div>
    `,
  }),
};
