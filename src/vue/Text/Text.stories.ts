import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import type { TextProps, TextVariant } from './model/types';
import Text from './Text.vue';

const variants: TextVariant[] = [
  'heading-h1',
  'heading-h2',
  'heading-h3',
  'heading-display',
  'subtitle-bold',
  'subtitle',
  'subtitle-medium',
  'body-large',
  'body-large-medium',
  'body-regular',
  'body-medium',
  'body-small',
  'caption',
  'label-medium',
  'label-regular',
  'label-small',
  'link',
  'link-small',
  'nav',
  'button',
  'badge',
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
    default: 'The quick brown fox jumps over the lazy dog',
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

export const HeadingH1: Story = {
  args: { variant: 'heading-h1', as: 'h1', default: 'The quick brown fox' },
};

export const BodyRegular: Story = {
  args: {
    variant: 'body-regular',
    default: 'The quick brown fox jumps over the lazy dog',
  },
};

/** Колонка всех вариантов — зеркало Figma Typography. */
export const AllVariants: Story = {
  render: () => ({
    components: { Text },
    setup: () => {
      const sampleByVariant: Partial<Record<TextVariant, string>> = {
        'label-medium': 'Label text',
        'label-regular': 'Label text',
        'label-small': 'Label text',
        link: 'Link text',
        'link-small': 'Link text',
        button: 'Button Label',
        badge: 'Badge text',
      };
      const sampleFor = (variant: TextVariant) =>
        sampleByVariant[variant] ??
        (variant.startsWith('heading') || variant.startsWith('subtitle')
          ? 'The quick brown fox'
          : 'The quick brown fox jumps over the lazy dog');
      return { variants, sampleFor };
    },
    template: `
      <div style="display: flex; flex-direction: column; gap: 24px; min-width: 480px">
        <div
          v-for="variant in variants"
          :key="variant"
          style="display: flex; gap: 32px; align-items: baseline"
        >
          <span style="width: 160px; flex-shrink: 0; color: var(--muted); font-size: 12px">
            {{ variant }}
          </span>
          <Text :variant="variant">{{ sampleFor(variant) }}</Text>
        </div>
      </div>
    `,
  }),
};
