import type { ReactNode } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Input } from './Input';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Input> = {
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
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Input>;

/** Ряд состояний — быстрый визуальный диф с макетом. */
const Stack = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: 320 }}>{children}</div>
);

export const Default: Story = {};

export const Filled: Story = {
  args: { defaultValue: 'Filled value' },
};

export const ErrorState: Story = {
  name: 'Error',
  args: {
    defaultValue: 'Invalid value',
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
    defaultValue: 'Инфраструктура',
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
    defaultValue: 'Disabled value',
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
    defaultValue: 'secret',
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
    defaultValue: 'Filled value',
  },
};

export const UnderlineError: Story = {
  args: {
    variant: 'underline',
    defaultValue: 'Invalid value',
    error: 'This field is required',
  },
};

export const UnderlineDisabled: Story = {
  args: {
    variant: 'underline',
    defaultValue: 'Disabled value',
    disabled: true,
  },
};

export const AllStates: Story = {
  render: () => (
    <Stack>
      <Input label="Default" placeholder="Placeholder" />
      <Input label="Filled" defaultValue="Filled value" />
      <Input label="Error" defaultValue="Invalid" error="This field is required" />
      <Input label="Disabled" defaultValue="Disabled" disabled />
      <Input label="Password" type="password" placeholder="Enter password" />
      <Input label="Password visible" type="password" defaultValue="secret" passwordVisible />
    </Stack>
  ),
};

export const AllStatesUnderline: Story = {
  render: () => (
    <Stack>
      <Input variant="underline" label="Default" placeholder="Placeholder" />
      <Input variant="underline" label="Filled" defaultValue="Filled value" />
      <Input
        variant="underline"
        label="Error"
        defaultValue="Invalid"
        error="This field is required"
      />
      <Input variant="underline" label="Disabled" defaultValue="Disabled" disabled />
      <Input variant="underline" label="Password" type="password" placeholder="Enter password" />
    </Stack>
  ),
};
