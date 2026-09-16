import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Input from './Input.vue';
import type { InputProps } from './model/types';

type InputArgs = InputProps & {
  modelValue?: string;
};

const meta = {
  title: 'UI/Input',
  component: Input,
  parameters: {
    layout: 'centered',
  },
  args: {
    label: 'Label',
    placeholder: 'Placeholder',
    type: 'text',
    variant: 'default',
  },
  argTypes: {
    type: {
      control: 'inline-radio',
      options: ['text', 'password'],
    },
    variant: {
      control: 'inline-radio',
      options: ['default', 'underline'],
    },
    code: { control: 'boolean' },
  },
  decorators: [
    () => ({
      template: '<div style="width: 320px"><story /></div>',
    }),
  ],
  render: (args) => ({
    components: { Input },
    setup: () => ({ args }),
    template: `<Input v-bind="args" />`,
  }),
} satisfies Meta<InputArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

const Stack = {
  template: `
    <div style="display: flex; flex-direction: column; gap: 16px; width: 320px">
      <slot />
    </div>
  `,
};

export const Default: Story = {};

export const Filled: Story = {
  args: { modelValue: 'Filled value' },
};

export const ErrorState: Story = {
  name: 'Error',
  args: {
    modelValue: 'Invalid value',
    error: 'This field is required',
  },
};

/**
 * Подсказка под полем — правило ввода или следствие (прототип :1271). Поле
 * описано ею через `aria-describedby`.
 */
export const WithHint: Story = {
  args: {
    label: 'Название',
    placeholder: 'Например, Платформа',
    hint: 'Название видно всем участникам пространства',
  },
};

/** При ошибке подсказка остаётся и стоит под ней (прототип :1756–1757). */
export const ErrorWithHint: Story = {
  args: {
    label: 'Название',
    modelValue: 'Инфраструктура',
    error: 'Доска с таким названием уже есть.',
    hint: 'Префикс ключа не меняется: задачи останутся DEV-1, DEV-2…',
  },
};

/**
 * Поле кода — ключ доски: рамка 120px, значение моноширинным капсом. Подпись и
 * подсказка остаются во всю строку. Регистр значения переводит потребитель.
 */
export const Code: Story = {
  args: {
    label: 'Ключ задач',
    placeholder: 'PLAT',
    code: true,
    hint: 'Ключ станет префиксом задач: PLAT-1, PLAT-2…',
  },
};

export const Disabled: Story = {
  args: {
    modelValue: 'Disabled value',
    disabled: true,
  },
};

export const Password: Story = {
  args: {
    type: 'password',
    label: 'Password',
    placeholder: 'Enter password',
  },
};

export const PasswordVisible: Story = {
  args: {
    type: 'password',
    label: 'Password',
    modelValue: 'secret',
    passwordVisible: true,
  },
};

export const Underline: Story = {
  args: {
    variant: 'underline',
  },
};

export const UnderlineFilled: Story = {
  args: {
    variant: 'underline',
    modelValue: 'Filled value',
  },
};

export const UnderlineError: Story = {
  args: {
    variant: 'underline',
    modelValue: 'Invalid value',
    error: 'This field is required',
  },
};

export const UnderlineDisabled: Story = {
  args: {
    variant: 'underline',
    modelValue: 'Disabled value',
    disabled: true,
  },
};

export const AllStates: Story = {
  render: () => ({
    components: { Input, Stack },
    template: `
      <Stack>
        <Input label="Default" placeholder="Placeholder" />
        <Input label="Filled" model-value="Filled value" />
        <Input label="Error" model-value="Invalid" error="This field is required" />
        <Input label="Disabled" model-value="Disabled" disabled />
        <Input label="Password" type="password" placeholder="Enter password" />
        <Input label="Password visible" type="password" model-value="secret" :password-visible="true" />
      </Stack>
    `,
  }),
};

export const AllStatesUnderline: Story = {
  render: () => ({
    components: { Input, Stack },
    template: `
      <Stack>
        <Input variant="underline" label="Default" placeholder="Placeholder" />
        <Input variant="underline" label="Filled" model-value="Filled value" />
        <Input variant="underline" label="Error" model-value="Invalid" error="This field is required" />
        <Input variant="underline" label="Disabled" model-value="Disabled" disabled />
        <Input variant="underline" label="Password" type="password" placeholder="Enter password" />
      </Stack>
    `,
  }),
};
