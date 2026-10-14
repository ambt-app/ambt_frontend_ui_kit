import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { TextVariant } from './model/types';
import { Text } from './Text';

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

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Text> = {
  title: 'UI/Text',
  component: Text,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Обновить статус задачи и передать её на ревью до пятницы.',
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

export const Playground: Story = {};

export const DisplayH1: Story = {
  args: { variant: 'display-h1', as: 'h1', children: 'Доски проекта' },
};

export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {variants.map((variant) => (
        <Text key={variant} variant={variant}>
          {sampleFor(variant)}
        </Text>
      ))}
    </div>
  ),
};
