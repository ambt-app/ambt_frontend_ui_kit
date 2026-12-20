import { HomeIcon } from '@ambt-app/icons/vue';
import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Button from './Button.vue';
import type { ButtonProps } from './model/types';

type ButtonArgs = ButtonProps & {
  default?: string;
  'aria-label'?: string;
};

const meta = {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  args: {
    default: 'Button',
    variant: 'primary',
    size: 'normal',
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'ghost', 'error', 'link'],
    },
    tone: {
      control: 'inline-radio',
      options: ['accent', 'muted', 'danger'],
    },
    dashed: { control: 'boolean' },
    size: {
      control: 'inline-radio',
      options: ['small', 'compact', 'normal', 'large', 'touch', 'composer'],
    },
    iconPosition: {
      control: 'inline-radio',
      options: ['left', 'right'],
    },
    to: { control: 'text' },
  },
  render: (args) => ({
    components: { Button },
    setup: () => ({ args }),
    template: `
      <Button v-bind="args">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Button>
    `,
  }),
} satisfies Meta<ButtonArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

const Row = {
  template: `
    <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap">
      <slot />
    </div>
  `,
};

export const Primary: Story = {
  args: { variant: 'primary' },
};

export const Secondary: Story = {
  args: { variant: 'secondary' },
};

export const Ghost: Story = {
  args: { variant: 'ghost' },
};

// Имя стори — Error, но идентификатор другой: `Error` затенял бы глобальный тип.
export const Destructive: Story = {
  name: 'Error',
  args: { variant: 'error' },
};

export const AllVariants: Story = {
  render: () => ({
    components: { Button, Row },
    template: `
      <Row>
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="error">Error</Button>
      </Row>
    `,
  }),
};

/** Строка набора чата (AMBT-635): скрепка 40×40, «Отправить» высотой 40; ниже 768 всё по 44. */
export const Composer: Story = {
  render: () => ({
    components: { Button, HomeIcon },
    template: `
      <div style="display:flex;align-items:flex-end;gap:8px">
        <Button size="composer" variant="ghost" icon-only aria-label="Attach"><template #icon><HomeIcon /></template></Button>
        <Button size="composer" variant="secondary">Cancel</Button>
        <Button size="composer">Send</Button>
        <Button size="composer" icon-only aria-label="Send"><template #icon><HomeIcon /></template></Button>
      </div>
    `,
  }),
};

export const Sizes: Story = {
  render: () => ({
    components: { Button, Row, HomeIcon },
    template: `
      <Row>
        <Button size="small">Small</Button>
        <Button size="compact">Compact</Button>
        <Button size="normal">Normal</Button>
        <Button size="large">Large</Button>
        <Button size="small"><template #icon><HomeIcon /></template>Small</Button>
        <Button size="compact"><template #icon><HomeIcon /></template>Compact</Button>
        <Button size="normal"><template #icon><HomeIcon /></template>Normal</Button>
        <Button size="large"><template #icon><HomeIcon /></template>Large</Button>
        <Button size="small" icon-only aria-label="Home"><template #icon><HomeIcon /></template></Button>
        <Button size="normal" icon-only aria-label="Home"><template #icon><HomeIcon /></template></Button>
        <Button size="large" icon-only aria-label="Home"><template #icon><HomeIcon /></template></Button>
      </Row>
    `,
  }),
};

export const Loading: Story = {
  args: { loading: true },
  render: (args) => ({
    components: { Button, Row },
    setup: () => ({ args }),
    template: `
      <Row>
        <Button v-bind="args" variant="primary">{{ args.default }}</Button>
        <Button v-bind="args" variant="secondary">{{ args.default }}</Button>
        <Button v-bind="args" variant="ghost">{{ args.default }}</Button>
        <Button v-bind="args" variant="error">{{ args.default }}</Button>
      </Row>
    `,
  }),
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => ({
    components: { Button, Row },
    setup: () => ({ args }),
    template: `
      <Row>
        <Button v-bind="args" variant="primary">{{ args.default }}</Button>
        <Button v-bind="args" variant="secondary">{{ args.default }}</Button>
        <Button v-bind="args" variant="ghost">{{ args.default }}</Button>
        <Button v-bind="args" variant="error">{{ args.default }}</Button>
      </Row>
    `,
  }),
};

/** Визуально «выбранное» состояние из макета, не CSS `:active`. */
export const Active: Story = {
  args: { active: true },
  render: (args) => ({
    components: { Button, Row },
    setup: () => ({ args }),
    template: `
      <Row>
        <Button v-bind="args" variant="primary">{{ args.default }}</Button>
        <Button v-bind="args" variant="secondary">{{ args.default }}</Button>
        <Button v-bind="args" variant="ghost">{{ args.default }}</Button>
        <Button v-bind="args" variant="error">{{ args.default }}</Button>
      </Row>
    `,
  }),
};

export const IconLeft: Story = {
  args: {
    iconPosition: 'left',
    default: 'With icon',
  },
  render: (args) => ({
    components: { Button, HomeIcon },
    setup: () => ({ args }),
    template: `
      <Button v-bind="args">
        <template #icon><HomeIcon /></template>
        {{ args.default }}
      </Button>
    `,
  }),
};

export const IconRight: Story = {
  args: {
    iconPosition: 'right',
    default: 'With icon',
  },
  render: (args) => ({
    components: { Button, HomeIcon },
    setup: () => ({ args }),
    template: `
      <Button v-bind="args">
        <template #icon><HomeIcon /></template>
        {{ args.default }}
      </Button>
    `,
  }),
};

export const IconOnly: Story = {
  args: {
    iconOnly: true,
    default: undefined,
    'aria-label': 'Home',
  },
  render: (args) => ({
    components: { Button, Row, HomeIcon },
    setup: () => ({ args }),
    template: `
      <Row>
        <Button v-bind="args" variant="primary"><template #icon><HomeIcon /></template></Button>
        <Button v-bind="args" variant="secondary"><template #icon><HomeIcon /></template></Button>
        <Button v-bind="args" variant="ghost"><template #icon><HomeIcon /></template></Button>
        <Button v-bind="args" variant="error"><template #icon><HomeIcon /></template></Button>
      </Row>
    `,
  }),
};

export const IconOnlyStates: Story = {
  args: {
    iconOnly: true,
    default: undefined,
    'aria-label': 'Home',
  },
  render: (args) => ({
    components: { Button, Row, HomeIcon },
    setup: () => ({ args }),
    template: `
      <Row>
        <Button v-bind="args" variant="ghost"><template #icon><HomeIcon /></template></Button>
        <Button v-bind="args" variant="ghost" :active="true"><template #icon><HomeIcon /></template></Button>
        <Button v-bind="args" variant="ghost" :loading="true"><template #icon><HomeIcon /></template></Button>
        <Button v-bind="args" variant="ghost" :disabled="true"><template #icon><HomeIcon /></template></Button>
      </Row>
    `,
  }),
};

/**
 * Текстовая кнопка строки — рецепт прототипа: моно-капс 11px без подложки,
 * рамки и полей («Восстановить», «Показать ещё 20 задач», «Отозвать»). Краску
 * задаёт `tone`; загрузка и выключение — штатные, как у всех кнопок кита.
 */
export const LinkVariant: Story = {
  name: 'Link',
  render: () => ({
    components: { Button, Row },
    template: `
      <Row>
        <Button variant="link">Восстановить</Button>
        <Button variant="link" tone="muted">Показать ещё 20 задач</Button>
        <Button variant="link" tone="danger">Отозвать</Button>
        <Button variant="link" :loading="true">Восстановить</Button>
        <Button variant="link" :disabled="true">Восстановить</Button>
      </Row>
    `,
  }),
};

/**
 * Пунктирная рамка вторичной кнопки — добавление того, чего ещё нет: «+ Колонка»
 * в окне колонок доски. Справа — погашенная на пределе колонок.
 */
export const Dashed: Story = {
  render: () => ({
    components: { Button, Row },
    template: `
      <Row>
        <Button variant="secondary" :dashed="true">+ Колонка</Button>
        <Button variant="secondary" :dashed="true" :disabled="true">+ Колонка</Button>
      </Row>
    `,
  }),
};
