import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Button from './Button.vue';
import type { ButtonProps } from './model/types';

/** Заглушка вместо иконок host'а: пакет иконки не поставляет. */
const PlaceholderIcon = {
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <title>placeholder</title>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M7 12h10" stroke-linecap="round" />
    </svg>
  `,
};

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
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'ghost', 'error'],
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
    components: { Button, PlaceholderIcon },
    setup: () => ({ args }),
    template: `
      <Button v-bind="args">
        <template #icon><PlaceholderIcon /></template>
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
    components: { Button, PlaceholderIcon },
    setup: () => ({ args }),
    template: `
      <Button v-bind="args">
        <template #icon><PlaceholderIcon /></template>
        {{ args.default }}
      </Button>
    `,
  }),
};

export const IconOnly: Story = {
  args: {
    iconOnly: true,
    default: undefined,
    'aria-label': 'Add',
  },
  render: (args) => ({
    components: { Button, Row, PlaceholderIcon },
    setup: () => ({ args }),
    template: `
      <Row>
        <Button v-bind="args" variant="primary"><template #icon><PlaceholderIcon /></template></Button>
        <Button v-bind="args" variant="secondary"><template #icon><PlaceholderIcon /></template></Button>
        <Button v-bind="args" variant="ghost"><template #icon><PlaceholderIcon /></template></Button>
        <Button v-bind="args" variant="error"><template #icon><PlaceholderIcon /></template></Button>
      </Row>
    `,
  }),
};

export const IconOnlyStates: Story = {
  args: {
    iconOnly: true,
    default: undefined,
    'aria-label': 'Add',
  },
  render: (args) => ({
    components: { Button, Row, PlaceholderIcon },
    setup: () => ({ args }),
    template: `
      <Row>
        <Button v-bind="args" variant="ghost"><template #icon><PlaceholderIcon /></template></Button>
        <Button v-bind="args" variant="ghost" :active="true"><template #icon><PlaceholderIcon /></template></Button>
        <Button v-bind="args" variant="ghost" :loading="true"><template #icon><PlaceholderIcon /></template></Button>
        <Button v-bind="args" variant="ghost" :disabled="true"><template #icon><PlaceholderIcon /></template></Button>
      </Row>
    `,
  }),
};
