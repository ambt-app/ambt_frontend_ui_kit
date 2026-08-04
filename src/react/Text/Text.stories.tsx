import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { TextVariant } from './model/types';
import { Text } from './Text';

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

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Text> = {
  title: 'UI/Text',
  component: Text,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'The quick brown fox jumps over the lazy dog',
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
};

export default meta;

type Story = StoryObj<typeof Text>;

export const Default: Story = {};

export const HeadingH1: Story = {
  args: { variant: 'heading-h1', as: 'h1', children: 'The quick brown fox' },
};

export const BodyRegular: Story = {
  args: { variant: 'body-regular', children: 'The quick brown fox jumps over the lazy dog' },
};

/** Колонка всех вариантов — зеркало Figma Typography. */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, minWidth: 480 }}>
      {variants.map((variant) => (
        <div key={variant} style={{ display: 'flex', gap: 32, alignItems: 'baseline' }}>
          <span style={{ width: 160, flexShrink: 0, color: 'var(--muted)', fontSize: 12 }}>
            {variant}
          </span>
          <Text variant={variant}>{sampleFor(variant)}</Text>
        </div>
      ))}
    </div>
  ),
};
